export type OrganizationType = "prudent" | "investor" | "investee";

export type UserRole = "prudent_admin" | "investor" | "investee";

export type TransactionStatus = "active" | "at_risk" | "completed";

export type MilestoneStatus = "pending" | "in_progress" | "completed" | "delayed";

export type MonitoringReportStatus = "draft" | "published" | "amended";

export type RiskAlertType =
  | "procurement_shortfall"
  | "price_movement"
  | "milestone_delay"
  | "manual";

export type RiskAlertSeverity = "low" | "medium" | "high" | "critical";

export type RiskAlertStatus = "open" | "acknowledged" | "resolved";

export type RecommendationPriority = "standard" | "urgent";

export type RecommendationStatus = "open" | "in_progress" | "completed";

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  sector: string | null;
  registration_ref: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  organization_id: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  reference_code: string;
  investee_org_id: string;
  investor_org_id: string;
  commodity_code: string;
  commodity_name: string;
  commercial_activity: string;
  capital_deployed_ngn: number;
  expected_procurement_mt: number;
  deviation_threshold_pct: number;
  procurement_price_ngn_per_mt: number | null;
  projected_selling_price_ngn_per_mt: number | null;
  price_alert_threshold_pct: number | null;
  start_date: string;
  maturity_date: string;
  status: TransactionStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  transaction_id: string;
  title: string;
  description: string | null;
  target_date: string;
  status: MilestoneStatus;
  sort_order: number;
  created_at: string;
}

export interface MonitoringReport {
  id: string;
  transaction_id: string;
  report_number: string;
  status: MonitoringReportStatus;
  observed_procurement_mt: number;
  summary: string;
  field_observations: string;
  inspection_date: string;
  created_by: string | null;
  verified_by: string | null;
  verified_at: string | null;
  published_at: string | null;
  parent_report_id: string | null;
  amendment_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface EvidenceFile {
  id: string;
  monitoring_report_id: string;
  transaction_id: string;
  file_name: string;
  file_type: string;
  file_size_bytes: number;
  storage_path: string;
  uploaded_by: string | null;
  created_at: string;
}

export interface Repayment {
  id: string;
  transaction_id: string;
  amount_ngn: number;
  repayment_date: string;
  payment_reference: string;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
}

export interface RiskAlert {
  id: string;
  transaction_id: string;
  source_report_id: string | null;
  alert_type: RiskAlertType;
  severity: RiskAlertSeverity;
  title: string;
  description: string;
  metric_expected: number | null;
  metric_actual: number | null;
  deviation_pct: number | null;
  status: RiskAlertStatus;
  is_automated: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Recommendation {
  id: string;
  transaction_id: string;
  risk_alert_id: string | null;
  title: string;
  action_plan: string;
  priority: RecommendationPriority;
  status: RecommendationStatus;
  created_by: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string;
  transaction_id: string | null;
  action: string;
  actor_id: string | null;
  actor_role: string;
  summary: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  created_at: string;
}

export interface CommodityPrice {
  commodity_code: string;
  commodity_name: string;
  price_usd_per_mt: number;
  price_ngn_per_mt: number;
  fx_rate_usd_ngn: number;
  unit: string;
  source_name: string;
  is_simulated: boolean;
  fetched_at: string;
}

export interface CommodityPriceHistory {
  id: string;
  commodity_code: string;
  price_date: string;
  price_usd_per_mt: number;
  price_ngn_per_mt: number;
  source_name: string;
  is_simulated: boolean;
}

export interface TransactionMetrics {
  capitalDeployedNgn: number;
  principalRepaidNgn: number;
  outstandingPrincipalNgn: number;
  repaymentProgressPct: number;
  expectedProcurementMt: number;
  verifiedActualProcurementMt: number;
  procurementProgressPct: number;
  shortfallPct: number;
  exceedsDeviationThreshold: boolean;
  publishedReportCount: number;
  draftReportCount: number;
  latestPublishedReport: MonitoringReport | null;
}

export interface PortfolioMetrics {
  totalCapitalDeployedNgn: number;
  totalPrincipalRepaidNgn: number;
  totalOutstandingExposureNgn: number;
  activeTransactionCount: number;
  atRiskTransactionCount: number;
}
