"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewOrganizationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<"investee" | "investor">("investee");
  const [sector, setSector] = useState("");
  const [registrationRef, setRegistrationRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          type,
          sector,
          registration_ref: registrationRef,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error ?? "Failed to register organization.");
        return;
      }

      setSuccess(`Registered ${payload.organization.name}.`);
      setName("");
      setSector("");
      setRegistrationRef("");
      router.refresh();
    } catch {
      setError("Network error while registering organization.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-5"
    >
      <div>
        <h2 className="text-sm font-semibold text-[#1E293B]">
          Register Organization
        </h2>
        <p className="mt-0.5 text-xs text-[#64748B]">
          Create a new investee or investor profile for transaction onboarding.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white px-3 py-2 text-xs text-[#991B1B]">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#1E6B45] bg-white px-3 py-2 text-xs text-[#1E6B45]">
          {success}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          required
          placeholder="Organization name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "investee" | "investor")}
          className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
        >
          <option value="investee">Investee</option>
          <option value="investor">Investor</option>
        </select>
        <input
          type="text"
          placeholder="Sector (optional)"
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
        />
        <input
          type="text"
          placeholder="Registration ref (optional)"
          value={registrationRef}
          onChange={(e) => setRegistrationRef(e.target.value)}
          className="rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#1B3B5A] active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? "Saving..." : "Add Organization"}
        </button>
      </div>
    </form>
  );
}
