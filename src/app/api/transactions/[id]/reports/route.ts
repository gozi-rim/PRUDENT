import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createReportSchema } from "@/lib/validation";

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
      { error: "Only Prudent Management can record monitoring reports." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid monitoring report input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: tx } = await supabase
    .from("transactions")
    .select("id, reference_code")
    .eq("id", transactionId)
    .single();

  if (!tx) {
    return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  }

  const { count } = await supabase
    .from("monitoring_reports")
    .select("id", { count: "exact", head: true })
    .eq("transaction_id", transactionId);

  const reportNumber =
    parsed.data.report_number && parsed.data.report_number.length > 0
      ? parsed.data.report_number.toUpperCase()
      : `MR-${tx.reference_code.replace("TXN-", "")}-${String((count ?? 0) + 1).padStart(3, "0")}`;

  const { data: report, error } = await supabase
    .from("monitoring_reports")
    .insert({
      transaction_id: transactionId,
      report_number: reportNumber,
      status: "draft",
      observed_procurement_mt: parsed.data.observed_procurement_mt,
      summary: parsed.data.summary,
      field_observations: parsed.data.field_observations,
      inspection_date: parsed.data.inspection_date,
      created_by: context.profile.id,
    })
    .select("*")
    .single();

  if (error || !report) {
    console.error("Reports POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not save draft report. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "monitoring_report",
    entity_id: report.id,
    transaction_id: transactionId,
    action: "draft_saved",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Saved draft monitoring report ${report.report_number} (${report.observed_procurement_mt} MT observed, unverified).`,
    before_state: null,
    after_state: {
      status: "draft",
      report_number: report.report_number,
      observed_procurement_mt: report.observed_procurement_mt,
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}
