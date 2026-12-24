import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTransactionSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can create transactions." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid transaction input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const suffix = String(Math.floor(100 + Math.random() * 899));
  const referenceCode =
    parsed.data.reference_code && parsed.data.reference_code.length > 0
      ? parsed.data.reference_code.toUpperCase()
      : `TXN-${new Date().getUTCFullYear()}-${suffix}`;

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .insert({
      reference_code: referenceCode,
      investee_org_id: parsed.data.investee_org_id,
      investor_org_id: parsed.data.investor_org_id,
      commodity_code: parsed.data.commodity_code,
      commodity_name: parsed.data.commodity_name,
      commercial_activity: parsed.data.commercial_activity,
      capital_deployed_ngn: parsed.data.capital_deployed_ngn,
      expected_procurement_mt: parsed.data.expected_procurement_mt,
      deviation_threshold_pct: parsed.data.deviation_threshold_pct,
      procurement_price_ngn_per_mt:
        parsed.data.procurement_price_ngn_per_mt ?? null,
      projected_selling_price_ngn_per_mt:
        parsed.data.projected_selling_price_ngn_per_mt ?? null,
      price_alert_threshold_pct:
        parsed.data.price_alert_threshold_pct ?? 10,
      start_date: parsed.data.start_date,
      maturity_date: parsed.data.maturity_date,
      status: "active",
      created_by: context.profile.id,
    })
    .select("*")
    .single();

  if (txError || !tx) {
    console.error("Transactions POST error:", txError);
    return NextResponse.json(
      { error: toFriendlyError(txError, "Could not create transaction. Please try again.") },
      { status: 400 }
    );
  }

  if (parsed.data.milestones.length > 0) {
    const milestoneRows = parsed.data.milestones.map((m, index) => ({
      transaction_id: tx.id,
      title: m.title,
      description: m.description || null,
      target_date: m.target_date,
      status: "pending",
      sort_order: index + 1,
    }));
    await supabase.from("milestones").insert(milestoneRows);
  }

  await supabase.from("audit_logs").insert({
    entity_type: "transaction",
    entity_id: tx.id,
    transaction_id: tx.id,
    action: "created",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Created transaction ${tx.reference_code} (${tx.commodity_name}, expected ${tx.expected_procurement_mt} MT).`,
    before_state: null,
    after_state: {
      reference_code: tx.reference_code,
      capital_deployed_ngn: tx.capital_deployed_ngn,
      expected_procurement_mt: tx.expected_procurement_mt,
      deviation_threshold_pct: tx.deviation_threshold_pct,
      milestones_count: parsed.data.milestones.length,
    },
  });

  return NextResponse.json({ transaction: tx }, { status: 201 });
}
