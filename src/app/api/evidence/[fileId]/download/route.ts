import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  contextProps: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await contextProps.params;
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Query via user-scoped client so RLS enforces tenant and draft isolation
  const supabase = await createClient();
  const { data: evidence, error } = await supabase
    .from("evidence_files")
    .select("id, file_name, storage_path")
    .eq("id", fileId)
    .single();

  if (error || !evidence) {
    return NextResponse.json(
      { error: "Evidence file not found or access denied." },
      { status: 404 }
    );
  }

  const admin = createAdminClient();
  const { data: signed, error: signError } = await admin.storage
    .from("monitoring-evidence")
    .createSignedUrl(evidence.storage_path, 60);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Could not generate download link." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
