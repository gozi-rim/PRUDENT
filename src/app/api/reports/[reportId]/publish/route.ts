import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  contextProps: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can verify and publish reports." },
      { status: 403 }
    );
  }

  const supabase = createAdminClient();
  const { data: report, error: fetchError } = await supabase
    .from("monitoring_reports")
    .select("*")
    .eq("id", reportId)
    .single();

  if (fetchError || !report) {
    return NextResponse.json(
      { error: "Monitoring report not found." },
      { status: 404 }
    );
  }

  if (report.status !== "draft") {
    return NextResponse.json(
      { error: "Only draft monitoring reports can be published." },
      { status: 400 }
    );
  }

  const { data: transaction, error: txError } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", report.transaction_id)
    .single();

  if (txError || !transaction) {
    return NextResponse.json(
      { error: "Associated transaction not found." },
      { status: 404 }
    );
  }

  const now = new Date().toISOString();
  const { data: publishedReport, error: updateError } = await supabase
    .from("monitoring_reports")
    .update({
      status: "published",
      verified_by: context.profile.id,
      verified_at: now,
      published_at: now,
      updated_at: now,
    })
    .eq("id", reportId)
    .select("*")
    .single();

  if (updateError || !publishedReport) {
    console.error("Report publish error:", updateError);
    return NextResponse.json(
      { error: toFriendlyError(updateError, "Could not publish report. Please try again.") },
      { status: 500 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "monitoring_report",
    entity_id: publishedReport.id,
    transaction_id: transaction.id,
    action: "verified_and_published",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Verified and published ${publishedReport.report_number} with ${publishedReport.observed_procurement_mt} MT actual procurement.`,
    before_state: { status: "draft" },
    after_state: {
      status: "published",
      observed_procurement_mt: publishedReport.observed_procurement_mt,
      verified_at: now,
    },
  });

  // Evaluate procurement shortfall automatically against threshold
  const expectedMt = Number(transaction.expected_procurement_mt);
  const actualMt = Number(publishedReport.observed_procurement_mt);
  const thresholdPct = Number(transaction.deviation_threshold_pct);
  const shortfallPct =
    expectedMt > 0
      ? Math.max(0, Math.round(((expectedMt - actualMt) / expectedMt) * 10000) / 100)
      : 0;

  let triggeredAlert = null;
  if (shortfallPct > thresholdPct) {
    const severity = shortfallPct >= 20 ? "high" : "medium";
    const { data: alert } = await supabase
      .from("risk_alerts")
      .insert({
        transaction_id: transaction.id,
        source_report_id: publishedReport.id,
        alert_type: "procurement_shortfall",
        severity,
        title: `Procurement Shortfall Exceeds Threshold (${shortfallPct.toFixed(1)}%)`,
        description: `Verified actual procurement of ${actualMt} MT is ${shortfallPct.toFixed(1)}% below the expected ${expectedMt} MT target, exceeding the ${thresholdPct.toFixed(1)}% deviation threshold.`,
        metric_expected: expectedMt,
        metric_actual: actualMt,
        deviation_pct: shortfallPct,
        status: "open",
        is_automated: true,
        created_by: context.profile.id,
      })
      .select("*")
      .single();

    triggeredAlert = alert;

    if (transaction.status === "active") {
      await supabase
        .from("transactions")
        .update({ status: "at_risk", updated_at: now })
        .eq("id", transaction.id);
    }

    if (alert) {
      await supabase.from("audit_logs").insert({
        entity_type: "risk_alert",
        entity_id: alert.id,
        transaction_id: transaction.id,
        action: "auto_triggered",
        actor_id: context.profile.id,
        actor_role: context.profile.role,
        summary: `Automated shortfall alert triggered: ${shortfallPct.toFixed(1)}% shortfall exceeds ${thresholdPct.toFixed(1)}% threshold.`,
        before_state: null,
        after_state: {
          expected_mt: expectedMt,
          actual_mt: actualMt,
          deviation_pct: shortfallPct,
        },
      });
    }
  }

  return NextResponse.json({
    report: publishedReport,
    triggeredAlert,
    shortfallPct,
  });
}
