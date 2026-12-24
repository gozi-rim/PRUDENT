import Link from "next/link";
import { requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatTimestamp } from "@/lib/utils";
import { PortalShell } from "@/components/portal-shell";
import { StatusBadge } from "@/components/status-badge";
import type { AuditLog } from "@/types/database";

export default async function PrudentAuditPage() {
  const context = await requireUserContext(["prudent_admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  const logs = (data ?? []) as AuditLog[];

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
            Global Audit Trail
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Append-only log of transactions, report verifications, amendments, risk alerts, and repayments.
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-medium uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3 text-right">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-xs text-[#64748B]"
                    >
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F8FAFC]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#64748B]">
                        {formatTimestamp(log.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium capitalize text-[#1E293B]">
                        {log.entity_type.replace("_", " ")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge
                          variant={
                            log.action.includes("alert")
                              ? "risk"
                              : log.action.includes("publish") ||
                                  log.action.includes("repayment")
                                ? "verified"
                                : log.action.includes("draft")
                                  ? "draft"
                                  : "navy"
                          }
                        >
                          {log.action.replaceAll("_", " ")}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        {log.summary}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                        {log.transaction_id ? (
                          <Link
                            href={`/transactions/${log.transaction_id}`}
                            className="font-medium text-[#0F2942] underline underline-offset-2"
                          >
                            View
                          </Link>
                        ) : (
                          <span className="text-[#94A3B8]">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
