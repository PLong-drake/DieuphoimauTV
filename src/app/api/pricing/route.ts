import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getPartnerCatalog } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const db = getDb();

  if (user.role === "partner") {
    const catalog = getPartnerCatalog(user.id);
    return NextResponse.json({ catalog, partner: user });
  }

  // Lab role: can view all partners and query pricing for a specific partnerId
  const partners = db
    .prepare(
      "SELECT id, email, name, organization_name, phone FROM users WHERE role = 'partner' ORDER BY organization_name"
    )
    .all() as { id: number; email: string; name: string; organization_name: string; phone: string }[];

  const partnerIdParam = req.nextUrl.searchParams.get("partnerId");
  const targetPartnerId = partnerIdParam ? Number(partnerIdParam) : partners[0]?.id;
  const catalog = targetPartnerId ? getPartnerCatalog(targetPartnerId) : [];

  return NextResponse.json({ partners, selectedPartnerId: targetPartnerId, catalog });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "lab") {
    return NextResponse.json({ error: "Chỉ nhân viên Lab mới có quyền cập nhật bảng giá" }, { status: 403 });
  }

  try {
    const { partnerId, prices } = (await req.json()) as {
      partnerId: number;
      prices: { test_id: number; custom_price: number | null }[];
    };

    if (!partnerId || !Array.isArray(prices)) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }

    const db = getDb();
    const upsert = db.prepare(
      `INSERT INTO partner_prices (partner_id, test_id, custom_price)
       VALUES (?, ?, ?)
       ON CONFLICT(partner_id, test_id) DO UPDATE SET custom_price = excluded.custom_price`
    );
    const remove = db.prepare(
      `DELETE FROM partner_prices WHERE partner_id = ? AND test_id = ?`
    );

    for (const item of prices) {
      if (item.custom_price === null || item.custom_price === undefined || Number.isNaN(Number(item.custom_price))) {
        remove.run(partnerId, item.test_id);
      } else {
        upsert.run(partnerId, item.test_id, Math.max(0, Math.round(Number(item.custom_price))));
      }
    }

    const catalog = getPartnerCatalog(partnerId);
    return NextResponse.json({ ok: true, catalog });
  } catch (err) {
    console.error("Update pricing error:", err);
    return NextResponse.json({ error: "Lỗi cập nhật bảng giá" }, { status: 500 });
  }
}
