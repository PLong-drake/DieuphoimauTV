"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Barcode,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FlaskConical,
  ScanBarcode,
  Search,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import {
  STATUS_META,
  formatDateTime,
  formatVND,
  type LabCase,
  type User,
} from "@/lib/types";

interface PartnerOption {
  id: number;
  organization_name: string;
}

export default function LabDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [cases, setCases] = useState<LabCase[]>([]);
  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [partnerFilter, setPartnerFilter] = useState("ALL");

  // Barcode scan-to-receive state
  const [scanCode, setScanCode] = useState("");
  const [scanFeedback, setScanFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "lab") {
        router.push("/partner");
        return;
      }
      setUser(meData.user);

      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (partnerFilter !== "ALL") params.set("partnerId", partnerFilter);
      if (search.trim()) params.set("search", search.trim());

      const [casesRes, pricingRes] = await Promise.all([
        fetch(`/api/cases?${params.toString()}`),
        fetch("/api/pricing"),
      ]);

      if (casesRes.ok) {
        const cData = await casesRes.json();
        setCases(cData.cases || []);
      }
      if (pricingRes.ok) {
        const pData = await pricingRes.json();
        setPartners(pData.partners || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router, search, statusFilter, partnerFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function quickReceive(caseIdOrCode: string | number) {
    const res = await fetch(`/api/cases/${encodeURIComponent(String(caseIdOrCode))}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RECEIVED", sample_condition: "ACCEPTABLE" }),
    });
    if (res.ok) {
      loadData();
      return true;
    }
    return false;
  }

  async function handleBarcodeScan(e: React.FormEvent) {
    e.preventDefault();
    const code = scanCode.trim();
    if (!code) return;
    setScanFeedback(null);
    const ok = await quickReceive(code);
    if (ok) {
      setScanFeedback({
        type: "ok",
        text: `Đã quét & xác nhận nhận mẫu ${code} (Đạt chuẩn) — Đã gửi thông báo cho đối tác!`,
      });
      setScanCode("");
    } else {
      setScanFeedback({
        type: "err",
        text: `Không tìm thấy mã mẫu "${code}" trong hệ thống.`,
      });
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Đang tải bảng điều phối Lab...
      </div>
    );
  }

  const waitingCount = cases.filter((c) => c.status === "SUBMITTED").length;
  const activeCount = cases.filter((c) =>
    ["RECEIVED", "PROCESSING", "ANALYZING"].includes(c.status)
  ).length;
  const completedCount = cases.filter((c) => c.status === "COMPLETED").length;
  const totalRevenue = cases.reduce((s, c) => s + (c.total_price || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Bảng Điều phối Mẫu — TV Lab
            </h1>
            <p className="text-sm text-slate-500">
              Tiếp nhận mẫu đối tác, cập nhật tiến trình xét nghiệm và trả file kết quả.
            </p>
          </div>
          <a
            href={`/api/cases/export?partnerId=${partnerFilter}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-sky-300 hover:text-sky-700"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Xuất bảng kê đối soát Excel
          </a>
        </div>

        {/* Scan-to-Receive Barcode Bar */}
        <form
          onSubmit={handleBarcodeScan}
          className="mt-6 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-600 to-blue-700 p-5 text-white shadow-md"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <ScanBarcode className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold">Quét Barcode tiếp nhận nhanh</div>
                <div className="text-xs text-sky-100">
                  Dùng máy quét USB hoặc nhập Mã Case rồi bấm Enter
                </div>
              </div>
            </div>
            <div className="flex flex-1 gap-2">
              <input
                type="text"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="VD: TV261130-001"
                className="w-full rounded-xl border border-white/25 bg-white/95 px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Xác nhận nhận mẫu
              </button>
            </div>
          </div>
          {scanFeedback && (
            <div
              className={`mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                scanFeedback.type === "ok"
                  ? "bg-emerald-500/20 text-emerald-50 border border-emerald-300/40"
                  : "bg-rose-500/20 text-rose-50 border border-rose-300/40"
              }`}
            >
              {scanFeedback.text}
            </div>
          )}
        </form>

        {/* KPI Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Chờ Lab nhận mẫu", value: waitingCount, icon: Clock, color: "text-amber-600 bg-amber-50" },
            { label: "Đang xử lý / Phân tích", value: activeCount, icon: FlaskConical, color: "text-sky-600 bg-sky-50" },
            { label: "Đã hoàn thành", value: completedCount, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
            { label: "Tổng doanh thu dự kiến", value: formatVND(totalRevenue), icon: Wallet, color: "text-indigo-600 bg-indigo-50" },
          ].map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-bold text-slate-900">{kpi.value}</div>
              </div>
            );
          })}
        </div>

        {/* Filters & Table */}
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo Mã Case, Bệnh nhân hoặc Đối tác..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={partnerFilter}
                onChange={(e) => setPartnerFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="ALL">Tất cả đơn vị đối tác</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.organization_name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="SUBMITTED">Chờ Lab nhận mẫu</option>
                <option value="RECEIVED">Lab đã nhận mẫu</option>
                <option value="PROCESSING">Đang xử lý mẫu</option>
                <option value="ANALYZING">Đang phân tích</option>
                <option value="COMPLETED">Đã có kết quả</option>
                <option value="REJECTED">Mẫu lỗi / Từ chối</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã Case</th>
                  <th className="px-4 py-3">Đơn vị gửi mẫu</th>
                  <th className="px-4 py-3">Bệnh nhân</th>
                  <th className="px-4 py-3">Tiến độ XN</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày gửi</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cases.map((c) => {
                  const meta = STATUS_META[c.status] || STATUS_META.SUBMITTED;
                  return (
                    <tr key={c.id} className="hover:bg-sky-50/30">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-sky-700">
                        {c.case_code}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                        {c.partner_name}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{c.patient_name}</div>
                        <div className="text-xs text-slate-500">
                          {c.patient_gender} • NS: {c.patient_dob || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <span className="font-bold text-sky-700">
                          {c.completed_test_count || 0}
                        </span>
                        /{c.test_count || 0} XN
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDateTime(c.created_at)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {c.status === "SUBMITTED" && (
                            <button
                              onClick={() => quickReceive(c.id)}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Đã nhận mẫu
                            </button>
                          )}
                          <Link
                            href={`/cases/${c.id}/barcode`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300"
                            title="In tem Barcode"
                          >
                            <Barcode className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/lab/cases/${c.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Xử lý
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
