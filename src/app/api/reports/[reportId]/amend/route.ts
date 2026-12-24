import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { amendReportSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  contextProps: { params: Promise<{ reportId: string }> }
) {
  const { reportId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can amend published reports." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = amendReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid amendment input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: parentReport } = await supabase
    .from("monitoring_reports")
    .select("*")
    .eq("id", reportId)
    .single();

  if (!parentReport || parentReport.status === "draft") {
    return NextResponse.json(
      { error: "Only published or amended reports can be amended." },
      { status: 404 }
    );
  }

  const { data: transaction } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", parentReport.transaction_id)
    .single();

  if (!transaction) {
    return NextResponse.json(
      { error: "Associated transaction not found." },
      { status: 404 }
    );
  }

  const suffix = String(Math.floor(10 + Math.random() * 89));
  const amendmentNumber = `${parentReport.report_number}-A${suffix}`;
  const now = new Date().toISOString();

  const { data: amended, error } = await supabase
    .from("monitoring_reports")
    .insert({
      transaction_id: parentReport.transaction_id,
      report_number: amendmentNumber,
      status: "amended",
      observed_procurement_mt: parsed.data.observed_procurement_mt,
      summary: parsed.data.summary,
      field_observations: parsed.data.field_observations,
      inspection_date: parsed.data.inspection_date,
      created_by: context.profile.id,
      verified_by: context.profile.id,
      verified_at: now,
      published_at: now,
      parent_report_id: parentReport.id,
      amendment_reason: parsed.data.amendment_reason,
    })
    .select("*")
    .single();

  if (error || !amended) {
    console.error("Report amend error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not publish amendment. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "monitoring_report",
    entity_id: amended.id,
    transaction_id: transaction.id,
    action: "amended",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Amended ${parentReport.report_number} via ${amended.report_number}: ${parsed.data.amendment_reason}`,
    before_state: {
      report_number: parentReport.report_number,
      observed_procurement_mt: parentReport.observed_procurement_mt,
    },
    after_state: {
      report_number: amended.report_number,
      observed_procurement_mt: amended.observed_procurement_mt,
      amendment_reason: parsed.data.amendment_reason,
    },
  });

  // Re-evaluate shortfall on the amended report
  const expectedMt = Number(transaction.expected_procurement_mt);
  const actualMt = Number(amended.observed_procurement_mt);
  const thresholdPct = Number(transaction.deviation_threshold_pct);
  const shortfallPct =
    expectedMt > 0
      ? Math.max(0, Math.round(((expectedMt - actualMt) / expectedMt) * 10000) / 100)
      : 0;

  if (shortfallPct > thresholdPct) {
    const severity = shortfallPct >= 20 ? "high" : "medium";
    await supabase.from("risk_alerts").insert({
      transaction_id: transaction.id,
      source_report_id: amended.id,
      alert_type: "procurement_shortfall",
      severity,
      title: `Procurement Shortfall Exceeds Threshold (${shortfallPct.toFixed(1)}%)`,
      description: `Amended report ${amended.report_number} shows ${actualMt} MT against ${expectedMt} MT expected (${shortfallPct.toFixed(1)}% shortfall vs ${thresholdPct.toFixed(1)}% threshold).`,
      metric_expected: expectedMt,
      metric_actual: actualMt,
      deviation_pct: shortfallPct,
      status: "open",
      is_automated: true,
      created_by: context.profile.id,
    });
  }

  return NextResponse.json({ report: amended, shortfallPct }, { status: 201 });
}
