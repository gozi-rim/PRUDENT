import { z } from "zod";

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2, "Organization name is required").max(120),
  type: z.enum(["investee", "investor"]),
  sector: z.string().trim().max(120).optional().or(z.literal("")),
  registration_ref: z.string().trim().max(60).optional().or(z.literal("")),
});

export const milestoneInputSchema = z.object({
  title: z.string().trim().min(2, "Milestone title is required").max(160),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  target_date: z.string().min(8, "Target date is required"),
});

export const createTransactionSchema = z.object({
  reference_code: z.string().trim().max(40).optional().or(z.literal("")),
  investee_org_id: z.string().uuid("Select an investee organization"),
  investor_org_id: z.string().uuid("Select an investor organization"),
  commodity_code: z
    .string()
    .trim()
    .min(2, "Commodity code is required")
    .max(24)
    .transform((v) => v.toUpperCase()),
  commodity_name: z.string().trim().min(2, "Commodity name is required").max(80),
  commercial_activity: z
    .string()
    .trim()
    .min(5, "Describe the commercial activity")
    .max(400),
  capital_deployed_ngn: z.coerce
    .number()
    .positive("Capital deployed must be greater than 0"),
  expected_procurement_mt: z.coerce
    .number()
    .positive("Expected procurement must be greater than 0"),
  deviation_threshold_pct: z.coerce
    .number()
    .min(0, "Threshold cannot be negative")
    .max(100, "Threshold cannot exceed 100%")
    .default(10),
  procurement_price_ngn_per_mt: z.coerce.number().positive().optional(),
  projected_selling_price_ngn_per_mt: z.coerce.number().positive().optional(),
  price_alert_threshold_pct: z.coerce.number().min(0).max(100).optional(),
  start_date: z.string().min(8, "Start date is required"),
  maturity_date: z.string().min(8, "Maturity date is required"),
  milestones: z.array(milestoneInputSchema).optional().default([]),
});

export const createMilestoneSchema = milestoneInputSchema;

export const updateMilestoneSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed", "delayed"]),
});

export const createReportSchema = z.object({
  report_number: z.string().trim().max(40).optional().or(z.literal("")),
  observed_procurement_mt: z.coerce
    .number()
    .min(0, "Observed procurement cannot be negative"),
  summary: z.string().trim().min(5, "Summary is required").max(300),
  field_observations: z
    .string()
    .trim()
    .min(10, "Detailed field observations are required")
    .max(2000),
  inspection_date: z.string().min(8, "Inspection date is required"),
});

export const amendReportSchema = z.object({
  observed_procurement_mt: z.coerce
    .number()
    .min(0, "Observed procurement cannot be negative"),
  summary: z.string().trim().min(5, "Summary is required").max(300),
  field_observations: z
    .string()
    .trim()
    .min(10, "Detailed field observations are required")
    .max(2000),
  inspection_date: z.string().min(8, "Inspection date is required"),
  amendment_reason: z
    .string()
    .trim()
    .min(5, "Provide a reason for this amendment")
    .max(500),
});

export const createRepaymentSchema = z.object({
  amount_ngn: z.coerce.number().positive("Repayment amount must be greater than 0"),
  repayment_date: z.string().min(8, "Repayment date is required"),
  payment_reference: z
    .string()
    .trim()
    .min(3, "Payment reference is required")
    .max(80),
  notes: z.string().trim().max(400).optional().or(z.literal("")),
});

export const createAlertSchema = z.object({
  alert_type: z
    .enum(["procurement_shortfall", "price_movement", "milestone_delay", "manual"])
    .default("manual"),
  severity: z.enum(["low", "medium", "high", "critical"]),
  title: z.string().trim().min(4, "Alert title is required").max(160),
  description: z.string().trim().min(8, "Alert description is required").max(1000),
});

export const updateAlertSchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved"]),
});

export const createRecommendationSchema = z.object({
  risk_alert_id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(4, "Title is required").max(160),
  action_plan: z.string().trim().min(10, "Action plan is required").max(1500),
  priority: z.enum(["standard", "urgent"]).default("standard"),
});

export const updateRecommendationSchema = z.object({
  status: z.enum(["open", "in_progress", "completed"]),
});
