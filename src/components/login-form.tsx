"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { toFriendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

const DEMO_ACCOUNTS = [
  {
    label: "Prudent Admin",
    org: "Prudent Monitoring Ltd",
    email: "admin@prudentmonitoring.com",
  },
  {
    label: "Investor A",
    org: "Exposure: ₦130,000,000",
    email: "investor.a@arkdemo.com",
  },
  {
    label: "Investor B",
    org: "Exposure: ₦50,000,000",
    email: "investor.b@arkdemo.com",
  },
  {
    label: "Investee (Alpha)",
    org: "Alpha Commodities",
    email: "ops@alphacommodities.com",
  },
  {
    label: "Investee (Horizon)",
    org: "Horizon Trading",
    email: "ops@horizontrading.com",
  },
  {
    label: "Investee (Meridian)",
    org: "Meridian Minerals",
    email: "ops@meridianminerals.com",
  },
];

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        setError(toFriendlyError(signInError, "Incorrect email or password."));
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      const target =
        profile?.role === "prudent_admin"
          ? "/prudent"
          : profile?.role === "investor"
            ? "/investor"
            : "/investee";

      router.push(target);
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("PrudentDemo2026!");
    setError(null);
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-lg border border-[#E2E8F0] bg-white lg:col-span-7">
        <div className="border-b border-[#E2E8F0] bg-[#0F2942] px-6 py-5 text-white rounded-t-lg">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Prudent Monitoring
              </h1>
              <p className="text-xs text-slate-300">
                Transaction Monitoring &amp; Portfolio Intelligence
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <h2 className="text-base font-semibold text-[#1E293B]">
              Sign in to your portal
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Access is scoped by your organization and contractual permissions.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white px-3 py-2 text-xs font-medium text-[#991B1B]"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.com"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#0F2942] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B3B5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942] focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 lg:col-span-5">
        <div className="border-b border-[#E2E8F0] pb-3">
          <h3 className="text-sm font-semibold text-[#1E293B]">
            Test Credentials (Demo Accounts)
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Select any account to fill credentials. Password:{" "}
            <span className="tabular-nums font-medium text-[#1E293B]">
              PrudentDemo2026!
            </span>
          </p>
        </div>

        <div className="mt-3 space-y-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account.email)}
              className="flex w-full items-center justify-between rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left transition-colors hover:border-[#0F2942]/30 hover:bg-[#F0F4F8] active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1E293B]">
                  {account.label}
                </p>
                <p className="truncate font-mono text-[11px] text-[#64748B]">
                  {account.email}
                </p>
              </div>
              <span className="ml-2 shrink-0 rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0F2942]">
                Fill
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
