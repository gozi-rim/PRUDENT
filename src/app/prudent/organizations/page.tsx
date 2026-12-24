import { requireUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NewOrganizationForm } from "@/components/new-organization-form";
import { PortalShell } from "@/components/portal-shell";
import { StatusBadge } from "@/components/status-badge";
import type { Organization } from "@/types/database";

export default async function PrudentOrganizationsPage() {
  const context = await requireUserContext(["prudent_admin"]);
  const supabase = await createClient();

  const { data } = await supabase
    .from("organizations")
    .select("*")
    .order("type")
    .order("name");

  const organizations = (data ?? []) as Organization[];

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            Organizations
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage investee businesses and authorized investor entities.
          </p>
        </div>

        <NewOrganizationForm />

        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-medium uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Sector</th>
                  <th className="px-4 py-3">Registration Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {organizations.map((org) => (
                  <tr key={org.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      {org.name}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        variant={
                          org.type === "prudent"
                            ? "navy"
                            : org.type === "investor"
                              ? "verified"
                              : "neutral"
                        }
                        className="capitalize"
                      >
                        {org.type}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      {org.sector ?? "N/A"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {org.registration_ref ?? "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
