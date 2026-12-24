import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { formatNgn } from "@/lib/metrics";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRepaymentSchema } from "@/lib/validation";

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
      { error: "Only Prudent Management can record repayments." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createRepaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid repayment input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data: tx } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", transactionId)
    .single();

  if (!tx) {
    return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  }

  const { data: existingReps } = await supabase
    .from("repayments")
    .select("amount_ngn")
    .eq("transaction_id", transactionId);

  const repaidSoFar = (existingReps ?? []).reduce(
    (sum, r) => sum + Number(r.amount_ngn),
    0
  );
  const outstandingBefore = Math.max(
    0,
    Number(tx.capital_deployed_ngn) - repaidSoFar
  );

  if (parsed.data.amount_ngn > outstandingBefore) {
    return NextResponse.json(
      {
        error: `Repayment exceeds current outstanding principal of ${formatNgn(outstandingBefore)}.`,
      },
      { status: 400 }
    );
  }

  const { data: repayment, error } = await supabase
    .from("repayments")
    .insert({
      transaction_id: transactionId,
      amount_ngn: parsed.data.amount_ngn,
      repayment_date: parsed.data.repayment_date,
      payment_reference: parsed.data.payment_reference,
      notes: parsed.data.notes || null,
      recorded_by: context.profile.id,
    })
    .select("*")
    .single();

  if (error || !repayment) {
    console.error("Repayments POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not record repayment. Please try again.") },
      { status: 400 }
    );
  }

  const outstandingAfter = Math.max(0, outstandingBefore - parsed.data.amount_ngn);
  if (outstandingAfter === 0) {
    await supabase
      .from("transactions")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", transactionId);
  }

  await supabase.from("audit_logs").insert({
    entity_type: "repayment",
    entity_id: repayment.id,
    transaction_id: transactionId,
    action: "repayment_recorded",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Recorded principal repayment of ${formatNgn(parsed.data.amount_ngn)} (ref: ${parsed.data.payment_reference}). Outstanding reduced to ${formatNgn(outstandingAfter)}.`,
    before_state: { outstanding_principal_ngn: outstandingBefore },
    after_state: {
      repayment_amount_ngn: parsed.data.amount_ngn,
      outstanding_principal_ngn: outstandingAfter,
    },
  });

  return NextResponse.json(
    { repayment, outstandingAfter },
    { status: 201 }
  );
}
