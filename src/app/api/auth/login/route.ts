import { NextRequest, NextResponse } from "next/server";
import { getDb, hashPassword } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import type { User } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Vui lòng nhập email và mật khẩu" }, { status: 400 });
    }

    const db = getDb();
    const row = db
      .prepare(
        "SELECT id, email, password_hash, name, role, organization_name, phone FROM users WHERE email = ?"
      )
      .get(String(email).trim().toLowerCase()) as (User & { password_hash: string }) | undefined;

    if (!row || row.password_hash !== hashPassword(String(password))) {
      return NextResponse.json({ error: "Email hoặc mật khẩu không chính xác" }, { status: 401 });
    }

    await setSessionCookie(row.id);

    const user: User = {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      organization_name: row.organization_name,
      phone: row.phone,
    };

    return NextResponse.json({ user });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Lỗi đăng nhập hệ thống" }, { status: 500 });
  }
}
