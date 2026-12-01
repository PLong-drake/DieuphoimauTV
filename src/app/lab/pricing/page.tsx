"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Save, Tag, Percent } from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import { formatVND, type TestCatalogItem, type User } from "@/lib/types";

interface PartnerOption {
  id: number;
  organization_name: string;
  email: string;
}

export default function LabPricingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<TestCatalogItem[]>([]);
  const [draftPrices, setDraftPrices] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function loadPartnerPricing(partnerId?: number) {
    const url = partnerId ? `/api/pricing?partnerId=${partnerId}` : "/api/pricing";
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    setPartners(data.partners || []);
    setSelectedPartnerId(data.selectedPartnerId || null);
    const items: TestCatalogItem[] = data.catalog || [];
    setCatalog(items);
    const map: Record<number, string> = {};
    for (const item of items) {
      map[item.id] =
        item.custom_price !== null && item.custom_price !== undefined
          ? String(item.custom_price)
          : "";
    }
    setDraftPrices(map);
  }

  useEffect(() => {
    async function init() {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "lab") {
        router.push("/partner/pricing");
        return;
      }
      setUser(meData.user);
      loadPartnerPricing();
    }
    init();
  }, [router]);

  function applyDiscountPercent(pct: number) {
    const next: Record<number, string> = {};
    for (const item of catalog) {
      const discounted = Math.round((item.base_price * (1 - pct / 100)) / 1000) * 1000;
      next[item.id] = String(discounted);
    }
    setDraftPrices(next);
  }

  async function handleSave() {
    if (!selectedPartnerId) return;
    setSaving(true);
    setSavedMsg("");
    try {
      const prices = catalog.map((item) => ({
        test_id: item.id,
        custom_price: draftPrices[item.id]?.trim() === "" ? null : Number(draftPrices[item.id]),
      }));
      const res = await fetch("/api/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partnerId: selectedPartnerId, prices }),
      });
      if (res.ok) {
        setSavedMsg("Đã lưu bảng giá riêng cho đối tác thành công!");
        setTimeout(() => setSavedMsg(""), 3000);
        loadPartnerPricing(selectedPartnerId);
      }
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Quản lý Bảng giá riêng theo Đối tác
              </h1>
              <p className="text-sm text-slate-500">
                Mỗi tài khoản đơn vị gửi mẫu sẽ tự động áp dụng mức giá cấu hình tại đây.
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Đang lưu..." : "Lưu bảng giá"}
          </button>
        </div>

        {savedMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}

        {/* Partner Selector + Quick Discount */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-slate-700">Chọn đơn vị đối tác:</label>
            <select
              value={selectedPartnerId || ""}
              onChange={(e) => loadPartnerPricing(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-sky-700 focus:border-sky-500 focus:outline-none"
            >
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.organization_name} ({p.email})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Percent className="h-3.5 w-3.5" /> Áp nhanh:
            </span>
            {[10, 15, 20].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => applyDiscountPercent(pct)}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
              >
                Giảm {pct}%
              </button>
            ))}
          </div>
        </div>

        {/* Pricing Table */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã XN</th>
                <th className="px-4 py-3">Tên xét nghiệm</th>
                <th className="px-4 py-3">Loại ống</th>
                <th className="px-4 py-3 text-right">Giá niêm yết</th>
                <th className="px-4 py-3 text-right">Giá riêng cho đối tác (VNĐ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.map((item) => (
                <tr key={item.id} className="hover:bg-sky-50/30">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-sky-700">
                    {item.test_code}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{item.test_name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{item.tube_type}</td>
                  <td className="px-4 py-3 text-right text-xs text-slate-500">
                    {formatVND(item.base_price)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      value={draftPrices[item.id] ?? ""}
                      onChange={(e) =>
                        setDraftPrices((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder={String(item.base_price)}
                      className="w-36 rounded-lg border border-slate-200 px-3 py-1.5 text-right text-sm font-semibold text-sky-700 focus:border-sky-500 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
