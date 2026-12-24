import { redirect } from "next/navigation";
import { getCurrentUserContext, getPortalPathForRole } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  const context = await getCurrentUserContext();
  if (context) {
    redirect(getPortalPathForRole(context.profile.role));
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <LoginForm />
      <p className="mt-6 text-center text-xs text-[#64748B]">
        Ark Capital Product Engineering Assessment. Fictional demonstration data only.
      </p>
    </main>
  );
}
