import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local."
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD ?? "PrudentDemo2026!";

const ORGS = [
  {
    name: "Prudent Monitoring Ltd",
    type: "prudent",
    sector: "Independent Monitoring & Verification",
    registration_ref: "RC-1904821",
  },
  {
    name: "Investor A",
    type: "investor",
    sector: "Institutional Trade Finance",
    registration_ref: "INV-A-001",
  },
  {
    name: "Investor B",
    type: "investor",
    sector: "Commodity & Mining Credit",
    registration_ref: "INV-B-002",
  },
  {
    name: "Alpha Commodities",
    type: "investee",
    sector: "Agricultural Export Trading",
    registration_ref: "RC-4421908",
  },
  {
    name: "Horizon Trading",
    type: "investee",
    sector: "Grains & Oilseeds",
    registration_ref: "RC-5182044",
  },
  {
    name: "Meridian Minerals",
    type: "investee",
    sector: "Solid Minerals & Mining",
    registration_ref: "RC-6093112",
  },
] as const;

const USERS = [
  {
    email: "admin@prudentmonitoring.com",
    full_name: "Tunde Adeyemi",
    role: "prudent_admin",
    org_name: "Prudent Monitoring Ltd",
  },
  {
    email: "investor.a@arkdemo.com",
    full_name: "Amina Bello",
    role: "investor",
    org_name: "Investor A",
  },
  {
    email: "investor.b@arkdemo.com",
    full_name: "Chinedu Okafor",
    role: "investor",
    org_name: "Investor B",
  },
  {
    email: "ops@alphacommodities.com",
    full_name: "Ibrahim Musa",
    role: "investee",
    org_name: "Alpha Commodities",
  },
  {
    email: "ops@horizontrading.com",
    full_name: "Ngozi Eze",
    role: "investee",
    org_name: "Horizon Trading",
  },
  {
    email: "ops@meridianminerals.com",
    full_name: "Damilola Ogunleye",
    role: "investee",
    org_name: "Meridian Minerals",
  },
] as const;

function buildHistorySeries(
  commodityCode: string,
  baseUsd: number,
  fxRate: number,
  sourceName: string,
  isSimulated: boolean,
  dailyDrifts: number[]
) {
  const rows = [];
  const today = new Date("2026-12-23T00:00:00Z");

  for (let i = dailyDrifts.length - 1; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - i);
    const priceDate = date.toISOString().slice(0, 10);
    const driftFactor = 1 + dailyDrifts[dailyDrifts.length - 1 - i];
    const priceUsd = Math.round(baseUsd * driftFactor * 100) / 100;
    const priceNgn = Math.round(priceUsd * fxRate);
    rows.push({
      commodity_code: commodityCode,
      price_date: priceDate,
      price_usd_per_mt: priceUsd,
      price_ngn_per_mt: priceNgn,
      source_name: sourceName,
      is_simulated: isSimulated,
    });
  }

  return rows;
}

async function seed() {
  console.log("Seeding Prudent Monitoring database...");

  // 1. Upsert Organizations
  const { error: orgError } = await supabase
    .from("organizations")
    .upsert(ORGS, { onConflict: "name" });

  if (orgError) throw orgError;

  const { data: orgRows, error: fetchOrgError } = await supabase
    .from("organizations")
    .select("id, name");

  if (fetchOrgError || !orgRows) throw fetchOrgError;
  const orgIdByName = new Map(orgRows.map((o) => [o.name, o.id]));

  // 2. Idempotently create/find Auth users and upsert Profiles
  const { data: existingUsersData, error: listUsersError } =
    await supabase.auth.admin.listUsers({ perPage: 100 });
  if (listUsersError) throw listUsersError;

  const userIdByEmail = new Map(
    existingUsersData.users
      .filter((u) => u.email)
      .map((u) => [u.email!.toLowerCase(), u.id])
  );

  for (const user of USERS) {
    let userId = userIdByEmail.get(user.email.toLowerCase());

    if (!userId) {
      const { data: created, error: createError } =
        await supabase.auth.admin.createUser({
          email: user.email,
          password: DEMO_PASSWORD,
          email_confirm: true,
        });
      if (createError) throw createError;
      userId = created.user.id;
      userIdByEmail.set(user.email.toLowerCase(), userId);
    }

    const organizationId = orgIdByName.get(user.org_name);
    if (!organizationId) {
      throw new Error(`Missing organization id for ${user.org_name}`);
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        organization_id: organizationId,
      },
      { onConflict: "id" }
    );
    if (profileError) throw profileError;
  }

  const adminId = userIdByEmail.get("admin@prudentmonitoring.com")!;

  // 3. Upsert Transactions
  const txDefs = [
    {
      reference_code: "TXN-2026-001",
      investee_org_id: orgIdByName.get("Alpha Commodities")!,
      investor_org_id: orgIdByName.get("Investor A")!,
      commodity_code: "SESAME",
      commodity_name: "Sesame",
      commercial_activity: "Export-grade white sesame procurement and aggregation in Kano",
      capital_deployed_ngn: 100_000_000,
      expected_procurement_mt: 100,
      deviation_threshold_pct: 10,
      procurement_price_ngn_per_mt: 1_000_000,
      projected_selling_price_ngn_per_mt: 1_320_000,
      price_alert_threshold_pct: 10,
      start_date: "2026-10-01",
      maturity_date: "2027-03-31",
      status: "at_risk",
      created_by: adminId,
    },
    {
      reference_code: "TXN-2026-002",
      investee_org_id: orgIdByName.get("Horizon Trading")!,
      investor_org_id: orgIdByName.get("Investor A")!,
      commodity_code: "SOYBEANS",
      commodity_name: "Soybeans",
      commercial_activity: "Bulk soybean aggregation for domestic processing off-take",
      capital_deployed_ngn: 50_000_000,
      expected_procurement_mt: 120,
      deviation_threshold_pct: 10,
      procurement_price_ngn_per_mt: 415_000,
      projected_selling_price_ngn_per_mt: 540_000,
      price_alert_threshold_pct: 10,
      start_date: "2026-10-15",
      maturity_date: "2027-04-15",
      status: "active",
      created_by: adminId,
    },
    {
      reference_code: "TXN-2026-003",
      investee_org_id: orgIdByName.get("Meridian Minerals")!,
      investor_org_id: orgIdByName.get("Investor B")!,
      commodity_code: "LITHIUM",
      commodity_name: "Lithium",
      commercial_activity: "Lithium ore extraction, assaying, and warehouse staging in Nasarawa",
      capital_deployed_ngn: 60_000_000,
      expected_procurement_mt: 15,
      deviation_threshold_pct: 10,
      procurement_price_ngn_per_mt: 4_000_000,
      projected_selling_price_ngn_per_mt: 5_100_000,
      price_alert_threshold_pct: 10,
      start_date: "2026-09-20",
      maturity_date: "2027-03-20",
      status: "active",
      created_by: adminId,
    },
  ];

  const { error: txError } = await supabase
    .from("transactions")
    .upsert(txDefs, { onConflict: "reference_code" });
  if (txError) throw txError;

  const { data: txRows, error: fetchTxError } = await supabase
    .from("transactions")
    .select("id, reference_code");
  if (fetchTxError || !txRows) throw fetchTxError;
  const txIdByRef = new Map(txRows.map((t) => [t.reference_code, t.id]));

  const alphaTxId = txIdByRef.get("TXN-2026-001")!;
  const horizonTxId = txIdByRef.get("TXN-2026-002")!;
  const meridianTxId = txIdByRef.get("TXN-2026-003")!;

  // 4. Milestones (idempotent check by transaction_id count)
  const milestoneSets = [
    {
      txId: alphaTxId,
      items: [
        {
          title: "Farmer Aggregation & Farm-Gate Intake",
          description: "Procure 100 metric tonnes of cleaned white sesame.",
          target_date: "2026-11-30",
          status: "delayed",
          sort_order: 1,
        },
        {
          title: "Warehouse Quality Inspection & Weighing",
          description: "Independent moisture and purity verification at Kano depot.",
          target_date: "2026-12-15",
          status: "in_progress",
          sort_order: 2,
        },
        {
          title: "Export Port Staging & Buyer Settlement",
          description: "Deliver verified cargo to Apapa terminal for buyer settlement.",
          target_date: "2027-02-28",
          status: "pending",
          sort_order: 3,
        },
      ],
    },
    {
      txId: horizonTxId,
      items: [
        {
          title: "Primary Soybean Aggregation",
          description: "Complete 120 metric tonnes intake across Kaduna depots.",
          target_date: "2026-12-20",
          status: "in_progress",
          sort_order: 1,
        },
        {
          title: "Processor Delivery & Invoicing",
          description: "Dispatch lots to contracted domestic oil mill.",
          target_date: "2027-02-15",
          status: "pending",
          sort_order: 2,
        },
      ],
    },
    {
      txId: meridianTxId,
      items: [
        {
          title: "Ore Extraction & Crushing",
          description: "Extract and stage 15 metric tonnes of lithium ore.",
          target_date: "2026-12-10",
          status: "completed",
          sort_order: 1,
        },
        {
          title: "Assay Verification & Off-Take Release",
          description: "Confirm grade certificate and complete buyer handover.",
          target_date: "2027-02-10",
          status: "in_progress",
          sort_order: 2,
        },
      ],
    },
  ];

  for (const group of milestoneSets) {
    const { data: existing } = await supabase
      .from("milestones")
      .select("id")
      .eq("transaction_id", group.txId)
      .limit(1);
    if (!existing || existing.length === 0) {
      const { error } = await supabase.from("milestones").insert(
        group.items.map((item) => ({
          transaction_id: group.txId,
          ...item,
        }))
      );
      if (error) throw error;
    }
  }

  // 5. Repayments (idempotent by payment_reference lookup)
  const repaymentDefs = [
    {
      transaction_id: alphaTxId,
      amount_ngn: 20_000_000,
      repayment_date: "2026-12-05",
      payment_reference: "PAY-ALPHA-2026-001",
      notes: "Partial principal settlement from initial 20 MT buyer release.",
      recorded_by: adminId,
    },
    {
      transaction_id: meridianTxId,
      amount_ngn: 10_000_000,
      repayment_date: "2026-12-08",
      payment_reference: "PAY-MERIDIAN-2026-001",
      notes: "First tranche principal repayment following ore staging milestone.",
      recorded_by: adminId,
    },
  ];

  for (const rep of repaymentDefs) {
    const { data: existing } = await supabase
      .from("repayments")
      .select("id")
      .eq("payment_reference", rep.payment_reference)
      .limit(1);
    if (!existing || existing.length === 0) {
      const { error } = await supabase.from("repayments").insert(rep);
      if (error) throw error;
    }
  }

  // 6. Monitoring Reports (3 published + 1 draft on Alpha Commodities)
  const reportDefs = [
    {
      transaction_id: alphaTxId,
      report_number: "MR-ALPHA-001",
      status: "published",
      observed_procurement_mt: 80,
      summary: "Verified 80 MT white sesame in Kano warehouse (20% below 100 MT target).",
      field_observations:
        "Physical bag count confirmed 1,600 x 50kg bags stored on dry pallets. Moisture averaged 6.2%. Remaining 20 MT delayed due to seasonal supplier bottleneck.",
      inspection_date: "2026-12-09",
      created_by: adminId,
      verified_by: adminId,
      verified_at: "2026-12-10T10:00:00Z",
      published_at: "2026-12-10T10:00:00Z",
    },
    {
      transaction_id: alphaTxId,
      report_number: "MR-ALPHA-002-DRAFT",
      status: "draft",
      observed_procurement_mt: 96,
      summary: "Draft follow-up inspection pending weighbridge ticket verification.",
      field_observations:
        "Investee reported an additional 16 MT in transit. Unverified draft: must not be published or included in investor exposure metrics until confirmed.",
      inspection_date: "2026-12-20",
      created_by: adminId,
      verified_by: null,
      verified_at: null,
      published_at: null,
    },
    {
      transaction_id: horizonTxId,
      report_number: "MR-HORIZON-001",
      status: "published",
      observed_procurement_mt: 115,
      summary: "Verified 115 MT soybeans aggregated (4.17% variance, within 10% threshold).",
      field_observations:
        "Warehouse stock count matches ledger records. Grain cleanliness meets off-taker specification. Remaining 5 MT scheduled within 7 days.",
      inspection_date: "2026-12-11",
      created_by: adminId,
      verified_by: adminId,
      verified_at: "2026-12-12T10:00:00Z",
      published_at: "2026-12-12T10:00:00Z",
    },
    {
      transaction_id: meridianTxId,
      report_number: "MR-MERIDIAN-001",
      status: "published",
      observed_procurement_mt: 14.5,
      summary: "Verified 14.5 MT lithium ore staged (3.33% variance, within 10% threshold).",
      field_observations:
        "Stockpile volume confirmed by certified weighbridge receipts. Grade assay samples submitted to independent lab.",
      inspection_date: "2026-12-13",
      created_by: adminId,
      verified_by: adminId,
      verified_at: "2026-12-14T10:00:00Z",
      published_at: "2026-12-14T10:00:00Z",
    },
  ];

  const { error: reportError } = await supabase
    .from("monitoring_reports")
    .upsert(reportDefs, { onConflict: "transaction_id,report_number" });
  if (reportError) throw reportError;

  const { data: alphaPublishedReport } = await supabase
    .from("monitoring_reports")
    .select("id")
    .eq("transaction_id", alphaTxId)
    .eq("report_number", "MR-ALPHA-001")
    .single();

  // 7. Automated Risk Alert on Alpha Commodities (20% shortfall vs 10% threshold)
  const { data: existingAlert } = await supabase
    .from("risk_alerts")
    .select("id")
    .eq("transaction_id", alphaTxId)
    .eq("alert_type", "procurement_shortfall")
    .limit(1);

  let alphaAlertId: string | null = existingAlert?.[0]?.id ?? null;

  if (!alphaAlertId && alphaPublishedReport) {
    const { data: insertedAlert, error: alertError } = await supabase
      .from("risk_alerts")
      .insert({
        transaction_id: alphaTxId,
        source_report_id: alphaPublishedReport.id,
        alert_type: "procurement_shortfall",
        severity: "high",
        title: "Procurement Shortfall Exceeds Threshold (20.0%)",
        description:
          "Verified actual procurement of 80 MT is 20.0% below the expected 100 MT target, exceeding the 10.0% deviation threshold.",
        metric_expected: 100,
        metric_actual: 80,
        deviation_pct: 20,
        status: "open",
        is_automated: true,
        created_by: adminId,
      })
      .select("id")
      .single();
    if (alertError) throw alertError;
    alphaAlertId = insertedAlert.id;
  }

  // 8. Prudent Recommendation on Alpha Commodities
  const { data: existingRec } = await supabase
    .from("recommendations")
    .select("id")
    .eq("transaction_id", alphaTxId)
    .limit(1);

  if (!existingRec || existingRec.length === 0) {
    const { error: recError } = await supabase.from("recommendations").insert({
      transaction_id: alphaTxId,
      risk_alert_id: alphaAlertId,
      title: "Secure Secondary Suppliers for Remaining 20 MT",
      action_plan:
        "Alpha Commodities should lock in backup deliveries from two pre-vetted Jigawa aggregators within 14 days and submit weighbridge tickets for Prudent inspection before the next disbursement milestone.",
      priority: "urgent",
      status: "open",
      created_by: adminId,
    });
    if (recError) throw recError;
  }

  // 9. Initial Audit Logs (append-only, seeded only if empty for Alpha tx)
  const { data: existingLogs } = await supabase
    .from("audit_logs")
    .select("id")
    .eq("transaction_id", alphaTxId)
    .limit(1);

  if ((!existingLogs || existingLogs.length === 0) && alphaPublishedReport) {
    const { error: logError } = await supabase.from("audit_logs").insert([
      {
        entity_type: "transaction",
        entity_id: alphaTxId,
        transaction_id: alphaTxId,
        action: "created",
        actor_id: adminId,
        actor_role: "prudent_admin",
        summary: "Created transaction TXN-2026-001 for Alpha Commodities (assigned to Investor A).",
        before_state: null,
        after_state: { capital_deployed_ngn: 100_000_000, expected_procurement_mt: 100 },
      },
      {
        entity_type: "monitoring_report",
        entity_id: alphaPublishedReport.id,
        transaction_id: alphaTxId,
        action: "verified_and_published",
        actor_id: adminId,
        actor_role: "prudent_admin",
        summary: "Verified and published MR-ALPHA-001 with 80 MT actual procurement.",
        before_state: { status: "draft" },
        after_state: { status: "published", observed_procurement_mt: 80 },
      },
      {
        entity_type: "risk_alert",
        entity_id: alphaAlertId ?? alphaTxId,
        transaction_id: alphaTxId,
        action: "auto_triggered",
        actor_id: adminId,
        actor_role: "prudent_admin",
        summary: "Automated shortfall alert triggered: 20.0% shortfall exceeds 10.0% threshold.",
        before_state: null,
        after_state: { expected_mt: 100, actual_mt: 80, deviation_pct: 20 },
      },
    ]);
    if (logError) throw logError;
  }

  // 10. Initial Commodity Prices & 30-day Baseline History
  const fxRate = 1550;
  const priceDefs = [
    {
      commodity_code: "SESAME",
      commodity_name: "Sesame",
      price_usd_per_mt: 780,
      price_ngn_per_mt: 780 * fxRate,
      fx_rate_usd_ngn: fxRate,
      unit: "per metric tonne",
      source_name: "Reference Benchmark (Simulated)",
      is_simulated: true,
      fetched_at: new Date().toISOString(),
    },
    {
      commodity_code: "SOYBEANS",
      commodity_name: "Soybeans",
      price_usd_per_mt: 365,
      price_ngn_per_mt: 365 * fxRate,
      fx_rate_usd_ngn: fxRate,
      unit: "per metric tonne",
      source_name: "Initial Seed Baseline (Live Refresh Pending)",
      is_simulated: true,
      fetched_at: new Date().toISOString(),
    },
    {
      commodity_code: "LITHIUM",
      commodity_name: "Lithium",
      price_usd_per_mt: 3100,
      price_ngn_per_mt: 3100 * fxRate,
      fx_rate_usd_ngn: fxRate,
      unit: "per metric tonne",
      source_name: "Reference Benchmark (Simulated)",
      is_simulated: true,
      fetched_at: new Date().toISOString(),
    },
  ];

  const { error: priceError } = await supabase
    .from("commodity_prices")
    .upsert(priceDefs, { onConflict: "commodity_code" });
  if (priceError) throw priceError;

  const drifts30 = [
    -0.025, -0.022, -0.018, -0.021, -0.015, -0.012, -0.016, -0.011, -0.008, -0.005,
    -0.009, -0.004, 0.001, 0.004, 0.002, -0.002, 0.003, 0.007, 0.005, 0.009,
    0.012, 0.008, 0.006, 0.003, 0.005, 0.002, -0.001, 0.001, 0.002, 0.0,
  ];

  const historyRows = [
    ...buildHistorySeries("SESAME", 780, fxRate, "Reference Benchmark (Simulated)", true, drifts30),
    ...buildHistorySeries(
      "SOYBEANS",
      365,
      fxRate,
      "Initial Seed Baseline (Live Refresh Pending)",
      true,
      drifts30.map((d) => d * 0.8)
    ),
    ...buildHistorySeries(
      "LITHIUM",
      3100,
      fxRate,
      "Reference Benchmark (Simulated)",
      true,
      drifts30.map((d) => -d * 1.1)
    ),
  ];

  const { error: historyError } = await supabase
    .from("commodity_price_history")
    .upsert(historyRows, { onConflict: "commodity_code,price_date" });
  if (historyError) throw historyError;

  console.log("Seed completed successfully.");
  console.log("Demo accounts password:", DEMO_PASSWORD);
  for (const user of USERS) {
    console.log(`  - ${user.role}: ${user.email} (${user.org_name})`);
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
