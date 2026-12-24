import Link from "next/link";
import { AlertTriangle, Lock, ShieldCheck } from "lucide-react";
import { requireUserContext } from "@/lib/auth";
import { fetchPortfolioSnapshot } from "@/lib/data";
import { formatNgn } from "@/lib/metrics";
import { MetricCard } from "@/components/metric-card";
import { PortalShell } from "@/components/portal-shell";
import { AlertSeverityBadge } from "@/components/status-badge";
import { TransactionsTable } from "@/components/transactions-table";

export default async function InvesteeDashboardPage() {
  const context = await requireUserContext(["investee"]);
  const snapshot = await fetchPortfolioSnapshot();

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            {context.organization.name}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Read-only record of your business transactions, verified monitoring reports, and financial obligations maintained by Prudent Monitoring.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total Funding Received"
            value={formatNgn(snapshot.portfolio.totalCapitalDeployedNgn)}
            sublabel={`${snapshot.rows.length} active record(s)`}
          />
          <MetricCard
            label="Principal Repaid"
            value={formatNgn(snapshot.portfolio.totalPrincipalRepaidNgn)}
            tone="verified"
            sublabel="Verified repayments"
          />
          <MetricCard
            label="Outstanding Obligation"
            value={formatNgn(snapshot.portfolio.totalOutstandingExposureNgn)}
            sublabel="Remaining principal"
          />
          <MetricCard
            label="Open Risk Alerts"
            value={String(snapshot.openAlerts.length)}
            tone={snapshot.openAlerts.length > 0 ? "risk" : "default"}
            sublabel="Issued by Prudent"
          />
        </div>

        {/* Authorized Investor Access Card (Contractual requirement) */}
        <section className="rounded-lg border border-[#CBD5E1] bg-[#F0F4F8] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0F2942] text-white">
                <Lock className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#0F2942]">
                  Authorized Investor Access
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                  While these records belong to your business, authorized investors listed below have contractually mandated read-only access while obligations remain active. Access cannot be unilaterally revoked from this portal.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {snapshot.authorizedInvestors.length === 0 ? (
                <span className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1 text-xs text-[#64748B]">
                  No investors linked
                </span>
              ) : (
                snapshot.authorizedInvestors.map((inv) => (
                  <div
                    key={inv.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F2942]"
                  >
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-[#15803D]"
                      strokeWidth={1.75}
                    />
                    {inv.name}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            Your Transaction Records
          </h2>
          <TransactionsTable
            rows={snapshot.rows}
            emptyMessage="No transaction records are linked to your business yet."
          />
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <AlertTriangle
                className="h-4 w-4 text-[#B91C1C]"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Identified Risks
              </h2>
            </div>

            {snapshot.openAlerts.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No open risk alerts on your records.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshot.openAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-md border border-[#FECACA] bg-[#FEF2F2]/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0F172A]">
                        {alert.title}
                      </p>
                      <AlertSeverityBadge severity={alert.severity} />
                    </div>
                    <p className="mt-2 text-xs text-[#475569]">
                      {alert.description}
                    </p>
                    <div className="mt-3 flex justify-end">
                      <Link
                        href={`/transactions/${alert.transaction_id}`}
                        className="text-xs font-medium text-[#0F2942] underline underline-offset-2"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <h2 className="mb-4 border-b border-[#E2E8F0] pb-3 text-sm font-semibold text-[#0F172A]">
              Mitigation Recommendations from Prudent
            </h2>
            {snapshot.recommendations.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No recommendations posted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshot.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <p className="text-xs font-semibold text-[#0F172A]">
                      {rec.title}
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">
                      {rec.action_plan}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </PortalShell>
  );
}
