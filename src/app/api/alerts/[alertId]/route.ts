import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateAlertSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  contextProps: { params: Promise<{ alertId: string }> }
) {
  const { alertId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can update risk alerts." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: before } = await supabase
    .from("risk_alerts")
    .select("*")
    .eq("id", alertId)
    .single();

  if (!before) {
    return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("risk_alerts")
    .update({ status: parsed.data.status })
    .eq("id", alertId)
    .select("*")
    .single();

  if (error || !data) {
    console.error("Alerts PATCH error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not update alert. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "risk_alert",
    entity_id: data.id,
    transaction_id: data.transaction_id,
    action: "status_updated",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Updated alert "${data.title}" from ${before.status} to ${data.status}.`,
    before_state: { status: before.status },
    after_state: { status: data.status },
  });

  return NextResponse.json({ alert: data });
}
