"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface PortalShellProps {
  role: UserRole;
  fullName: string;
  organizationName: string;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  icon: "dashboard" | "orgs" | "audit";
}

function getNavItems(role: UserRole): NavItem[] {
  if (role === "prudent_admin") {
    return [
      { href: "/prudent", label: "Overview", icon: "dashboard" },
      { href: "/prudent/organizations", label: "Organizations", icon: "orgs" },
      { href: "/prudent/audit", label: "Audit Trail", icon: "audit" },
    ];
  }
  if (role === "investor") {
    return [{ href: "/investor", label: "Portfolio", icon: "dashboard" }];
  }
  return [{ href: "/investee", label: "Transactions", icon: "dashboard" }];
}

function roleLabel(role: UserRole): string {
  if (role === "prudent_admin") return "Prudent Admin";
  if (role === "investor") return "Investor Portal";
  return "Investee Portal";
}

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  if (icon === "orgs") return <Building2 className="h-4 w-4" strokeWidth={1.75} />;
  if (icon === "audit")
    return <ClipboardList className="h-4 w-4" strokeWidth={1.75} />;
  return <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />;
}

export function PortalShell({
  role,
  fullName,
  organizationName,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const navItems = getNavItems(role);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    if (mobileOpen) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [mobileOpen]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0F2942] text-white">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <Link
            href={navItems[0]?.href ?? "/"}
            className="flex items-center gap-2.5"
            onClick={() => setMobileOpen(false)}
          >
            <BrandLogo variant="dark" size="sm" />
            <div>
              <p className="text-sm font-semibold leading-tight tracking-tight text-white">
                Prudent Monitoring
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300">
                {roleLabel(role)}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="hidden rounded-md p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-[0.98] lg:inline-flex"
            aria-label="Collapse sidebar"
            aria-expanded={sidebarOpen}
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-300 transition-colors hover:bg-white/10 hover:text-white active:scale-[0.98] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Portal navigation">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/prudent" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "bg-white/15 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <NavIcon icon={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-md bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">{fullName}</p>
          <p className="truncate text-[11px] text-slate-300">
            {organizationName}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white active:scale-[0.98] disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          {signingOut ? "Signing out..." : "Sign Out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FB]">
      {/* Retractable desktop sidebar */}
      <aside
        aria-hidden={!sidebarOpen}
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden w-60 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Animated mobile slide-over drawer */}
      <div
        className={cn(
          "fixed inset-0 z-40 flex lg:hidden transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-[#1E293B]/40"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={cn(
            "relative z-50 w-64 max-w-[80vw] shadow-lg transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {sidebarContent}
        </aside>
      </div>

      <div
        className={cn(
          "transition-[padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          sidebarOpen ? "lg:pl-60" : "lg:pl-0"
        )}
      >
        <header className="sticky top-0 z-20 flex h-14 items-center border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#1E293B] active:scale-[0.98] lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="hidden rounded-md p-1.5 text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#1E293B] active:scale-[0.98] lg:inline-flex"
                aria-label="Expand sidebar"
                aria-expanded={sidebarOpen}
              >
                <PanelLeftOpen className="h-5 w-5" strokeWidth={1.75} />
              </button>
            ) : null}
            <span className="text-sm font-medium text-[#1E293B]">
              {organizationName}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
