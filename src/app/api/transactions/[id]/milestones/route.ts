import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMilestoneSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  contextProps: { params: Promise<{ id: string }> }
) {
  const { id: transactionId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can add milestones." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createMilestoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid milestone input." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();
  const { count } = await supabase
    .from("milestones")
    .select("id", { count: "exact", head: true })
    .eq("transaction_id", transactionId);

  const { data, error } = await supabase
    .from("milestones")
    .insert({
      transaction_id: transactionId,
      title: parsed.data.title,
      description: parsed.data.description || null,
      target_date: parsed.data.target_date,
      status: "pending",
      sort_order: (count ?? 0) + 1,
    })
    .select("*")
    .single();

  if (error || !data) {
    console.error("Milestones POST error:", error);
    return NextResponse.json(
      { error: toFriendlyError(error, "Could not add milestone. Please try again.") },
      { status: 400 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "milestone",
    entity_id: data.id,
    transaction_id: transactionId,
    action: "created",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Added milestone: ${data.title} (target ${data.target_date}).`,
    before_state: null,
    after_state: data,
  });

  return NextResponse.json({ milestone: data }, { status: 201 });
}
