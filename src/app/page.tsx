import { redirect } from "next/navigation";
import { getCurrentUserContext, getPortalPathForRole } from "@/lib/auth";

export default async function HomePage() {
  const context = await getCurrentUserContext();
  if (context) {
    redirect(getPortalPathForRole(context.profile.role));
  }
  redirect("/login");
}
