import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateMilestoneSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  contextProps: { params: Promise<{ milestoneId: string }> }
) {
  const { milestoneId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can update milestones." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateMilestoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: before } = await supabase
    .from("milestones")
    .select("*")
    .eq("id", milestoneId)
    .single();

  if (!before) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("milestones")
    .update({ status: parsed.data.status })
    .eq("id", milestoneId)
    .select("*")
    .single();

  if (error || !data) {
    console.error("Milestones PATCH error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not update milestone. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "milestone",
    entity_id: data.id,
    transaction_id: data.transaction_id,
    action: "status_updated",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Updated milestone "${data.title}" from ${before.status} to ${data.status}.`,
    before_state: { status: before.status },
    after_state: { status: data.status },
  });

  return NextResponse.json({ milestone: data });
}
