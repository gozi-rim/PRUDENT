import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Organization, Profile, UserRole } from "@/types/database";

export interface UserContext {
  userId: string;
  email: string;
  profile: Profile;
  organization: Organization;
}

export function getPortalPathForRole(role: UserRole): string {
  switch (role) {
    case "prudent_admin":
      return "/prudent";
    case "investor":
      return "/investor";
    case "investee":
      return "/investee";
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "prudent_admin":
      return "Prudent Management";
    case "investor":
      return "Investor";
    case "investee":
      return "Investee";
  }
}

export async function getCurrentUserContext(): Promise<UserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) return null;

  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", profile.organization_id)
    .single();

  if (orgError || !organization) return null;

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile: profile as Profile,
    organization: organization as Organization,
  };
}

export async function requireUserContext(
  allowedRoles?: UserRole[]
): Promise<UserContext> {
  const context = await getCurrentUserContext();
  if (!context) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(context.profile.role)) {
    redirect(getPortalPathForRole(context.profile.role));
  }

  return context;
}
