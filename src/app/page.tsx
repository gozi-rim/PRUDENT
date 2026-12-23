import { ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 shadow-xs">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0F2942] text-white">
            <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
              Prudent Monitoring
            </h1>
            <p className="text-sm text-[#475569]">
              Transaction Monitoring &amp; Portfolio Intelligence
            </p>
          </div>
        </div>

        <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-xs font-medium text-[#15803D]">
            Phase 2 Foundation Ready
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-[#475569]">
            The database schema, Row-Level Security policies, dynamic metrics
            engine, brand design tokens, and seed scripts are in place. Connect
            your Supabase project and run the seed and RLS verification scripts
            before Phase 3 portal implementation begins.
          </p>
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                Brand Palette
              </p>
              <p className="mt-1 text-sm font-medium text-[#0F172A]">
                Deep Institutional Navy
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#475569]">#0F2942</p>
            </div>
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                Data Security
              </p>
              <p className="mt-1 text-sm font-medium text-[#0F172A]">
                12 Tables with RLS
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#475569]">
                Draft isolation enforced
              </p>
            </div>
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                Seeded Exposure
              </p>
              <p className="mt-1 font-mono text-sm font-medium text-[#0F172A]">
                ₦180,000,000
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#475569]">
                Inv A: ₦130M | Inv B: ₦50M
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
