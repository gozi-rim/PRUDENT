import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { toFriendlyError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "csv",
  "xlsx",
  "docx",
  "txt",
]);

export async function POST(request: Request) {
  const context = await getCurrentUserContext();
  if (!context) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (context.profile.role !== "prudent_admin") {
    return NextResponse.json(
      { error: "Only Prudent Management can upload monitoring evidence." },
      { status: 403 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file");
  const monitoringReportId = String(formData.get("monitoring_report_id") ?? "");
  const transactionId = String(formData.get("transaction_id") ?? "");

  if (!(file instanceof File) || !monitoringReportId || !transactionId) {
    return NextResponse.json(
      { error: "File, monitoring report ID, and transaction ID are required." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 10 MB." },
      { status: 400 }
    );
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      {
        error:
          "Unsupported file type. Allowed: PDF, PNG, JPG, JPEG, WEBP, CSV, XLSX, DOCX, TXT.",
      },
      { status: 400 }
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${transactionId}/${monitoringReportId}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage
    .from("monitoring-evidence")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    console.error("Evidence upload error:", uploadError);
    return NextResponse.json(
      { error: toFriendlyError(uploadError, "Could not upload file. Please try again.") },
      { status: 500 }
    );
  }

  const supabase = admin;
  const { data: evidence, error: dbError } = await supabase
    .from("evidence_files")
    .insert({
      monitoring_report_id: monitoringReportId,
      transaction_id: transactionId,
      file_name: file.name,
      file_type: file.type || "application/octet-stream",
      file_size_bytes: file.size,
      storage_path: storagePath,
      uploaded_by: context.profile.id,
    })
    .select("*")
    .single();

  if (dbError || !evidence) {
    console.error("Evidence metadata error:", dbError);
    await admin.storage.from("monitoring-evidence").remove([storagePath]);
    return NextResponse.json(
      { error: toFriendlyError(dbError, "Could not save file details. Please try again.") },
      { status: 500 }
    );
  }

  await supabase.from("audit_logs").insert({
    entity_type: "evidence_file",
    entity_id: evidence.id,
    transaction_id: transactionId,
    action: "uploaded",
    actor_id: context.profile.id,
    actor_role: context.profile.role,
    summary: `Uploaded evidence file "${evidence.file_name}" (${Math.round(evidence.file_size_bytes / 1024)} KB).`,
    before_state: null,
    after_state: {
      file_name: evidence.file_name,
      monitoring_report_id: monitoringReportId,
    },
  });

  return NextResponse.json({ evidence }, { status: 201 });
}
