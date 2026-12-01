import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "results");

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { fileId } = await context.params;
  const db = getDb();

  const row = db
    .prepare(
      `SELECT rf.*, c.partner_id
       FROM result_files rf
       JOIN cases c ON c.id = rf.case_id
       WHERE rf.id = ?`
    )
    .get(Number(fileId)) as
    | { id: number; file_name: string; stored_path: string; mime_type: string; partner_id: number }
    | undefined;

  if (!row) {
    return NextResponse.json({ error: "Không tìm thấy file kết quả" }, { status: 404 });
  }

  if (user.role === "partner" && row.partner_id !== user.id) {
    return NextResponse.json({ error: "Không có quyền tải file này" }, { status: 403 });
  }

  const fullPath = path.join(UPLOAD_DIR, row.stored_path);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "File không tồn tại trên máy chủ" }, { status: 404 });
  }

  const data = fs.readFileSync(fullPath);
  return new NextResponse(data, {
    headers: {
      "Content-Type": row.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(row.file_name)}"`,
    },
  });
}
