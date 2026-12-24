import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { refreshMarketPrices } from "@/lib/market-data";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const [pricesRes, historyRes] = await Promise.all([
    supabase.from("commodity_prices").select("*").order("commodity_name"),
    supabase
      .from("commodity_price_history")
      .select("*")
      .order("price_date", { ascending: true }),
  ]);

  return NextResponse.json({
    prices: pricesRes.data ?? [],
    history: historyRes.data ?? [],
  });
}

export async function POST() {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can trigger a market data refresh." },
      { status: 403 }
    );
  }

  const result = await refreshMarketPrices({
    force: true,
    actorId: context.profile.id,
  });

  return NextResponse.json(result);
}
