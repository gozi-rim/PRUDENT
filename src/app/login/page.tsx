import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getCurrentUserContext, getPortalPathForRole } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage(props: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const context = await getCurrentUserContext();
  if (context) {
    redirect(getPortalPathForRole(context.profile.role));
  }

  const params = await props.searchParams;
  const initialMode = params.mode === "signup" ? "signup" : "signin";

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="hidden flex-col justify-between bg-[#0F2942] p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10">
            <ShieldCheck className="h-5 w-5 text-white" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">
              Prudent Monitoring
            </p>
            <p className="text-[11px] text-slate-300">
              Ark Capital Portfolio Oversight
            </p>
          </div>
        </Link>

        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Verified transaction intelligence for institutional capital.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            One platform connecting independent field verification, investor
            exposure oversight, and investee operational obligations.
          </p>

          <div className="divide-y divide-white/15 border-t border-white/15 pt-2 text-xs">
            <div className="py-3.5">
              <p className="font-semibold text-white">
                Tenant-Scoped Security
              </p>
              <p className="mt-0.5 text-slate-300">
                PostgreSQL Row-Level Security isolates Investor A, Investor B,
                and every investee account.
              </p>
            </div>
            <div className="py-3.5">
              <p className="font-semibold text-white">
                Draft vs. Published Control
              </p>
              <p className="mt-0.5 text-slate-300">
                Unverified inspection reports stay hidden from external portals
                until verified and published.
              </p>
            </div>
            <div className="py-3.5">
              <p className="font-semibold text-white">
                Live Commodity Benchmarks
              </p>
              <p className="mt-0.5 text-slate-300">
                Integrated Soybeans futures and USD/NGN exchange rates with
                automated price-movement alerts.
              </p>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Ark Capital Product Engineering Assessment. Fictional demonstration
          data only.
        </p>
      </aside>

      {/* Right Auth Panel */}
      <main className="flex flex-col bg-[#F7F9FB] px-4 py-8 sm:px-8 lg:col-span-7 lg:px-14">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] transition-colors hover:text-[#0F2942]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to Home
          </Link>
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0F2942] text-white">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <span className="text-xs font-semibold text-[#1E293B]">
              Prudent Monitoring
            </span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <LoginForm initialMode={initialMode} />
        </div>
      </main>
    </div>
  );
}
