import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { refreshMarketPrices } from "../src/lib/market-data";
import { createAdminClient } from "../src/lib/supabase/admin";

async function main() {
  console.log("Testing live external commodity & FX refresh...");
  const result = await refreshMarketPrices({ force: true });
  console.log("Refresh result:", JSON.stringify(result, null, 2));

  const admin = createAdminClient();
  const { data: prices, error: priceErr } = await admin
    .from("commodity_prices")
    .select("*")
    .order("commodity_name");
  if (priceErr) throw priceErr;

  console.log("\nCached commodity_prices:");
  for (const p of prices ?? []) {
    console.log(
      `  - ${p.commodity_code}: $${p.price_usd_per_mt}/MT | NGN ${p.price_ngn_per_mt}/MT | FX ${p.fx_rate_usd_ngn} | simulated=${p.is_simulated} | source=${p.source_name}`
    );
  }

  const { count } = await admin
    .from("commodity_price_history")
    .select("id", { count: "exact", head: true })
    .eq("commodity_code", "SOYBEANS");
  console.log(`\nSOYBEANS history rows in Supabase: ${count ?? 0}`);
}

main().catch((err) => {
  console.error("Market verification failed:", err);
  process.exit(1);
});
