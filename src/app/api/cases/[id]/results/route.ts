import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "results");

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "lab") {
    return NextResponse.json({ error: "Chỉ nhân viên Lab mới có quyền upload kết quả" }, { status: 403 });
  }

  const { id } = await context.params;
  const db = getDb();

  const existing = db
    .prepare("SELECT id, case_code, partner_id, patient_name FROM cases WHERE id = ?")
    .get(Number(id)) as
    | { id: number; case_code: string; partner_id: number; patient_name: string }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ mẫu" }, { status: 404 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const markCompleted = formData.get("markCompleted") !== "false";

    if (!file) {
      return NextResponse.json({ error: "Vui lòng chọn file kết quả" }, { status: 400 });
    }

    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storedName = `${existing.case_code}_${Date.now()}_${safeName}`;
    const storedPath = path.join(UPLOAD_DIR, storedName);

    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(storedPath, bytes);

    const nowIso = new Date().toISOString();

    const insertRes = db
      .prepare(
        `INSERT INTO result_files (case_id, file_name, stored_path, mime_type, file_size, uploaded_by, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        existing.id,
        file.name,
        storedName,
        file.type || "application/octet-stream",
        bytes.length,
        user.name,
        nowIso
      );

    if (markCompleted) {
      db.prepare("UPDATE cases SET status = 'COMPLETED', updated_at = ? WHERE id = ?").run(
        nowIso,
        existing.id
      );
      db.prepare(
        "UPDATE case_tests SET is_completed = 1, completed_at = COALESCE(completed_at, ?) WHERE case_id = ?"
      ).run(nowIso, existing.id);
    } else {
      db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(nowIso, existing.id);
    }

    db.prepare(
      `INSERT INTO case_events (case_id, event_type, title, description, actor_name, created_at)
       VALUES (?, 'RESULT_UPLOADED', 'Lab đã trả file kết quả', ?, ?, ?)`
    ).run(existing.id, `Tệp kết quả: ${file.name}`, user.name, nowIso);

    db.prepare(
      `INSERT INTO notifications (user_id, case_id, title, message, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(
      existing.partner_id,
      existing.id,
      `Đã có kết quả mẫu ${existing.case_code}`,
      `TV Lab vừa upload file kết quả (${file.name}) cho bệnh nhân ${existing.patient_name}. Bạn có thể tải về ngay.`,
      nowIso
    );

    return NextResponse.json({
      ok: true,
      fileId: Number(insertRes.lastInsertRowid),
      fileName: file.name,
    });
  } catch (err) {
    console.error("Upload result error:", err);
    return NextResponse.json({ error: "Lỗi upload file kết quả" }, { status: 500 });
  }
}
