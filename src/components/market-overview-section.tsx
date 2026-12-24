"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, TrendingUp } from "lucide-react";
import { isPriceStale } from "@/lib/market-metrics";
import { formatNgn, formatUsd } from "@/lib/metrics";
import { formatTimestamp } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import type { CommodityPrice } from "@/types/database";

interface MarketOverviewSectionProps {
  prices: CommodityPrice[];
  canRefresh?: boolean;
  title?: string;
}

export function MarketOverviewSection({
  prices,
  canRefresh = false,
  title = "Commodity Market Intelligence",
}: MarketOverviewSectionProps) {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "info" | "warning";
    text: string;
  } | null>(null);

  async function handleRefresh() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/market/refresh", { method: "POST" });
      const payload = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "warning",
          text: payload.error ?? "Unable to refresh market prices right now.",
        });
        return;
      }

      if (payload.warning) {
        setFeedback({ type: "warning", text: payload.warning });
      } else {
        const alertNote =
          payload.triggeredAlertsCount > 0
            ? ` Triggered ${payload.triggeredAlertsCount} price alert(s).`
            : "";
        setFeedback({
          type: "info",
          text: `Market data refreshed (${payload.fxSource}: 1 USD = ${formatNgn(payload.fxRate)}).${alertNote}`,
        });
      }
      router.refresh();
    } catch {
      setFeedback({
        type: "warning",
        text: "Network error while contacting market data providers. Showing cached snapshot.",
      });
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#0F2942]" strokeWidth={1.75} />
          <h2 className="text-sm font-semibold text-[#1E293B]">{title}</h2>
        </div>

        {canRefresh ? (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#EDF2F7] active:scale-[0.98] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            {refreshing ? "Refreshing..." : "Refresh Market Data"}
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div
          className={
            feedback.type === "warning"
              ? "rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#A16207] bg-white px-3 py-2 text-xs text-[#475569]"
              : "rounded-md border border-[#CBD5E1] bg-[#EDF2F7] px-3 py-2 text-xs text-[#1E293B]"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {prices.length === 0 ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#64748B]">
          No commodity price benchmarks available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {prices.map((price) => {
            const stale = isPriceStale(price.fetched_at, 12);

            return (
              <div
                key={price.commodity_code}
                className="rounded-lg border border-[#E2E8F0] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B]">
                      {price.commodity_name}
                    </p>
                    <p className="text-xs text-[#64748B]">{price.unit}</p>
                  </div>
                  <StatusBadge
                    variant={price.is_simulated ? "neutral" : "verified"}
                  >
                    {price.is_simulated ? "Simulated / Reference" : "Live Market Data"}
                  </StatusBadge>
                </div>

                <div className="mt-4 space-y-0.5">
                  <p className="tabular-nums text-xl font-semibold tracking-tight text-[#1E293B]">
                    {formatNgn(Number(price.price_ngn_per_mt))}
                  </p>
                  <p className="tabular-nums text-xs text-[#475569]">
                    {formatUsd(Number(price.price_usd_per_mt))} (FX: 1 USD ={" "}
                    {formatNgn(Number(price.fx_rate_usd_ngn))})
                  </p>
                </div>

                <div className="mt-4 space-y-1 border-t border-[#E2E8F0] pt-3 text-[11px] text-[#64748B]">
                  <p className="truncate" title={price.source_name}>
                    Source: {price.source_name}
                  </p>
                  <p className="tabular-nums">
                    Updated: {formatTimestamp(price.fetched_at)}
                  </p>
                  {stale ? (
                    <p className="flex items-center gap-1.5 font-medium text-[#475569]">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#A16207]"
                        aria-hidden="true"
                      />
                      Stale cached data (older than 12 hours)
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
