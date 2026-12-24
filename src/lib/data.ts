import { createClient } from "@/lib/supabase/server";
import {
  calculatePortfolioMetrics,
  calculateTransactionMetrics,
} from "@/lib/metrics";
import type {
  AuditLog,
  EvidenceFile,
  Milestone,
  MonitoringReport,
  Organization,
  PortfolioMetrics,
  Recommendation,
  Repayment,
  RiskAlert,
  Transaction,
  TransactionMetrics,
} from "@/types/database";

export interface TransactionRowData {
  transaction: Transaction;
  investeeOrgName: string;
  investorOrgName: string;
  metrics: TransactionMetrics;
  openAlertCount: number;
}

export interface PortfolioSnapshot {
  rows: TransactionRowData[];
  portfolio: PortfolioMetrics;
  openAlerts: (RiskAlert & { reference_code: string; investee_name: string })[];
  recommendations: (Recommendation & {
    reference_code: string;
    investee_name: string;
  })[];
  draftReports: (MonitoringReport & {
    reference_code: string;
    investee_name: string;
  })[];
  authorizedInvestors: Organization[];
}

export interface TransactionDetailData {
  transaction: Transaction;
  investeeOrg: Organization | null;
  investorOrg: Organization | null;
  milestones: Milestone[];
  reports: MonitoringReport[];
  evidenceFiles: EvidenceFile[];
  repayments: Repayment[];
  alerts: RiskAlert[];
  recommendations: Recommendation[];
  auditLogs: AuditLog[];
  metrics: TransactionMetrics;
}

/**
 * Loads all transactions visible to the currently authenticated user under Supabase RLS.
 */
export async function fetchPortfolioSnapshot(): Promise<PortfolioSnapshot> {
  const supabase = await createClient();

  const [txRes, orgRes, repRes, reportRes, alertRes, recRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("organizations").select("*").order("name"),
    supabase.from("repayments").select("*"),
    supabase
      .from("monitoring_reports")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("risk_alerts")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("recommendations")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const transactions = (txRes.data ?? []) as Transaction[];
  const organizations = (orgRes.data ?? []) as Organization[];
  const repayments = (repRes.data ?? []) as Repayment[];
  const reports = (reportRes.data ?? []) as MonitoringReport[];
  const alerts = (alertRes.data ?? []) as RiskAlert[];
  const recommendations = (recRes.data ?? []) as Recommendation[];

  const orgById = new Map(organizations.map((o) => [o.id, o]));
  const txById = new Map(transactions.map((t) => [t.id, t]));

  const rows: TransactionRowData[] = transactions.map((transaction) => {
    const txRepayments = repayments.filter(
      (r) => r.transaction_id === transaction.id
    );
    const txReports = reports.filter((r) => r.transaction_id === transaction.id);
    const txOpenAlerts = alerts.filter(
      (a) => a.transaction_id === transaction.id && a.status === "open"
    );

    return {
      transaction,
      investeeOrgName:
        orgById.get(transaction.investee_org_id)?.name ?? "Unknown Investee",
      investorOrgName:
        orgById.get(transaction.investor_org_id)?.name ?? "Unknown Investor",
      metrics: calculateTransactionMetrics(transaction, txRepayments, txReports),
      openAlertCount: txOpenAlerts.length,
    };
  });

  const portfolio = calculatePortfolioMetrics(
    rows.map((r) => ({ status: r.transaction.status, metrics: r.metrics }))
  );

  const openAlerts = alerts
    .filter((a) => a.status === "open")
    .map((a) => {
      const tx = txById.get(a.transaction_id);
      return {
        ...a,
        reference_code: tx?.reference_code ?? "N/A",
        investee_name: tx
          ? (orgById.get(tx.investee_org_id)?.name ?? "N/A")
          : "N/A",
      };
    });

  const enrichedRecommendations = recommendations.map((rec) => {
    const tx = txById.get(rec.transaction_id);
    return {
      ...rec,
      reference_code: tx?.reference_code ?? "N/A",
      investee_name: tx
        ? (orgById.get(tx.investee_org_id)?.name ?? "N/A")
        : "N/A",
    };
  });

  const draftReports = reports
    .filter((r) => r.status === "draft")
    .map((r) => {
      const tx = txById.get(r.transaction_id);
      return {
        ...r,
        reference_code: tx?.reference_code ?? "N/A",
        investee_name: tx
          ? (orgById.get(tx.investee_org_id)?.name ?? "N/A")
          : "N/A",
      };
    });

  const linkedInvestorIds = new Set(transactions.map((t) => t.investor_org_id));
  const authorizedInvestors = organizations.filter(
    (o) => o.type === "investor" && linkedInvestorIds.has(o.id)
  );

  return {
    rows,
    portfolio,
    openAlerts,
    recommendations: enrichedRecommendations,
    draftReports,
    authorizedInvestors,
  };
}

/**
 * Loads a single transaction detail record under Supabase RLS.
 * Returns null if the transaction does not exist or is blocked by RLS.
 */
export async function fetchTransactionDetail(
  transactionId: string
): Promise<TransactionDetailData | null> {
  const supabase = await createClient();

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", transactionId)
    .single();

  if (txError || !tx) {
    return null;
  }

  const transaction = tx as Transaction;

  const [
    orgsRes,
    milestonesRes,
    reportsRes,
    evidenceRes,
    repaymentsRes,
    alertsRes,
    recommendationsRes,
    auditRes,
  ] = await Promise.all([
    supabase
      .from("organizations")
      .select("*")
      .in("id", [transaction.investee_org_id, transaction.investor_org_id]),
    supabase
      .from("milestones")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("monitoring_reports")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("evidence_files")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("repayments")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("repayment_date", { ascending: false }),
    supabase
      .from("risk_alerts")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("recommendations")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("transaction_id", transaction.id)
      .order("created_at", { ascending: false }),
  ]);

  const orgs = (orgsRes.data ?? []) as Organization[];
  const milestones = (milestonesRes.data ?? []) as Milestone[];
  const reports = (reportsRes.data ?? []) as MonitoringReport[];
  const evidenceFiles = (evidenceRes.data ?? []) as EvidenceFile[];
  const repayments = (repaymentsRes.data ?? []) as Repayment[];
  const alerts = (alertsRes.data ?? []) as RiskAlert[];
  const recommendations = (recommendationsRes.data ?? []) as Recommendation[];
  const auditLogs = (auditRes.data ?? []) as AuditLog[];

  const metrics = calculateTransactionMetrics(transaction, repayments, reports);

  return {
    transaction,
    investeeOrg: orgs.find((o) => o.id === transaction.investee_org_id) ?? null,
    investorOrg: orgs.find((o) => o.id === transaction.investor_org_id) ?? null,
    milestones,
    reports,
    evidenceFiles,
    repayments,
    alerts,
    recommendations,
    auditLogs,
    metrics,
  };
}
