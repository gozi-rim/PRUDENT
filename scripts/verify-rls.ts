import assert from "node:assert/strict";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { calculateTransactionMetrics } from "../src/lib/metrics";

dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const demoPassword = process.env.DEMO_SEED_PASSWORD ?? "PrudentDemo2026!";

if (!supabaseUrl || !anonKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
  );
  process.exit(1);
}

async function signInAs(email: string) {
  const client = createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({
    email,
    password: demoPassword,
  });
  if (error) {
    throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  }
  return client;
}

async function computeTotalExposure(client: Awaited<ReturnType<typeof signInAs>>) {
  const { data: txs, error: txErr } = await client
    .from("transactions")
    .select(
      "id, reference_code, capital_deployed_ngn, expected_procurement_mt, deviation_threshold_pct"
    );
  if (txErr) throw txErr;

  const { data: reps, error: repErr } = await client
    .from("repayments")
    .select("transaction_id, amount_ngn");
  if (repErr) throw repErr;

  const { data: reports, error: mrErr } = await client
    .from("monitoring_reports")
    .select("transaction_id, status, observed_procurement_mt, published_at, created_at");
  if (mrErr) throw mrErr;

  const txList = (txs ?? []) as Array<{
    id: string;
    reference_code: string;
    capital_deployed_ngn: number;
    expected_procurement_mt: number;
    deviation_threshold_pct: number;
  }>;
  const repList = (reps ?? []) as Array<{
    transaction_id: string;
    amount_ngn: number;
  }>;
  const reportList = (reports ?? []) as Array<{
    transaction_id: string;
    status: "draft" | "published" | "amended";
    observed_procurement_mt: number;
    published_at: string | null;
    created_at: string;
  }>;

  let totalExposure = 0;
  for (const tx of txList) {
    const txReps = repList.filter((r) => r.transaction_id === tx.id);
    const txReports = reportList.filter((r) => r.transaction_id === tx.id);
    const metrics = calculateTransactionMetrics(tx, txReps, txReports);
    totalExposure += metrics.outstandingPrincipalNgn;
  }

  return { txs: txList, reports: reportList, totalExposure };
}

async function verify() {
  console.log("Verifying Row-Level Security policies...");

  // 1. Investor A
  const investorA = await signInAs("investor.a@arkdemo.com");
  const invAData = await computeTotalExposure(investorA);
  const invARefs = invAData.txs.map((t) => t.reference_code).sort();
  assert.deepEqual(invARefs, ["TXN-2026-001", "TXN-2026-002"]);
  assert.equal(
    invAData.reports.filter((r) => r.status === "draft").length,
    0,
    "Investor A must never see draft reports"
  );
  assert.equal(
    invAData.totalExposure,
    130_000_000,
    "Investor A total outstanding exposure must equal NGN 130,000,000"
  );
  console.log("PASS: Investor A sees only Alpha & Horizon, 0 drafts, exposure = NGN 130,000,000");

  // 2. Investor B
  const investorB = await signInAs("investor.b@arkdemo.com");
  const invBData = await computeTotalExposure(investorB);
  const invBRefs = invBData.txs.map((t) => t.reference_code).sort();
  assert.deepEqual(invBRefs, ["TXN-2026-003"]);
  assert.equal(
    invBData.totalExposure,
    50_000_000,
    "Investor B total outstanding exposure must equal NGN 50,000,000"
  );
  console.log("PASS: Investor B sees only Meridian, exposure = NGN 50,000,000");

  // 3. Investee (Alpha Commodities)
  const alpha = await signInAs("ops@alphacommodities.com");
  const alphaData = await computeTotalExposure(alpha);
  const alphaRefs = alphaData.txs.map((t) => t.reference_code);
  assert.deepEqual(alphaRefs, ["TXN-2026-001"]);
  assert.equal(
    alphaData.reports.filter((r) => r.status === "draft").length,
    0,
    "Investee must never see draft reports"
  );

  const { data: alphaOrgs } = await alpha.from("organizations").select("name, type");
  const alphaInvestorOrgs = ((alphaOrgs ?? []) as Array<{ name: string; type: string }>)
    .filter((o) => o.type === "investor")
    .map((o) => o.name);
  assert.deepEqual(
    alphaInvestorOrgs,
    ["Investor A"],
    "Alpha Commodities must see ONLY Investor A under Authorized Investor Access"
  );

  const { error: insertReportErr } = await alpha.from("monitoring_reports").insert({
    transaction_id: alphaData.txs[0].id,
    report_number: "MR-UNAUTHORIZED",
    status: "draft",
    observed_procurement_mt: 100,
    summary: "Unauthorized attempt",
    field_observations: "Should be blocked by RLS",
    inspection_date: "2026-12-23",
  });
  assert.ok(insertReportErr, "Investee must be blocked from inserting monitoring reports");

  const { data: updatedTx } = await alpha
    .from("transactions")
    .update({ status: "completed" })
    .eq("id", alphaData.txs[0].id)
    .select("id");
  assert.equal(
    (updatedTx ?? []).length,
    0,
    "Investee must be blocked from updating transactions"
  );
  console.log("PASS: Alpha Commodities scoped to own tx, 0 drafts, reads Investor A, writes blocked");

  // 4. Prudent Admin
  const admin = await signInAs("admin@prudentmonitoring.com");
  const adminData = await computeTotalExposure(admin);
  assert.equal(adminData.txs.length, 3, "Prudent Admin must see all 3 transactions");
  assert.ok(
    adminData.reports.filter((r) => r.status === "draft").length >= 1,
    "Prudent Admin must see draft monitoring reports"
  );
  console.log("PASS: Prudent Admin sees all 3 transactions and draft monitoring reports");

  console.log("All RLS verification checks passed.");
}

verify().catch((err) => {
  console.error("RLS verification failed:", err);
  process.exit(1);
});
