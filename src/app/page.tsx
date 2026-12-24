import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileText,
  Lock,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { getCurrentUserContext, getPortalPathForRole } from "@/lib/auth";

export default async function LandingPage() {
  const context = await getCurrentUserContext();
  const portalHref = context
    ? getPortalPathForRole(context.profile.role)
    : "/login";

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-[#1E293B]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0F2942] text-white">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-[#1E293B]">
                Prudent Monitoring
              </p>
              <p className="hidden text-[11px] text-[#64748B] sm:block">
                Ark Capital Portfolio Oversight
              </p>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-7 text-xs font-medium text-[#475569] md:flex"
            aria-label="Landing sections"
          >
            <a href="#governance" className="transition-colors hover:text-[#0F2942]">
              Governance
            </a>
            <a href="#workflow" className="transition-colors hover:text-[#0F2942]">
              Workflow
            </a>
            <a href="#portals" className="transition-colors hover:text-[#0F2942]">
              Portals
            </a>
            <a href="#market" className="transition-colors hover:text-[#0F2942]">
              Market Data
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {context ? (
              <Link
                href={portalHref}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1B3B5A] active:scale-[0.98]"
              >
                Open Portal
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#1E293B] transition-colors hover:bg-[#EDF2F7]"
                >
                  Sign In
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="hidden rounded-md bg-[#0F2942] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1B3B5A] active:scale-[0.98] sm:inline-flex"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
              Independent Transaction Oversight
            </p>
            <h1 className="mt-4 text-3xl font-semibold leading-[1.15] tracking-tight text-[#1E293B] sm:text-4xl lg:text-[42px]">
              Independent field verification for commercial capital.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#475569] sm:text-base">
              Prudent Monitoring records, verifies, and publishes transaction
              performance, inspection evidence, repayments, and commodity market
              benchmarks across agriculture, trading, and solid minerals.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={portalHref}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F2942] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B3B5A] active:scale-[0.98]"
              >
                {context ? "Open Your Portal" : "Sign In to Portal"}
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              {!context ? (
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-medium text-[#1E293B] transition-colors hover:bg-[#EDF2F7]"
                >
                  Create Account
                </Link>
              ) : null}
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-6">
              <div>
                <p className="text-sm font-semibold tabular-nums text-[#1E293B]">
                  3 Portals
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Prudent, Investor, Investee
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">
                  DB-Level RLS
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Draft &amp; tenant isolation
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">
                  Live Market Data
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Soybeans &amp; USD/NGN FX
                </p>
              </div>
            </div>
          </div>

          {/* Authentic Oversight Snapshot Artifact */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#CBD5E1] bg-white shadow-xs">
              <div className="flex items-center justify-between bg-[#0F2942] px-5 py-3.5 text-white">
                <div>
                  <p className="text-xs font-semibold tracking-tight">
                    Portfolio Oversight Snapshot
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Verified records only. Drafts excluded from figures.
                  </p>
                </div>
                <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                  Sample Ledger
                </span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0] bg-[#F7F9FB]">
                <div className="px-5 py-4">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                    Total Capital Deployed
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-[#1E293B]">
                    ₦210,000,000
                  </p>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[#64748B]">
                    Outstanding Exposure
                  </p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-[#1E293B]">
                    ₦180,000,000
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {[
                  {
                    ref: "TXN-2026-001",
                    name: "Alpha Commodities",
                    commodity: "Sesame",
                    investor: "Investor A",
                    outstanding: "₦80,000,000",
                    volume: "80 / 100 MT",
                    pct: 80,
                    alert: "20% Shortfall",
                    atRisk: true,
                  },
                  {
                    ref: "TXN-2026-002",
                    name: "Horizon Trading",
                    commodity: "Soybeans",
                    investor: "Investor A",
                    outstanding: "₦50,000,000",
                    volume: "115 / 120 MT",
                    pct: 96,
                    alert: "On Track",
                    atRisk: false,
                  },
                  {
                    ref: "TXN-2026-003",
                    name: "Meridian Minerals",
                    commodity: "Lithium",
                    investor: "Investor B",
                    outstanding: "₦50,000,000",
                    volume: "14.5 / 15 MT",
                    pct: 97,
                    alert: "On Track",
                    atRisk: false,
                  },
                ].map((row) => (
                  <div key={row.ref} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#1E293B]">
                          {row.name}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          <span className="tabular-nums">{row.ref}</span> |{" "}
                          {row.commodity} | {row.investor}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums text-[#1E293B]">
                          {row.outstanding}
                        </p>
                        <p
                          className={
                            row.atRisk
                              ? "text-[11px] font-medium text-[#991B1B]"
                              : "text-[11px] font-medium text-[#1E6B45]"
                          }
                        >
                          {row.alert}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]">
                        <div
                          className={
                            row.atRisk
                              ? "h-full rounded-full bg-[#991B1B]"
                              : "h-full rounded-full bg-[#0F2942]"
                          }
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-[#475569]">
                        {row.volume}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F7F9FB] px-5 py-3 text-[11px] text-[#64748B]">
                <span>Append-only verification &amp; audit trail</span>
                <span className="tabular-nums">Inv A: ₦130M | Inv B: ₦50M</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Governance & Data Ownership */}
      <section id="governance" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
              Data Ownership &amp; Access Control
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E293B]">
              Clear separation between record ownership, verification, and oversight.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Every transaction record legally belongs to the investee business,
              is independently maintained and verified by Prudent, and is shared
              with authorized investors as a contractual condition of their
              funding. Permissions are enforced directly inside PostgreSQL.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white lg:col-span-7">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
              <thead className="bg-[#F7F9FB] text-xs font-medium uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Party</th>
                  <th className="px-5 py-3">Responsibility</th>
                  <th className="px-5 py-3">Access Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs sm:text-sm">
                <tr>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#1E293B]">
                    Investee
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Legal owner of underlying transaction records.
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Read-only own business; cannot alter reports or revoke investor access.
                  </td>
                </tr>
                <tr>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#0F2942]">
                    Prudent
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Independent data collector, verifier, and publisher.
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Drafts, verifies, amends, logs repayments, and issues recommendations.
                  </td>
                </tr>
                <tr>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#1E293B]">
                    Investor
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Contractually mandated oversight of funded deals.
                  </td>
                  <td className="px-5 py-4 text-[#475569]">
                    Read-only assigned transactions; unverified drafts are always hidden.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section
        id="workflow"
        className="border-y border-[#E2E8F0] bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
              Verification Lifecycle
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E293B]">
              Built around an auditable Draft to Published control process.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Onboard & Define Terms",
                desc: "Prudent registers the investee, assigns the investor, and sets procurement targets, thresholds, and milestones.",
              },
              {
                step: "02",
                title: "Inspect & Save Draft",
                desc: "Field observations and supporting evidence files are uploaded to private storage as an unverified draft.",
              },
              {
                step: "03",
                title: "Verify, Publish & Alert",
                desc: "Publishing updates both portals, checks deviation thresholds, and automatically flags shortfalls.",
              },
              {
                step: "04",
                title: "Mitigate & Track Repayments",
                desc: "Prudent records mitigation actions and principal repayments, dynamically recalculating live exposure.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-[#E2E8F0] bg-[#F7F9FB] p-5"
              >
                <p className="text-xs font-semibold tabular-nums text-[#0F2942]">
                  {item.step}
                </p>
                <h3 className="mt-3 text-sm font-semibold text-[#1E293B]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three Portals Bento */}
      <section id="portals" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
            Role-Scoped Portals
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#1E293B]">
            One platform, tailored views for every stakeholder.
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-lg border border-[#CBD5E1] bg-white p-6 lg:col-span-7">
            <div>
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[#0F2942] text-white">
                <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#1E293B]">
                Prudent Management Portal
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#475569]">
                Internal operations workspace for creating transactions on behalf
                of investees, recording draft field reports, attaching private
                inspection evidence, publishing verified reports with traceable
                amendments, logging repayments, and overseeing portfolio risk.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2 text-xs text-[#475569] sm:grid-cols-2">
                <p className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-[#0F2942]" strokeWidth={1.75} />
                  Draft vs. Published approval control
                </p>
                <p className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[#0F2942]" strokeWidth={1.75} />
                  60-second signed evidence URLs
                </p>
              </div>
            </div>
            <div className="mt-6">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] underline underline-offset-4 hover:text-[#1B3B5A]"
              >
                Access Prudent Admin Demo
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="flex-1 rounded-lg border border-[#E2E8F0] bg-white p-6">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-4 w-4 text-[#0F2942]" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-[#1E293B]">
                  Investor Portal
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                Consolidated exposure dashboard showing deployed capital,
                repayments, active risks, recommendations, verified reports, and
                relevant commodity market prices. Scoped strictly to assigned
                deals (Investor A and Investor B isolated).
              </p>
            </div>

            <div className="flex-1 rounded-lg border border-[#E2E8F0] bg-white p-6">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4 text-[#0F2942]" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-[#1E293B]">
                  Investee Portal
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                Read-only view of business transactions, verified monitoring
                evidence, outstanding obligations, identified risks, and an
                explicit list of investors with active contractual access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Market Data Band */}
      <section id="market" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-lg border border-[#CBD5E1] bg-[#EDF2F7] p-6 sm:flex-row sm:items-center lg:p-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#475569]">
              Market Intelligence
            </p>
            <h2 className="mt-1.5 text-lg font-semibold text-[#1E293B]">
              Live commodity pricing, FX conversion, and automated margin tracking.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              Integrates live CBOT Soybeans futures via Yahoo Finance (with FRED
              public CSV fallback) and live USD/NGN exchange rates via
              ExchangeRate-API. Commodities without free live feeds (Sesame and
              Lithium) are clearly tagged as Simulated / Reference Data.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#0F2942] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1B3B5A]"
          >
            Inspect Live Dashboard
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F2942] text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-semibold text-white">Prudent Monitoring</p>
            <p className="mt-0.5 text-slate-400">
              Ark Capital Product Engineering Assessment. Fictional demonstration data only.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link href="/login?mode=signup" className="hover:text-white">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
