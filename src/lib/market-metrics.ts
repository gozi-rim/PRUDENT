import type { CommodityPrice, Transaction } from "@/types/database";

export const BUSHELS_PER_METRIC_TONNE_SOYBEANS = 36.7437;

export interface MarketExposureMetrics {
  prevailingPriceUsdPerMt: number;
  prevailingPriceNgnPerMt: number;
  procurementPriceNgnPerMt: number | null;
  projectedSellingPriceNgnPerMt: number | null;
  estimatedUnitMarginNgn: number | null;
  estimatedMarginPct: number | null;
  varianceVsProjectedPct: number | null;
  valuationVolumeMt: number;
  estimatedInventoryValueNgn: number;
  priceDropBelowProjectedPct: number;
  isAdversePriceAlertTriggered: boolean;
}

export function convertCentsPerBushelToUsdPerMt(centsPerBushel: number): number {
  const dollarsPerBushel = centsPerBushel / 100;
  return roundToTwo(dollarsPerBushel * BUSHELS_PER_METRIC_TONNE_SOYBEANS);
}

export function isPriceStale(fetchedAtIso: string, maxAgeHours = 12): boolean {
  const fetchedMs = new Date(fetchedAtIso).getTime();
  if (Number.isNaN(fetchedMs)) return true;
  const ageHours = (Date.now() - fetchedMs) / (1000 * 60 * 60);
  return ageHours > maxAgeHours;
}

export function calculateMarketExposure(
  transaction: Pick<
    Transaction,
    | "expected_procurement_mt"
    | "procurement_price_ngn_per_mt"
    | "projected_selling_price_ngn_per_mt"
    | "price_alert_threshold_pct"
  >,
  verifiedActualMt: number,
  marketPrice: Pick<CommodityPrice, "price_usd_per_mt" | "price_ngn_per_mt">
): MarketExposureMetrics {
  const prevailingPriceUsdPerMt = Number(marketPrice.price_usd_per_mt);
  const prevailingPriceNgnPerMt = Number(marketPrice.price_ngn_per_mt);

  const procurementPriceNgnPerMt =
    transaction.procurement_price_ngn_per_mt !== null &&
    transaction.procurement_price_ngn_per_mt !== undefined
      ? Number(transaction.procurement_price_ngn_per_mt)
      : null;

  const projectedSellingPriceNgnPerMt =
    transaction.projected_selling_price_ngn_per_mt !== null &&
    transaction.projected_selling_price_ngn_per_mt !== undefined
      ? Number(transaction.projected_selling_price_ngn_per_mt)
      : null;

  const thresholdPct = Number(transaction.price_alert_threshold_pct ?? 10);

  const estimatedUnitMarginNgn =
    procurementPriceNgnPerMt !== null
      ? roundToTwo(prevailingPriceNgnPerMt - procurementPriceNgnPerMt)
      : null;

  const estimatedMarginPct =
    procurementPriceNgnPerMt !== null && procurementPriceNgnPerMt > 0 && estimatedUnitMarginNgn !== null
      ? roundToTwo((estimatedUnitMarginNgn / procurementPriceNgnPerMt) * 100)
      : null;

  const varianceVsProjectedPct =
    projectedSellingPriceNgnPerMt !== null && projectedSellingPriceNgnPerMt > 0
      ? roundToTwo(
          ((prevailingPriceNgnPerMt - projectedSellingPriceNgnPerMt) /
            projectedSellingPriceNgnPerMt) *
            100
        )
      : null;

  const valuationVolumeMt =
    verifiedActualMt > 0
      ? verifiedActualMt
      : Number(transaction.expected_procurement_mt);

  const estimatedInventoryValueNgn = roundToTwo(
    valuationVolumeMt * prevailingPriceNgnPerMt
  );

  const priceDropBelowProjectedPct =
    varianceVsProjectedPct !== null ? Math.max(0, -varianceVsProjectedPct) : 0;

  const isAdversePriceAlertTriggered =
    projectedSellingPriceNgnPerMt !== null &&
    projectedSellingPriceNgnPerMt > 0 &&
    priceDropBelowProjectedPct > thresholdPct;

  return {
    prevailingPriceUsdPerMt,
    prevailingPriceNgnPerMt,
    procurementPriceNgnPerMt,
    projectedSellingPriceNgnPerMt,
    estimatedUnitMarginNgn,
    estimatedMarginPct,
    varianceVsProjectedPct,
    valuationVolumeMt,
    estimatedInventoryValueNgn,
    priceDropBelowProjectedPct: roundToTwo(priceDropBelowProjectedPct),
    isAdversePriceAlertTriggered,
  };
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
