import { execSync } from "node:child_process";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { refreshMarketPrices } from "../src/lib/market-data";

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

const OFFICIAL_ORG_NAMES = new Set([
  "Prudent Monitoring Ltd",
  "Investor A",
  "Investor B",
  "Alpha Commodities",
  "Horizon Trading",
  "Meridian Minerals",
]);

const TABLES_IN_DELETE_ORDER = [
  "audit_logs",
  "evidence_files",
  "recommendations",
  "risk_alerts",
  "repayments",
  "monitoring_reports",
  "milestones",
  "transactions",
] as const;

async function clearStorageBucket(bucket: string, prefix = ""): Promise<number> {
  const { data: items, error } = await supabase.storage
    .from(bucket)
    .list(prefix, { limit: 100 });

  if (error || !items || items.length === 0) return 0;

  let removed = 0;
  const filesToRemove: string[] = [];

  for (const item of items) {
    const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null) {
      removed += await clearStorageBucket(bucket, fullPath);
    } else {
      filesToRemove.push(fullPath);
    }
  }

  if (filesToRemove.length > 0) {
    const { error: removeErr } = await supabase.storage
      .from(bucket)
      .remove(filesToRemove);
    if (!removeErr) removed += filesToRemove.length;
  }

  return removed;
}

async function resetDemo() {
  console.log("Resetting Prudent Monitoring demo database to clean initial state...");

  // 1. Delete all transactional records in safe foreign-key order
  for (const table of TABLES_IN_DELETE_ORDER) {
    const { error } = await supabase
      .from(table)
      .delete()
      .not("id", "is", null);

    if (error) {
      throw new Error(`Failed clearing table "${table}": ${error.message}`);
    }
    console.log(`  Cleared table: ${table}`);
  }

  // 2. Clean any orphaned non-official test organizations (keeping ones with active profiles)
  const { data: orgs } = await supabase
    .from("organizations")
    .select("id, name");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("organization_id");

  const referencedOrgIds = new Set(
    (profiles ?? []).map((p) => p.organization_id as string)
  );

  for (const org of orgs ?? []) {
    if (!OFFICIAL_ORG_NAMES.has(org.name) && !referencedOrgIds.has(org.id)) {
      const { error } = await supabase
        .from("organizations")
        .delete()
        .eq("id", org.id);
      if (!error) {
        console.log(`  Removed orphaned test organization: ${org.name}`);
      }
    }
  }

  // 3. Remove any uploaded test files from private storage bucket
  const removedFiles = await clearStorageBucket("monitoring-evidence");
  if (removedFiles > 0) {
    console.log(`  Removed ${removedFiles} uploaded file(s) from monitoring-evidence`);
  }

  // 4. Re-seed official Ark Capital sample data (idempotent)
  console.log("\nRe-running scripts/seed.ts...");
  execSync("npx tsx scripts/seed.ts", { stdio: "inherit" });

  // 5. Refresh live commodity & FX prices so Soybeans and USD/NGN are fresh
  console.log("\nRefreshing live commodity prices and USD/NGN FX rate...");
  const market = await refreshMarketPrices({ force: true });
  console.log(
    `  Market refresh complete: FX 1 USD = NGN ${market.fxRate} (${market.fxSource})`
  );
  if (market.soybeansSource) {
    console.log(`  Soybeans source: ${market.soybeansSource}`);
  }
  if (market.triggeredAlertsCount > 0) {
    console.log(`  Automated price movement alerts: ${market.triggeredAlertsCount}`);
  }

  console.log("\nClean demo database reset complete.");
}

resetDemo().catch((err) => {
  console.error("Demo reset failed:", err);
  process.exit(1);
});
