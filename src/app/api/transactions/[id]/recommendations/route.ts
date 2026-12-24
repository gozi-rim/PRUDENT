import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRecommendationSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  contextProps: { params: Promise<{ id: string }> }
) {
  const { id: transactionId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can record recommendations." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createRecommendationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid recommendation input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: recommendation, error } = await supabase
    .from("recommendations")
    .insert({
      transaction_id: transactionId,
      risk_alert_id: parsed.data.risk_alert_id || null,
      title: parsed.data.title,
      action_plan: parsed.data.action_plan,
      priority: parsed.data.priority,
      status: "open",
      created_by: context.profile.id,
    })
    .select("*")
    .single();

  if (error || !recommendation) {
    console.error("Recommendations POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not publish recommendation. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "recommendation",
    entity_id: recommendation.id,
    transaction_id: transactionId,
    action: "created",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Published recommendation (${recommendation.priority}): ${recommendation.title}.`,
    before_state: null,
    after_state: { title: recommendation.title, priority: recommendation.priority },
  });

  return NextResponse.json({ recommendation }, { status: 201 });
}
