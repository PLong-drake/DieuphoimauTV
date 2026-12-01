"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import { formatVND, type TestCatalogItem, type User } from "@/lib/types";

export default function PartnerPricingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [catalog, setCatalog] = useState<TestCatalogItem[]>([]);

  useEffect(() => {
    async function load() {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "partner") {
        router.push("/lab/pricing");
        return;
      }
      setUser(meData.user);

      const res = await fetch("/api/pricing");
      if (res.ok) {
        const data = await res.json();
        setCatalog(data.catalog || []);
      }
    }
    load();
  }, [router]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Bảng giá xét nghiệm riêng
            </h1>
            <p className="text-sm text-slate-500">
              Áp dụng riêng cho tài khoản:{" "}
              <strong className="text-sky-700">{user.organization_name}</strong>
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã XN</th>
                <th className="px-4 py-3">Tên xét nghiệm</th>
                <th className="px-4 py-3">Chuyên khoa</th>
                <th className="px-4 py-3">Loại ống</th>
                <th className="px-4 py-3">Thời gian trả</th>
                <th className="px-4 py-3 text-right">Giá niêm yết</th>
                <th className="px-4 py-3 text-right">Giá riêng đơn vị</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.map((t) => {
                const hasDiscount =
                  t.custom_price !== null &&
                  t.custom_price !== undefined &&
                  t.custom_price < t.base_price;
                return (
                  <tr key={t.id} className="hover:bg-sky-50/30">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-sky-700">
                      {t.test_code}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{t.test_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.category}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.tube_type}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      ~{t.turnaround_hours} giờ
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-400">
                      {hasDiscount ? (
                        <span className="line-through">{formatVND(t.base_price)}</span>
                      ) : (
                        formatVND(t.base_price)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-sky-700">
                      {formatVND(t.effective_price)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
