import { describe, expect, it } from "vitest";
import {
  calculateMarketExposure,
  convertCentsPerBushelToUsdPerMt,
  isPriceStale,
} from "@/lib/market-metrics";

describe("commodity market metrics", () => {
  it("converts CBOT soybean futures cents/bushel to USD per metric tonne", () => {
    expect(convertCentsPerBushelToUsdPerMt(1000)).toBe(367.44);
    expect(convertCentsPerBushelToUsdPerMt(1050)).toBe(385.81);
  });

  it("calculates positive estimated margin and inventory value", () => {
    const exposure = calculateMarketExposure(
      {
        expected_procurement_mt: 120,
        procurement_price_ngn_per_mt: 415_000,
        projected_selling_price_ngn_per_mt: 540_000,
        price_alert_threshold_pct: 10,
      },
      115,
      {
        price_usd_per_mt: 365,
        price_ngn_per_mt: 565_750,
      }
    );

    expect(exposure.estimatedUnitMarginNgn).toBe(150_750);
    expect(exposure.estimatedMarginPct).toBeCloseTo(36.33, 2);
    expect(exposure.valuationVolumeMt).toBe(115);
    expect(exposure.estimatedInventoryValueNgn).toBe(115 * 565_750);
    expect(exposure.isAdversePriceAlertTriggered).toBe(false);
  });

  it("triggers adverse price alert when prevailing price falls more than threshold below projected selling price", () => {
    const exposure = calculateMarketExposure(
      {
        expected_procurement_mt: 100,
        procurement_price_ngn_per_mt: 1_000_000,
        projected_selling_price_ngn_per_mt: 1_320_000,
        price_alert_threshold_pct: 10,
      },
      80,
      {
        price_usd_per_mt: 700,
        price_ngn_per_mt: 1_085_000,
      }
    );

    expect(exposure.priceDropBelowProjectedPct).toBeGreaterThan(10);
    expect(exposure.isAdversePriceAlertTriggered).toBe(true);
  });

  it("detects stale timestamps older than the max age window", () => {
    const freshIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const staleIso = new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString();

    expect(isPriceStale(freshIso, 12)).toBe(false);
    expect(isPriceStale(staleIso, 12)).toBe(true);
    expect(isPriceStale("invalid-date", 12)).toBe(true);
  });
});
