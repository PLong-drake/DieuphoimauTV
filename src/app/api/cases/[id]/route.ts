import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { STATUS_META, type CaseStatus } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await context.params;
  const db = getDb();

  // Support lookup by numeric id OR case_code (for barcode scanning!)
  const caseRow = db
    .prepare(
      `SELECT c.*, u.organization_name AS partner_name, u.phone AS partner_phone
       FROM cases c
       JOIN users u ON u.id = c.partner_id
       WHERE c.id = ? OR UPPER(c.case_code) = UPPER(?)`
    )
    .get(Number(id) || -1, id) as Record<string, unknown> | undefined;

  if (!caseRow) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ mẫu" }, { status: 404 });
  }

  if (user.role === "partner" && Number(caseRow.partner_id) !== user.id) {
    return NextResponse.json({ error: "Không có quyền truy cập mẫu này" }, { status: 403 });
  }

  const caseId = Number(caseRow.id);
  const tests = db.prepare("SELECT * FROM case_tests WHERE case_id = ? ORDER BY id").all(caseId);
  const events = db
    .prepare("SELECT * FROM case_events WHERE case_id = ? ORDER BY created_at DESC, id DESC")
    .all(caseId);
  const results = db
    .prepare("SELECT * FROM result_files WHERE case_id = ? ORDER BY uploaded_at DESC")
    .all(caseId);

  return NextResponse.json({
    case: { ...caseRow, tests, events, results },
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "lab") {
    return NextResponse.json({ error: "Chỉ nhân viên Lab mới có quyền cập nhật tiến trình" }, { status: 403 });
  }

  const { id } = await context.params;
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM cases WHERE id = ? OR UPPER(case_code) = UPPER(?)")
    .get(Number(id) || -1, id) as
    | { id: number; case_code: string; partner_id: number; patient_name: string; status: CaseStatus }
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy hồ sơ mẫu" }, { status: 404 });
  }

  const body = await req.json();
  const nowIso = new Date().toISOString();

  // Action 1: Toggle individual test completion
  if (body.toggleTestId) {
    const testRow = db
      .prepare("SELECT * FROM case_tests WHERE id = ? AND case_id = ?")
      .get(Number(body.toggleTestId), existing.id) as
      | { id: number; test_name: string; is_completed: number }
      | undefined;

    if (!testRow) {
      return NextResponse.json({ error: "Không tìm thấy xét nghiệm" }, { status: 404 });
    }

    const nextCompleted = testRow.is_completed ? 0 : 1;
    db.prepare("UPDATE case_tests SET is_completed = ?, completed_at = ? WHERE id = ?").run(
      nextCompleted,
      nextCompleted ? nowIso : null,
      testRow.id
    );
    db.prepare("UPDATE cases SET updated_at = ? WHERE id = ?").run(nowIso, existing.id);

    db.prepare(
      `INSERT INTO case_events (case_id, event_type, title, description, actor_name, created_at)
       VALUES (?, 'TEST_UPDATE', ?, ?, ?, ?)`
    ).run(
      existing.id,
      nextCompleted ? `Hoàn thành xét nghiệm: ${testRow.test_name}` : `Bỏ tích hoàn thành: ${testRow.test_name}`,
      null,
      user.name,
      nowIso
    );

    return NextResponse.json({ ok: true });
  }

  // Action 2: Update case status / receive sample / reject sample
  const nextStatus: CaseStatus | undefined = body.status;
  const sampleCondition = body.sample_condition as "ACCEPTABLE" | "REJECTED" | undefined;
  const rejectionReason = body.rejection_reason as string | undefined;

  if (nextStatus) {
    if (nextStatus === "RECEIVED") {
      db.prepare(
        `UPDATE cases SET status = ?, sample_condition = ?, sample_received_at = COALESCE(sample_received_at, ?), rejection_reason = NULL, updated_at = ? WHERE id = ?`
      ).run(nextStatus, sampleCondition || "ACCEPTABLE", nowIso, nowIso, existing.id);
    } else if (nextStatus === "REJECTED") {
      db.prepare(
        `UPDATE cases SET status = 'REJECTED', sample_condition = 'REJECTED', rejection_reason = ?, updated_at = ? WHERE id = ?`
      ).run(rejectionReason || "Mẫu không đạt tiêu chuẩn", nowIso, existing.id);
    } else {
      db.prepare(`UPDATE cases SET status = ?, updated_at = ? WHERE id = ?`).run(
        nextStatus,
        nowIso,
        existing.id
      );
    }

    const meta = STATUS_META[nextStatus];
    const eventTitle =
      nextStatus === "RECEIVED"
        ? "Lab xác nhận đã nhận mẫu"
        : nextStatus === "REJECTED"
        ? "Lab từ chối mẫu (Mẫu lỗi)"
        : `Cập nhật tiến trình: ${meta?.label || nextStatus}`;

    const eventDesc =
      nextStatus === "RECEIVED"
        ? "Tình trạng mẫu: Đạt chuẩn"
        : nextStatus === "REJECTED"
        ? `Lý do: ${rejectionReason || "Mẫu không đạt tiêu chuẩn"}`
        : body.note || null;

    db.prepare(
      `INSERT INTO case_events (case_id, event_type, title, description, actor_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(existing.id, nextStatus, eventTitle, eventDesc, user.name, nowIso);

    // Notify Partner when Lab receives sample, rejects sample, or completes case
    if (nextStatus === "RECEIVED" || nextStatus === "REJECTED" || nextStatus === "COMPLETED") {
      const notifTitle =
        nextStatus === "RECEIVED"
          ? `Lab đã nhận mẫu ${existing.case_code}`
          : nextStatus === "REJECTED"
          ? `Cảnh báo mẫu lỗi: ${existing.case_code}`
          : `Đã có kết quả mẫu ${existing.case_code}`;

      const notifMsg =
        nextStatus === "RECEIVED"
          ? `Mẫu của bệnh nhân ${existing.patient_name} đã được TV Lab tiếp nhận (Đạt chuẩn).`
          : nextStatus === "REJECTED"
          ? `Mẫu của bệnh nhân ${existing.patient_name} bị từ chối. Lý do: ${rejectionReason || "Không đạt chuẩn"}. Vui lòng lấy lại mẫu.`
          : `Hồ sơ mẫu của bệnh nhân ${existing.patient_name} đã hoàn thành.`;

      db.prepare(
        `INSERT INTO notifications (user_id, case_id, title, message, is_read, created_at)
         VALUES (?, ?, ?, ?, 0, ?)`
      ).run(existing.partner_id, existing.id, notifTitle, notifMsg, nowIso);
    }
  }

  return NextResponse.json({ ok: true });
}
