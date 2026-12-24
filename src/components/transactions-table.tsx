import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatNgn } from "@/lib/metrics";
import { TransactionStatusBadge } from "@/components/status-badge";
import type { TransactionRowData } from "@/lib/data";

interface TransactionsTableProps {
  rows: TransactionRowData[];
  emptyMessage?: string;
}

export function TransactionsTable({
  rows,
  emptyMessage = "No transactions available for your account.",
}: TransactionsTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="text-sm text-[#475569]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-medium uppercase tracking-wide text-[#64748B]">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Investee</th>
              <th className="px-4 py-3">Investor</th>
              <th className="px-4 py-3">Commodity</th>
              <th className="px-4 py-3 text-right">Deployed</th>
              <th className="px-4 py-3 text-right">Repaid</th>
              <th className="px-4 py-3 text-right">Outstanding</th>
              <th className="px-4 py-3">Verified Procurement</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {rows.map((row) => {
              const { transaction, metrics } = row;
              const isShortfall = metrics.exceedsDeviationThreshold;

              return (
                <tr
                  key={transaction.id}
                  className="transition-colors hover:bg-[#F8FAFC]"
                >
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-[#0F2942]">
                    {transaction.reference_code}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[#0F172A]">
                    {row.investeeOrgName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-[#475569]">
                    {row.investorOrgName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-[#0F172A]">
                    {transaction.commodity_name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs text-[#0F172A]">
                    {formatNgn(metrics.capitalDeployedNgn)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs text-[#15803D]">
                    {formatNgn(metrics.principalRepaidNgn)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0F172A]">
                    {formatNgn(metrics.outstandingPrincipalNgn)}
                  </td>
                  <td className="min-w-[160px] px-4 py-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#0F172A]">
                        {metrics.verifiedActualProcurementMt} /{" "}
                        {metrics.expectedProcurementMt} MT
                      </span>
                      {metrics.shortfallPct > 0 ? (
                        <span
                          className={
                            isShortfall
                              ? "font-mono font-semibold text-[#B91C1C]"
                              : "font-mono text-[#64748B]"
                          }
                        >
                          -{metrics.shortfallPct}%
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className={
                          isShortfall
                            ? "h-full rounded-full bg-[#B91C1C]"
                            : "h-full rounded-full bg-[#0F2942]"
                        }
                        style={{
                          width: `${Math.min(100, Math.max(0, metrics.procurementProgressPct))}%`,
                        }}
                      />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <TransactionStatusBadge status={transaction.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <Link
                      href={`/transactions/${transaction.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F2942] transition-colors hover:bg-[#F0F4F8]"
                    >
                      Open
                      <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
