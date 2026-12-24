import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createOrganizationSchema } from "@/lib/validation";

export async function GET() {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .order("name");

  if (error) {
    console.error("Organizations GET error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not load organizations. Please try again.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ organizations: data ?? [] });
}

export async function POST(request: Request) {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can register organizations." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createOrganizationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("organizations")
    .insert({
      name: parsed.data.name,
      type: parsed.data.type,
      sector: parsed.data.sector || null,
      registration_ref: parsed.data.registration_ref || null,
    })
    .select("*")
    .single();

  if (error || !data) {
    console.error("Organizations POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not save organization. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "organization",
    entity_id: data.id,
    transaction_id: null,
    action: "created",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Registered ${parsed.data.type} organization: ${parsed.data.name}.`,
    before_state: null,
    after_state: data,
  });

  return NextResponse.json({ organization: data }, { status: 201 });
}
