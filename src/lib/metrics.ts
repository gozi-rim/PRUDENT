import type {
  MonitoringReport,
  PortfolioMetrics,
  Repayment,
  Transaction,
  TransactionMetrics,
} from "@/types/database";

/**
 * Computes financial and operational metrics dynamically for a single transaction.
 * Draft monitoring reports are strictly excluded from verified procurement and alert math.
 */
export function calculateTransactionMetrics(
  transaction: Pick<
    Transaction,
    | "capital_deployed_ngn"
    | "expected_procurement_mt"
    | "deviation_threshold_pct"
  >,
  repayments: Pick<Repayment, "amount_ngn">[],
  reports: Pick<
    MonitoringReport,
    "status" | "observed_procurement_mt" | "published_at" | "created_at"
  >[]
): TransactionMetrics {
  const capitalDeployedNgn = Number(transaction.capital_deployed_ngn);
  const expectedProcurementMt = Number(transaction.expected_procurement_mt);
  const deviationThresholdPct = Number(transaction.deviation_threshold_pct);

  const principalRepaidNgn = repayments.reduce(
    (sum, item) => sum + Number(item.amount_ngn),
    0
  );
  const outstandingPrincipalNgn = Math.max(
    0,
    capitalDeployedNgn - principalRepaidNgn
  );
  const repaymentProgressPct =
    capitalDeployedNgn > 0
      ? Math.min(100, (principalRepaidNgn / capitalDeployedNgn) * 100)
      : 0;

  const publishedReports = reports
    .filter(
      (report) => report.status === "published" || report.status === "amended"
    )
    .sort((a, b) => {
      const timeA = new Date(a.published_at ?? a.created_at).getTime();
      const timeB = new Date(b.published_at ?? b.created_at).getTime();
      return timeB - timeA;
    });

  const draftReportCount = reports.filter(
    (report) => report.status === "draft"
  ).length;

  const latestPublishedReport =
    (publishedReports[0] as MonitoringReport | undefined) ?? null;

  const verifiedActualProcurementMt = latestPublishedReport
    ? Number(latestPublishedReport.observed_procurement_mt)
    : 0;

  const procurementProgressPct =
    expectedProcurementMt > 0
      ? Math.min(100, (verifiedActualProcurementMt / expectedProcurementMt) * 100)
      : 0;

  const shortfallPct =
    expectedProcurementMt > 0 && publishedReports.length > 0
      ? Math.max(
          0,
          ((expectedProcurementMt - verifiedActualProcurementMt) /
            expectedProcurementMt) *
            100
        )
      : 0;

  const exceedsDeviationThreshold =
    publishedReports.length > 0 && shortfallPct > deviationThresholdPct;

  return {
    capitalDeployedNgn,
    principalRepaidNgn,
    outstandingPrincipalNgn,
    repaymentProgressPct: roundToTwo(repaymentProgressPct),
    expectedProcurementMt,
    verifiedActualProcurementMt,
    procurementProgressPct: roundToTwo(procurementProgressPct),
    shortfallPct: roundToTwo(shortfallPct),
    exceedsDeviationThreshold,
    publishedReportCount: publishedReports.length,
    draftReportCount,
    latestPublishedReport,
  };
}

/**
 * Aggregates portfolio-level rollups across a list of transactions and their computed metrics.
 */
export function calculatePortfolioMetrics(
  items: {
    status: Transaction["status"];
    metrics: TransactionMetrics;
  }[]
): PortfolioMetrics {
  return items.reduce<PortfolioMetrics>(
    (acc, item) => {
      acc.totalCapitalDeployedNgn += item.metrics.capitalDeployedNgn;
      acc.totalPrincipalRepaidNgn += item.metrics.principalRepaidNgn;
      acc.totalOutstandingExposureNgn += item.metrics.outstandingPrincipalNgn;

      if (item.status !== "completed") {
        acc.activeTransactionCount += 1;
      }

      if (
        item.status === "at_risk" ||
        item.metrics.exceedsDeviationThreshold
      ) {
        acc.atRiskTransactionCount += 1;
      }

      return acc;
    },
    {
      totalCapitalDeployedNgn: 0,
      totalPrincipalRepaidNgn: 0,
      totalOutstandingExposureNgn: 0,
      activeTransactionCount: 0,
      atRiskTransactionCount: 0,
    }
  );
}

export function formatNgn(amount: number): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
