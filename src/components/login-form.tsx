"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toFriendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface LoginFormProps {
  initialMode?: "signin" | "signup";
}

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

export function LoginForm({ initialMode = "signin" }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [showDemos, setShowDemos] = useState(false);

  // Shared auth fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign-up fields
  const [fullName, setFullName] = useState("");
  const [accountRole, setAccountRole] = useState<"investor" | "investee">(
    "investor"
  );
  const [organizationName, setOrganizationName] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn(e: React.FormEvent) {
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

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role: accountRole,
          organization_name: organizationName.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error ?? "Could not create account. Please try again.");
        return;
      }

      // Sign the user in right away
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setMode("signin");
        setError("Account created. Please sign in with your new credentials.");
        return;
      }

      router.push(accountRole === "investor" ? "/investor" : "/investee");
      router.refresh();
    } catch {
      setError("Unable to create account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setMode("signin");
    setEmail(demoEmail);
    setPassword("PrudentDemo2026!");
    setError(null);
  }

  return (
    <div className="w-full max-w-md space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
          {mode === "signin" ? "Sign in to your portal" : "Create an account"}
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          {mode === "signin"
            ? "Access is scoped by your organization and contractual permissions."
            : "Register as an Investor or Investee to access Prudent Monitoring."}
        </p>
      </div>

      {/* Mode Switcher */}
      <div
        className="grid grid-cols-2 rounded-md border border-[#E2E8F0] bg-[#EDF2F7] p-1"
        role="tablist"
        aria-label="Authentication mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          onClick={() => {
            setMode("signin");
            setError(null);
          }}
          className={cn(
            "rounded py-1.5 text-xs font-medium transition-colors",
            mode === "signin"
              ? "bg-white text-[#0F2942] shadow-xs"
              : "text-[#475569] hover:text-[#1E293B]"
          )}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          onClick={() => {
            setMode("signup");
            setError(null);
          }}
          className={cn(
            "rounded py-1.5 text-xs font-medium transition-colors",
            mode === "signup"
              ? "bg-white text-[#0F2942] shadow-xs"
              : "text-[#475569] hover:text-[#1E293B]"
          )}
        >
          Create Account
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
        >
          {error}
        </div>
      ) : null}

      {mode === "signin" ? (
        <form
          key="signin"
          onSubmit={handleSignIn}
          className="animate-fade-up space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="signin-email"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Work email
            </label>
            <input
              id="signin-email"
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
              htmlFor="signin-password"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Password
            </label>
            <input
              id="signin-password"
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
      ) : (
        <form
          key="signup"
          onSubmit={handleSignUp}
          className="animate-fade-up space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="signup-name"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Amina Bello"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-role"
                className="block text-xs font-medium text-[#1E293B]"
              >
                Account type
              </label>
              <select
                id="signup-role"
                value={accountRole}
                onChange={(e) =>
                  setAccountRole(e.target.value as "investor" | "investee")
                }
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
              >
                <option value="investor">Investor</option>
                <option value="investee">Investee</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="signup-org"
                className="block text-xs font-medium text-[#1E293B]"
              >
                Organization
              </label>
              <input
                id="signup-org"
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Company name"
                className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Work email
            </label>
            <input
              id="signup-email"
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
              htmlFor="signup-password"
              className="block text-xs font-medium text-[#1E293B]"
            >
              Password (minimum 8 characters)
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create password"
              className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#0F2942] focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#0F2942] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B3B5A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2942] focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="text-[11px] leading-relaxed text-[#64748B]">
            Internal Prudent Management accounts are provisioned by the
            operations team.
          </p>
        </form>
      )}

      {/* Collapsible Reviewer Demo Credentials */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white">
        <button
          type="button"
          onClick={() => setShowDemos((prev) => !prev)}
          aria-expanded={showDemos}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[#475569] transition-colors hover:text-[#0F2942]"
        >
          <span>Reviewer demo accounts (quick fill)</span>
          {showDemos ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>

        {showDemos ? (
          <div className="animate-fade-up space-y-2 border-t border-[#E2E8F0] p-3">
            <p className="px-1 text-[11px] text-[#64748B]">
              Password:{" "}
              <span className="font-medium tabular-nums text-[#1E293B]">
                PrudentDemo2026!
              </span>
            </p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => fillDemo(account.email)}
                  className="rounded-md border border-[#E2E8F0] bg-[#F7F9FB] px-3 py-2 text-left transition-colors hover:border-[#0F2942]/30 hover:bg-[#EDF2F7]"
                >
                  <p className="text-xs font-semibold text-[#1E293B]">
                    {account.label}
                  </p>
                  <p className="truncate text-[11px] text-[#64748B]">
                    {account.org}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
