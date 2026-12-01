import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { STATUS_META, type CaseStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const db = getDb();
  const partnerIdParam = req.nextUrl.searchParams.get("partnerId");

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (user.role === "partner") {
    where.push("c.partner_id = ?");
    params.push(user.id);
  } else if (partnerIdParam && partnerIdParam !== "ALL") {
    where.push("c.partner_id = ?");
    params.push(Number(partnerIdParam));
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT c.case_code, u.organization_name AS partner_name, c.patient_name, c.patient_dob,
              c.status, c.created_at, ct.test_code, ct.test_name, ct.unit_price
       FROM cases c
       JOIN users u ON u.id = c.partner_id
       JOIN case_tests ct ON ct.case_id = c.id
       ${whereSql}
       ORDER BY c.created_at DESC, c.case_code`
    )
    .all(...params) as {
    case_code: string;
    partner_name: string;
    patient_name: string;
    patient_dob: string;
    status: CaseStatus;
    created_at: string;
    test_code: string;
    test_name: string;
    unit_price: number;
  }[];

  const exportData = rows.map((r, idx) => ({
    STT: idx + 1,
    "Mã Case": r.case_code,
    "Đơn vị gửi mẫu": r.partner_name,
    "Bệnh nhân": r.patient_name,
    "Năm sinh": r.patient_dob,
    "Mã XN": r.test_code,
    "Tên xét nghiệm": r.test_name,
    "Đơn giá (VNĐ)": r.unit_price,
    "Trạng thái": STATUS_META[r.status]?.label || r.status,
    "Ngày gửi": new Date(r.created_at).toLocaleString("vi-VN"),
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "BangKeDoiSoat");
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Bang_Ke_Doi_Soat_TVLab.xlsx"',
    },
  });
}
