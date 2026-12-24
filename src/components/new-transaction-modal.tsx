"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import type { Organization } from "@/types/database";

interface NewTransactionModalProps {
  investees: Organization[];
  investors: Organization[];
}

interface MilestoneDraft {
  title: string;
  description: string;
  target_date: string;
}

export function NewTransactionModal({
  investees,
  investors,
}: NewTransactionModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [investeeOrgId, setInvesteeOrgId] = useState(investees[0]?.id ?? "");
  const [investorOrgId, setInvestorOrgId] = useState(investors[0]?.id ?? "");
  const [commodityName, setCommodityName] = useState("");
  const [commodityCode, setCommodityCode] = useState("");
  const [commercialActivity, setCommercialActivity] = useState("");
  const [capitalDeployedNgn, setCapitalDeployedNgn] = useState("");
  const [expectedProcurementMt, setExpectedProcurementMt] = useState("");
  const [deviationThresholdPct, setDeviationThresholdPct] = useState("10");
  const [procurementPrice, setProcurementPrice] = useState("");
  const [projectedSellingPrice, setProjectedSellingPrice] = useState("");
  const [startDate, setStartDate] = useState("2026-12-24");
  const [maturityDate, setMaturityDate] = useState("2027-06-30");
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    {
      title: "Initial Procurement & Depot Intake",
      description: "Verify initial commodity tonnage delivered to warehouse.",
      target_date: "2027-02-15",
    },
  ]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [open]);

  function addMilestone() {
    setMilestones((prev) => [
      ...prev,
      { title: "", description: "", target_date: maturityDate },
    ]);
  }

  function removeMilestone(index: number) {
    setMilestones((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const validMilestones = milestones.filter((m) => m.title.trim().length > 0);
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          investee_org_id: investeeOrgId,
          investor_org_id: investorOrgId,
          commodity_name: commodityName,
          commodity_code: (commodityCode || commodityName).trim().toUpperCase(),
          commercial_activity: commercialActivity,
          capital_deployed_ngn: Number(capitalDeployedNgn),
          expected_procurement_mt: Number(expectedProcurementMt),
          deviation_threshold_pct: Number(deviationThresholdPct),
          procurement_price_ngn_per_mt: procurementPrice
            ? Number(procurementPrice)
            : undefined,
          projected_selling_price_ngn_per_mt: projectedSellingPrice
            ? Number(projectedSellingPrice)
            : undefined,
          start_date: startDate,
          maturity_date: maturityDate,
          milestones: validMilestones,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error ?? "Could not create transaction.");
        return;
      }

      setOpen(false);
      router.push(`/transactions/${payload.transaction.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating transaction.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-[#0F2942] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B3B5A] active:scale-[0.98]"
      >
        <Plus className="h-4 w-4" strokeWidth={1.75} />
        New Transaction
      </button>

      {open ? (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-tx-title"
        >
          <div className="animate-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#E2E8F0] bg-white shadow-lg">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
              <div>
                <h2
                  id="new-tx-title"
                  className="text-base font-semibold text-[#1E293B]"
                >
                  Create Transaction Record
                </h2>
                <p className="text-xs text-[#64748B]">
                  Created on behalf of the investee and assigned to an authorized investor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1E293B]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error ? (
                <div className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white px-3 py-2 text-xs font-medium text-[#991B1B]">
                  {error}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Investee (Owner)
                  </label>
                  <select
                    required
                    value={investeeOrgId}
                    onChange={(e) => setInvesteeOrgId(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  >
                    {investees.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Authorized Investor
                  </label>
                  <select
                    required
                    value={investorOrgId}
                    onChange={(e) => setInvestorOrgId(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1E293B] focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  >
                    {investors.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Commodity Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Soybeans, Sesame, Cocoa"
                    value={commodityName}
                    onChange={(e) => setCommodityName(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Commodity Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., SOYBEANS"
                    value={commodityCode}
                    onChange={(e) => setCommodityCode(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm uppercase focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Commercial Activity Description
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Describe the procurement, aggregation, processing, or export activity."
                  value={commercialActivity}
                  onChange={(e) => setCommercialActivity(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Capital Deployed (₦)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="50000000"
                    value={capitalDeployedNgn}
                    onChange={(e) => setCapitalDeployedNgn(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Expected Procurement (MT)
                  </label>
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="any"
                    placeholder="100"
                    value={expectedProcurementMt}
                    onChange={(e) => setExpectedProcurementMt(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Deviation Threshold (%)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    step="0.1"
                    value={deviationThresholdPct}
                    onChange={(e) => setDeviationThresholdPct(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Unit Procurement Price (₦/MT, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="415000"
                    value={procurementPrice}
                    onChange={(e) => setProcurementPrice(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Projected Selling Price (₦/MT, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="540000"
                    value={projectedSellingPrice}
                    onChange={(e) => setProjectedSellingPrice(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Maturity Date
                  </label>
                  <input
                    type="date"
                    required
                    value={maturityDate}
                    onChange={(e) => setMaturityDate(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                  />
                </div>
              </div>

              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#1E293B]">
                    Expected Milestones
                  </p>
                  <button
                    type="button"
                    onClick={addMilestone}
                    className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-medium text-[#0F2942] hover:bg-[#F0F4F8]"
                  >
                    <Plus className="h-3 w-3" strokeWidth={1.75} />
                    Add Milestone
                  </button>
                </div>
                <div className="space-y-3">
                  {milestones.map((m, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-md border border-[#E2E8F0] bg-white p-3 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        placeholder="Milestone title"
                        value={m.title}
                        onChange={(e) =>
                          setMilestones((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs sm:col-span-6"
                      />
                      <input
                        type="date"
                        value={m.target_date}
                        onChange={(e) =>
                          setMilestones((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, target_date: e.target.value }
                                : item
                            )
                          )
                        }
                        className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 font-mono text-xs sm:col-span-5"
                      />
                      <button
                        type="button"
                        onClick={() => removeMilestone(idx)}
                        className="flex items-center justify-center rounded-md border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#991B1B] sm:col-span-1"
                        aria-label="Remove milestone"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-md bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B3B5A] active:scale-[0.98] disabled:opacity-60"
                >
                  {loading ? "Creating..." : "Create Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
