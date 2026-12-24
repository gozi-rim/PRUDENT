import { NextResponse } from "next/server";
import { z } from "zod";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  role: z.enum(["investor", "investee"]),
  organization_name: z
    .string()
    .trim()
    .min(2, "Enter your organization name.")
    .max(120),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your details and try again." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const normalizedEmail = parsed.data.email.toLowerCase();

  try {
    // Reuse existing organization with the same name if present, else create it.
    let orgId: string;
    const { data: existingOrg } = await admin
      .from("organizations")
      .select("id")
      .ilike("name", parsed.data.organization_name)
      .maybeSingle();

    if (existingOrg?.id) {
      orgId = existingOrg.id;
    } else {
      const { data: newOrg, error: orgError } = await admin
        .from("organizations")
        .insert({
          name: parsed.data.organization_name,
          type: parsed.data.role,
          sector:
            parsed.data.role === "investor"
              ? "Institutional Capital"
              : "Commercial Operations",
        })
        .select("id")
        .single();

      if (orgError || !newOrg) {
        console.error("Signup organization error:", orgError);
        return NextResponse.json(
          { error: toFriendlyError(orgError, "Could not create organization. Please try again.") },
          { status: 400 }
        );
      }
      orgId = newOrg.id;
    }

    const { data: createdAuth, error: authError } =
      await admin.auth.admin.createUser({
        email: normalizedEmail,
        password: parsed.data.password,
        email_confirm: true,
      });

    if (authError || !createdAuth.user) {
      console.error("Signup auth error:", authError);
      const msg = String(authError?.message ?? "").toLowerCase();
      if (msg.includes("already") || msg.includes("registered")) {
        return NextResponse.json(
          { error: "An account with this email already exists. Try signing in instead." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: toFriendlyError(authError, "Could not create account. Please try again.") },
        { status: 400 }
      );
    }

    const { error: profileError } = await admin.from("profiles").insert({
      id: createdAuth.user.id,
      email: normalizedEmail,
      full_name: parsed.data.full_name,
      role: parsed.data.role,
      organization_id: orgId,
    });

    if (profileError) {
      console.error("Signup profile error:", profileError);
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json(
        { error: toFriendlyError(profileError, "Could not finish account setup. Please try again.") },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, role: parsed.data.role }, { status: 201 });
  } catch (err) {
    console.error("Signup unexpected error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
