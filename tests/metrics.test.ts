import { describe, expect, it } from "vitest";
import {
  calculatePortfolioMetrics,
  calculateTransactionMetrics,
} from "@/lib/metrics";

describe("dynamic transaction and portfolio metrics", () => {
  const alphaTransaction = {
    capital_deployed_ngn: 100_000_000,
    expected_procurement_mt: 100,
    deviation_threshold_pct: 10,
  };

  const horizonTransaction = {
    capital_deployed_ngn: 50_000_000,
    expected_procurement_mt: 120,
    deviation_threshold_pct: 10,
  };

  const meridianTransaction = {
    capital_deployed_ngn: 60_000_000,
    expected_procurement_mt: 15,
    deviation_threshold_pct: 10,
  };

  it("computes Alpha Commodities outstanding principal, 20% shortfall, and alert trigger", () => {
    const metrics = calculateTransactionMetrics(
      alphaTransaction,
      [{ amount_ngn: 20_000_000 }],
      [
        {
          status: "published",
          observed_procurement_mt: 80,
          published_at: "2026-12-10T10:00:00Z",
          created_at: "2026-12-09T10:00:00Z",
        },
      ]
    );

    expect(metrics.principalRepaidNgn).toBe(20_000_000);
    expect(metrics.outstandingPrincipalNgn).toBe(80_000_000);
    expect(metrics.repaymentProgressPct).toBe(20);
    expect(metrics.verifiedActualProcurementMt).toBe(80);
    expect(metrics.shortfallPct).toBe(20);
    expect(metrics.exceedsDeviationThreshold).toBe(true);
  });

  it("ignores draft monitoring reports when calculating verified procurement and shortfall", () => {
    const metrics = calculateTransactionMetrics(
      alphaTransaction,
      [{ amount_ngn: 20_000_000 }],
      [
        {
          status: "published",
          observed_procurement_mt: 80,
          published_at: "2026-12-10T10:00:00Z",
          created_at: "2026-12-09T10:00:00Z",
        },
        {
          status: "draft",
          observed_procurement_mt: 98,
          published_at: null,
          created_at: "2026-12-20T12:00:00Z",
        },
      ]
    );

    expect(metrics.verifiedActualProcurementMt).toBe(80);
    expect(metrics.shortfallPct).toBe(20);
    expect(metrics.exceedsDeviationThreshold).toBe(true);
    expect(metrics.publishedReportCount).toBe(1);
    expect(metrics.draftReportCount).toBe(1);
  });

  it("dynamically reduces outstanding principal when a new repayment is added", () => {
    const metrics = calculateTransactionMetrics(
      alphaTransaction,
      [{ amount_ngn: 20_000_000 }, { amount_ngn: 10_000_000 }],
      []
    );

    expect(metrics.principalRepaidNgn).toBe(30_000_000);
    expect(metrics.outstandingPrincipalNgn).toBe(70_000_000);
    expect(metrics.repaymentProgressPct).toBe(30);
  });

  it("rolls up Investor A exposure to NGN 130,000,000 and Investor B exposure to NGN 50,000,000", () => {
    const alphaMetrics = calculateTransactionMetrics(
      alphaTransaction,
      [{ amount_ngn: 20_000_000 }],
      [
        {
          status: "published",
          observed_procurement_mt: 80,
          published_at: "2026-12-10T10:00:00Z",
          created_at: "2026-12-09T10:00:00Z",
        },
      ]
    );

    const horizonMetrics = calculateTransactionMetrics(
      horizonTransaction,
      [],
      [
        {
          status: "published",
          observed_procurement_mt: 115,
          published_at: "2026-12-12T10:00:00Z",
          created_at: "2026-12-11T10:00:00Z",
        },
      ]
    );

    const meridianMetrics = calculateTransactionMetrics(
      meridianTransaction,
      [{ amount_ngn: 10_000_000 }],
      [
        {
          status: "published",
          observed_procurement_mt: 14.5,
          published_at: "2026-12-14T10:00:00Z",
          created_at: "2026-12-13T10:00:00Z",
        },
      ]
    );

    const investorAPortfolio = calculatePortfolioMetrics([
      { status: "at_risk", metrics: alphaMetrics },
      { status: "active", metrics: horizonMetrics },
    ]);

    const investorBPortfolio = calculatePortfolioMetrics([
      { status: "active", metrics: meridianMetrics },
    ]);

    expect(investorAPortfolio.totalCapitalDeployedNgn).toBe(150_000_000);
    expect(investorAPortfolio.totalPrincipalRepaidNgn).toBe(20_000_000);
    expect(investorAPortfolio.totalOutstandingExposureNgn).toBe(130_000_000);
    expect(investorAPortfolio.activeTransactionCount).toBe(2);
    expect(investorAPortfolio.atRiskTransactionCount).toBe(1);

    expect(investorBPortfolio.totalCapitalDeployedNgn).toBe(60_000_000);
    expect(investorBPortfolio.totalPrincipalRepaidNgn).toBe(10_000_000);
    expect(investorBPortfolio.totalOutstandingExposureNgn).toBe(50_000_000);
    expect(investorBPortfolio.activeTransactionCount).toBe(1);
    expect(investorBPortfolio.atRiskTransactionCount).toBe(0);
  });
});
