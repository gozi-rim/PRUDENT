import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getPortalPathForRole, requireUserContext } from "@/lib/auth";
import { fetchTransactionDetail } from "@/lib/data";
import { PortalShell } from "@/components/portal-shell";
import { TransactionDetailClient } from "@/components/transaction-detail-client";

export default async function TransactionDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const context = await requireUserContext();
  const detail = await fetchTransactionDetail(id);
  const backPath = getPortalPathForRole(context.profile.role);

  if (!detail) {
    return (
      <PortalShell
        role={context.profile.role}
        fullName={context.profile.full_name}
        organizationName={context.organization.name}
      >
        <div className="mx-auto max-w-lg rounded-lg border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EDF2F7] text-[#991B1B]">
            <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h1 className="mt-4 text-base font-semibold text-[#1E293B]">
            Transaction Not Found or Access Restricted
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            This transaction record does not exist or is not authorized for your organization.
          </p>
          <Link
            href={backPath}
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#0F2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B3B5A]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Return to Portal
          </Link>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <TransactionDetailClient
        detail={detail}
        userRole={context.profile.role}
        backPath={backPath}
      />
    </PortalShell>
  );
}
