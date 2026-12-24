"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNgn, formatUsd } from "@/lib/metrics";
import { cn, formatShortDate } from "@/lib/utils";
import type { CommodityPriceHistory } from "@/types/database";

interface MarketPriceChartProps {
  commodityName: string;
  history: CommodityPriceHistory[];
  isSimulated: boolean;
}

export function MarketPriceChart({
  commodityName,
  history,
  isSimulated,
}: MarketPriceChartProps) {
  const [currency, setCurrency] = useState<"NGN" | "USD">("NGN");

  if (history.length < 2) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#64748B]">
        Not enough historical price data points to render a trend chart for{" "}
        {commodityName}.
      </div>
    );
  }

  const dataKey = currency === "NGN" ? "price_ngn_per_mt" : "price_usd_per_mt";

  const chartData = history.map((point) => ({
    date: point.price_date,
    label: formatShortDate(point.price_date),
    price_ngn_per_mt: Number(point.price_ngn_per_mt),
    price_usd_per_mt: Number(point.price_usd_per_mt),
  }));

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-[#1E293B]">
            {commodityName} Historical Price Trend
          </h3>
          <p className="text-xs text-[#64748B]">
            {isSimulated
              ? "Simulated reference series (per metric tonne)"
              : "Historical market observations (per metric tonne)"}
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F7F9FB] p-0.5">
          <button
            type="button"
            onClick={() => setCurrency("NGN")}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors",
              currency === "NGN"
                ? "bg-[#0F2942] text-white"
                : "text-[#475569] hover:text-[#1E293B]"
            )}
          >
            NGN / MT
          </button>
          <button
            type="button"
            onClick={() => setCurrency("USD")}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors",
              currency === "USD"
                ? "bg-[#0F2942] text-white"
                : "text-[#475569] hover:text-[#1E293B]"
            )}
          >
            USD / MT
          </button>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
          >
            <defs>
              <linearGradient id="navyPriceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0F2942" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#0F2942" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#E2E8F0"
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748B" }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
              minTickGap={28}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748B" }}
              axisLine={false}
              tickLine={false}
              width={72}
              tickFormatter={(val: number) =>
                currency === "NGN"
                  ? `₦${Math.round(val / 1000)}k`
                  : `$${Math.round(val)}`
              }
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const item = payload[0].payload as {
                  label: string;
                  price_ngn_per_mt: number;
                  price_usd_per_mt: number;
                };
                return (
                  <div className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs shadow-sm">
                    <p className="font-medium text-[#1E293B]">{item.label}</p>
                    <p className="mt-1 tabular-nums text-[#0F2942]">
                      {currency === "NGN"
                        ? `${formatNgn(item.price_ngn_per_mt)} / MT`
                        : `${formatUsd(item.price_usd_per_mt)} / MT`}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke="#0F2942"
              strokeWidth={2}
              fill="url(#navyPriceFill)"
              activeDot={{ r: 4, fill: "#0F2942", stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
