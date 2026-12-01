import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getPartnerCatalog } from "@/lib/db";
import type { TestCatalogItem } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const db = getDb();
  const status = req.nextUrl.searchParams.get("status");
  const partnerIdParam = req.nextUrl.searchParams.get("partnerId");
  const search = req.nextUrl.searchParams.get("search")?.trim();

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (user.role === "partner") {
    where.push("c.partner_id = ?");
    params.push(user.id);
  } else if (partnerIdParam && partnerIdParam !== "ALL") {
    where.push("c.partner_id = ?");
    params.push(Number(partnerIdParam));
  }

  if (status && status !== "ALL") {
    where.push("c.status = ?");
    params.push(status);
  }

  if (search) {
    where.push("(c.case_code LIKE ? OR c.patient_name LIKE ? OR u.organization_name LIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const cases = db
    .prepare(
      `SELECT c.*,
              u.organization_name AS partner_name,
              (SELECT COUNT(*) FROM case_tests ct WHERE ct.case_id = c.id) AS test_count,
              (SELECT COUNT(*) FROM case_tests ct WHERE ct.case_id = c.id AND ct.is_completed = 1) AS completed_test_count,
              (SELECT COUNT(*) FROM result_files rf WHERE rf.case_id = c.id) AS result_count
       FROM cases c
       JOIN users u ON u.id = c.partner_id
       ${whereSql}
       ORDER BY c.created_at DESC`
    )
    .all(...params);

  return NextResponse.json({ cases });
}

interface IncomingTest {
  test_code: string;
  test_name?: string;
  tube_type?: string;
}

interface IncomingCase {
  case_code?: string;
  patient_name: string;
  patient_dob?: string;
  patient_gender?: string;
  sample_type?: string;
  notes?: string;
  tests: IncomingTest[];
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  try {
    const body = await req.json();
    const incomingCases: IncomingCase[] = Array.isArray(body.cases) ? body.cases : [body];

    if (incomingCases.length === 0) {
      return NextResponse.json({ error: "Không có dữ liệu case để tạo" }, { status: 400 });
    }

    const db = getDb();
    const partnerId = user.role === "partner" ? user.id : Number(body.partner_id || user.id);
    const catalog = getPartnerCatalog(partnerId) as unknown as TestCatalogItem[];
    const catalogByCode = new Map(catalog.map((t) => [t.test_code.toUpperCase(), t]));
    const catalogByName = new Map(catalog.map((t) => [t.test_name.toLowerCase(), t]));

    const labUsers = db.prepare("SELECT id FROM users WHERE role = 'lab'").all() as { id: number }[];
    const nowIso = new Date().toISOString();
    const datePrefix = nowIso.slice(2, 10).replace(/-/g, "");

    const insertCase = db.prepare(
      `INSERT INTO cases (case_code, partner_id, patient_name, patient_dob, patient_gender, sample_type, status, total_price, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?, ?, ?)`
    );
    const insertTest = db.prepare(
      `INSERT INTO case_tests (case_id, test_code, test_name, tube_type, unit_price, is_completed)
       VALUES (?, ?, ?, ?, ?, 0)`
    );
    const insertEvent = db.prepare(
      `INSERT INTO case_events (case_id, event_type, title, description, actor_name, created_at)
       VALUES (?, 'SUBMITTED', 'Đối tác đã gửi chỉ định mẫu', ?, ?, ?)`
    );
    const insertNotif = db.prepare(
      `INSERT INTO notifications (user_id, case_id, title, message, is_read, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    );

    const createdIds: number[] = [];

    for (let i = 0; i < incomingCases.length; i++) {
      const c = incomingCases[i];
      if (!c.patient_name?.trim() || !Array.isArray(c.tests) || c.tests.length === 0) {
        return NextResponse.json(
          { error: `Case thứ ${i + 1} thiếu tên bệnh nhân hoặc danh sách xét nghiệm` },
          { status: 400 }
        );
      }

      const resolvedTests = c.tests.map((t) => {
        const matched =
          catalogByCode.get((t.test_code || "").trim().toUpperCase()) ||
          catalogByName.get((t.test_name || "").trim().toLowerCase());
        return {
          test_code: matched?.test_code || (t.test_code || "CUSTOM").trim().toUpperCase(),
          test_name: matched?.test_name || t.test_name?.trim() || t.test_code,
          tube_type: matched?.tube_type || t.tube_type || "Ống Serum (Đỏ)",
          unit_price: matched ? matched.effective_price : 0,
        };
      });

      const totalPrice = resolvedTests.reduce((sum, t) => sum + t.unit_price, 0);

      let caseCode = c.case_code?.trim();
      if (!caseCode) {
        const rand = Math.floor(100 + Math.random() * 900);
        caseCode = `TV${datePrefix}-${rand}${i}`;
      }

      // Ensure uniqueness if case_code already exists
      const existing = db.prepare("SELECT id FROM cases WHERE case_code = ?").get(caseCode);
      if (existing) {
        caseCode = `${caseCode}-${Math.floor(10 + Math.random() * 89)}`;
      }

      const res = insertCase.run(
        caseCode,
        partnerId,
        c.patient_name.trim(),
        c.patient_dob?.trim() || "",
        c.patient_gender?.trim() || "Nam",
        c.sample_type?.trim() || "Máu toàn phần",
        totalPrice,
        c.notes?.trim() || null,
        nowIso,
        nowIso
      );
      const caseId = Number(res.lastInsertRowid);
      createdIds.push(caseId);

      for (const t of resolvedTests) {
        insertTest.run(caseId, t.test_code, t.test_name, t.tube_type, t.unit_price);
      }

      insertEvent.run(
        caseId,
        `Gồm ${resolvedTests.length} xét nghiệm (${body.source === "excel" ? "Upload Excel" : "Nhập trực tiếp"})`,
        user.name,
        nowIso
      );

      for (const lab of labUsers) {
        insertNotif.run(
          lab.id,
          caseId,
          `Mẫu mới ${caseCode} từ ${user.organization_name}`,
          `Bệnh nhân ${c.patient_name.trim()} (${resolvedTests.length} xét nghiệm) đang chờ Lab tiếp nhận.`,
          nowIso
        );
      }
    }

    return NextResponse.json({ ok: true, createdIds, count: createdIds.length }, { status: 201 });
  } catch (err) {
    console.error("Create cases error:", err);
    return NextResponse.json({ error: "Lỗi tạo hồ sơ mẫu" }, { status: 500 });
  }
}
