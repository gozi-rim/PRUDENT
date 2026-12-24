import { createAdminClient } from "@/lib/supabase/admin";
import {
  calculateMarketExposure,
  convertCentsPerBushelToUsdPerMt,
} from "@/lib/market-metrics";
import { calculateTransactionMetrics, formatNgn } from "@/lib/metrics";
import type { CommodityPrice, MonitoringReport, Repayment, Transaction } from "@/types/database";

interface LiveFxResult {
  rate: number;
  sourceName: string;
}

interface LiveHistoryPoint {
  date: string;
  priceUsdPerMt: number;
}

interface LiveCommodityResult {
  latestUsdPerMt: number;
  history: LiveHistoryPoint[];
  sourceName: string;
}

export interface RefreshMarketResult {
  refreshed: boolean;
  usedFallback: boolean;
  warning: string | null;
  fxRate: number;
  fxSource: string;
  soybeansSource: string | null;
  triggeredAlertsCount: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export async function fetchLiveUsdNgnRate(): Promise<LiveFxResult | null> {
  // Primary: open.er-api.com (no API key required)
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as { rates?: { NGN?: number } };
      const rate = Number(json.rates?.NGN);
      if (Number.isFinite(rate) && rate > 100) {
        return { rate: Math.round(rate * 100) / 100, sourceName: "ExchangeRate-API (USD/NGN)" };
      }
    }
  } catch {
    // Fall through to secondary provider
  }

  // Fallback: fawazahmed0 currency API via jsDelivr CDN
  try {
    const res = await fetch(
      "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      {
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      }
    );
    if (res.ok) {
      const json = (await res.json()) as { usd?: { ngn?: number } };
      const rate = Number(json.usd?.ngn);
      if (Number.isFinite(rate) && rate > 100) {
        return {
          rate: Math.round(rate * 100) / 100,
          sourceName: "Fawazahmed0 Currency API (USD/NGN)",
        };
      }
    }
  } catch {
    // Both FX sources unreachable
  }

  return null;
}

export async function fetchLiveSoybeansData(): Promise<LiveCommodityResult | null> {
  // Primary: Yahoo Finance CBOT Soybeans Futures (ZS=F)
  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/ZS=F?range=3mo&interval=1d",
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; PrudentMonitoring/1.0)",
        },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      }
    );

    if (res.ok) {
      const json = (await res.json()) as {
        chart?: {
          result?: Array<{
            timestamp?: number[];
            meta?: { regularMarketPrice?: number };
            indicators?: { quote?: Array<{ close?: Array<number | null> }> };
          }>;
        };
      };

      const result = json.chart?.result?.[0];
      const timestamps = result?.timestamp ?? [];
      const closes = result?.indicators?.quote?.[0]?.close ?? [];

      const history: LiveHistoryPoint[] = [];
      for (let i = 0; i < Math.min(timestamps.length, closes.length); i += 1) {
        const closeVal = closes[i];
        const ts = timestamps[i];
        if (typeof closeVal === "number" && Number.isFinite(closeVal) && closeVal > 0 && ts) {
          const date = new Date(ts * 1000).toISOString().slice(0, 10);
          history.push({
            date,
            priceUsdPerMt: convertCentsPerBushelToUsdPerMt(closeVal),
          });
        }
      }

      const regularPrice = result?.meta?.regularMarketPrice;
      const latestUsdPerMt =
        typeof regularPrice === "number" && Number.isFinite(regularPrice) && regularPrice > 0
          ? convertCentsPerBushelToUsdPerMt(regularPrice)
          : history[history.length - 1]?.priceUsdPerMt;

      if (latestUsdPerMt && latestUsdPerMt > 0) {
        return {
          latestUsdPerMt,
          history,
          sourceName: "Yahoo Finance (CBOT Soybeans Futures ZS=F)",
        };
      }
    }
  } catch {
    // Fall through to FRED CSV
  }

  // Fallback: FRED official public CSV (IMF Global Price of Soybeans, USD/MT)
  try {
    const res = await fetch(
      "https://fred.stlouisfed.org/graph/fredgraph.csv?id=PSOYBUSDM",
      {
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      }
    );

    if (res.ok) {
      const csvText = await res.text();
      const lines = csvText.trim().split(/\r?\n/).slice(1);
      const parsed: LiveHistoryPoint[] = [];

      for (const line of lines) {
        const [date, rawVal] = line.split(",");
        if (!date || !rawVal || rawVal.trim() === ".") continue;
        const val = Number(rawVal.trim());
        if (Number.isFinite(val) && val > 0) {
          parsed.push({
            date: date.trim(),
            priceUsdPerMt: Math.round(val * 100) / 100,
          });
        }
      }

      const recent = parsed.slice(-24);
      const latest = recent[recent.length - 1];
      if (latest) {
        return {
          latestUsdPerMt: latest.priceUsdPerMt,
          history: recent,
          sourceName: "FRED / IMF Global Price of Soybeans (PSOYBUSDM)",
        };
      }
    }
  } catch {
    // Both Soybeans providers unreachable
  }

  return null;
}

export async function refreshMarketPrices(options?: {
  force?: boolean;
  actorId?: string | null;
}): Promise<RefreshMarketResult> {
  const admin = createAdminClient();
  const force = options?.force ?? false;

  const { data: cachedPrices } = await admin.from("commodity_prices").select("*");
  const pricesList = (cachedPrices ?? []) as CommodityPrice[];
  const cachedSoybeans = pricesList.find((p) => p.commodity_code === "SOYBEANS");

  if (
    !force &&
    cachedSoybeans &&
    !cachedSoybeans.is_simulated &&
    Date.now() - new Date(cachedSoybeans.fetched_at).getTime() < CACHE_TTL_MS
  ) {
    return {
      refreshed: false,
      usedFallback: false,
      warning: null,
      fxRate: Number(cachedSoybeans.fx_rate_usd_ngn),
      fxSource: "Cached USD/NGN",
      soybeansSource: cachedSoybeans.source_name,
      triggeredAlertsCount: 0,
    };
  }

  const [fxResult, soybeansResult] = await Promise.all([
    fetchLiveUsdNgnRate(),
    fetchLiveSoybeansData(),
  ]);

  const fallbackFxRate =
    Number(cachedSoybeans?.fx_rate_usd_ngn) > 100
      ? Number(cachedSoybeans?.fx_rate_usd_ngn)
      : 1550;

  const fxRate = fxResult?.rate ?? fallbackFxRate;
  const fxSource = fxResult?.sourceName ?? "Cached USD/NGN Fallback";
  const nowIso = new Date().toISOString();

  let usedFallback = !fxResult;
  const warnings: string[] = [];

  if (!fxResult) {
    warnings.push("Live USD/NGN rate unavailable; retained last cached FX rate.");
  }

  if (soybeansResult) {
    const priceNgnPerMt = Math.round(soybeansResult.latestUsdPerMt * fxRate);
    await admin.from("commodity_prices").upsert(
      {
        commodity_code: "SOYBEANS",
        commodity_name: "Soybeans",
        price_usd_per_mt: soybeansResult.latestUsdPerMt,
        price_ngn_per_mt: priceNgnPerMt,
        fx_rate_usd_ngn: fxRate,
        unit: "per metric tonne",
        source_name: `${soybeansResult.sourceName} + ${fxSource}`,
        is_simulated: false,
        fetched_at: nowIso,
      },
      { onConflict: "commodity_code" }
    );

    if (soybeansResult.history.length > 0) {
      // Remove stale simulated seed baseline history when live data arrives
      await admin
        .from("commodity_price_history")
        .delete()
        .eq("commodity_code", "SOYBEANS")
        .eq("is_simulated", true);

      const historyRows = soybeansResult.history.map((pt) => ({
        commodity_code: "SOYBEANS",
        price_date: pt.date,
        price_usd_per_mt: pt.priceUsdPerMt,
        price_ngn_per_mt: Math.round(pt.priceUsdPerMt * fxRate),
        source_name: soybeansResult.sourceName,
        is_simulated: false,
      }));

      await admin
        .from("commodity_price_history")
        .upsert(historyRows, { onConflict: "commodity_code,price_date" });
    }
  } else {
    usedFallback = true;
    warnings.push("Live Soybeans feed unavailable; retained last cached price snapshot.");
  }

  // Update NGN conversion for simulated benchmark commodities using the latest FX rate
  const simulatedCodes = ["SESAME", "LITHIUM"];
  for (const code of simulatedCodes) {
    const existing = pricesList.find((p) => p.commodity_code === code);
    if (!existing) continue;
    const usdPrice = Number(existing.price_usd_per_mt);
    await admin
      .from("commodity_prices")
      .update({
        price_ngn_per_mt: Math.round(usdPrice * fxRate),
        fx_rate_usd_ngn: fxRate,
        fetched_at: nowIso,
      })
      .eq("commodity_code", code);
  }

  // Evaluate automated adverse price alerts
  let triggeredAlertsCount = 0;
  try {
    const [{ data: updatedPrices }, { data: txs }, { data: reports }, { data: reps }, { data: openPriceAlerts }] =
      await Promise.all([
        admin.from("commodity_prices").select("*"),
        admin.from("transactions").select("*").in("status", ["active", "at_risk"]),
        admin.from("monitoring_reports").select("*"),
        admin.from("repayments").select("*"),
        admin
          .from("risk_alerts")
          .select("transaction_id")
          .eq("alert_type", "price_movement")
          .eq("status", "open"),
      ]);

    const priceByCode = new Map(
      ((updatedPrices ?? []) as CommodityPrice[]).map((p) => [p.commodity_code, p])
    );
    const openAlertTxIds = new Set(
      (openPriceAlerts ?? []).map((a) => a.transaction_id as string)
    );

    for (const tx of (txs ?? []) as Transaction[]) {
      if (openAlertTxIds.has(tx.id)) continue;
      const marketPrice = priceByCode.get(tx.commodity_code);
      if (!marketPrice) continue;

      const txReps = ((reps ?? []) as Repayment[]).filter((r) => r.transaction_id === tx.id);
      const txReports = ((reports ?? []) as MonitoringReport[]).filter(
        (r) => r.transaction_id === tx.id
      );
      const txMetrics = calculateTransactionMetrics(tx, txReps, txReports);
      const exposure = calculateMarketExposure(
        tx,
        txMetrics.verifiedActualProcurementMt,
        marketPrice
      );

      if (exposure.isAdversePriceAlertTriggered) {
        const { data: insertedAlert } = await admin
          .from("risk_alerts")
          .insert({
            transaction_id: tx.id,
            alert_type: "price_movement",
            severity: "medium",
            title: `Adverse Market Price Movement (${exposure.priceDropBelowProjectedPct.toFixed(1)}% Below Target)`,
            description: `Prevailing ${tx.commodity_name} market price (${formatNgn(exposure.prevailingPriceNgnPerMt)}/MT) is ${exposure.priceDropBelowProjectedPct.toFixed(1)}% below the projected selling price (${formatNgn(exposure.projectedSellingPriceNgnPerMt ?? 0)}/MT).`,
            metric_expected: exposure.projectedSellingPriceNgnPerMt,
            metric_actual: exposure.prevailingPriceNgnPerMt,
            deviation_pct: exposure.priceDropBelowProjectedPct,
            status: "open",
            is_automated: true,
            created_by: options?.actorId ?? null,
          })
          .select("id")
          .single();

        if (insertedAlert) {
          triggeredAlertsCount += 1;
          await admin.from("audit_logs").insert({
            entity_type: "risk_alert",
            entity_id: insertedAlert.id,
            transaction_id: tx.id,
            action: "auto_triggered",
            actor_id: options?.actorId ?? null,
            actor_role: "system",
            summary: `Automated price movement alert triggered for ${tx.reference_code}: ${exposure.priceDropBelowProjectedPct.toFixed(1)}% below projected selling price.`,
            before_state: null,
            after_state: {
              prevailing_ngn_per_mt: exposure.prevailingPriceNgnPerMt,
              projected_ngn_per_mt: exposure.projectedSellingPriceNgnPerMt,
            },
          });
        }
      }
    }
  } catch {
    // Non-fatal alert evaluation error
  }

  return {
    refreshed: Boolean(soybeansResult || fxResult),
    usedFallback,
    warning: warnings.length > 0 ? warnings.join(" ") : null,
    fxRate,
    fxSource,
    soybeansSource: soybeansResult?.sourceName ?? cachedSoybeans?.source_name ?? null,
    triggeredAlertsCount,
  };
}
