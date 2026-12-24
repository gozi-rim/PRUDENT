import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAlertSchema } from "@/lib/validation";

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
      { error: "Only Prudent Management can create risk alerts." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid alert input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: alert, error } = await supabase
    .from("risk_alerts")
    .insert({
      transaction_id: transactionId,
      alert_type: parsed.data.alert_type,
      severity: parsed.data.severity,
      title: parsed.data.title,
      description: parsed.data.description,
      status: "open",
      is_automated: false,
      created_by: context.profile.id,
    })
    .select("*")
    .single();

  if (error || !alert) {
    console.error("Alerts POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not create alert. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "risk_alert",
    entity_id: alert.id,
    transaction_id: transactionId,
    action: "manual_alert_created",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Created ${alert.severity} risk alert: ${alert.title}.`,
    before_state: null,
    after_state: { severity: alert.severity, title: alert.title },
  });

  return NextResponse.json({ alert }, { status: 201 });
}
