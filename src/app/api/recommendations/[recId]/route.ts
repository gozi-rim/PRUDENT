import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateRecommendationSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  contextProps: { params: Promise<{ recId: string }> }
) {
  const { recId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can update recommendations." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateRecommendationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: before } = await supabase
    .from("recommendations")
    .select("*")
    .eq("id", recId)
    .single();

  if (!before) {
    return NextResponse.json(
      { error: "Recommendation not found." },
      { status: 404 }
    );
  }

  const { data, error } = await supabase
    .from("recommendations")
    .update({ status: parsed.data.status })
    .eq("id", recId)
    .select("*")
    .single();

  if (error || !data) {
    console.error("Recommendations PATCH error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not update recommendation. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "recommendation",
    entity_id: data.id,
    transaction_id: data.transaction_id,
    action: "status_updated",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Updated recommendation "${data.title}" from ${before.status} to ${data.status}.`,
    before_state: { status: before.status },
    after_state: { status: data.status },
  });

  return NextResponse.json({ recommendation: data });
}
