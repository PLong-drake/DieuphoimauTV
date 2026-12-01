"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Barcode,
  CheckCircle2,
  Clock,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FlaskConical,
  Search,
  Eye,
  X,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import {
  CASE_STEPS,
  STATUS_META,
  formatDateTime,
  formatVND,
  type LabCase,
  type User,
} from "@/lib/types";

export default function PartnerDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [cases, setCases] = useState<LabCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedCase, setSelectedCase] = useState<LabCase | null>(null);

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      if (meData.user.role !== "partner") {
        router.push("/lab");
        return;
      }
      setUser(meData.user);

      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const casesRes = await fetch(`/api/cases?${params.toString()}`);
      if (casesRes.ok) {
        const cData = await casesRes.json();
        setCases(cData.cases || []);
      }
    } finally {
      setLoading(false);
    }
  }, [router, search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function openCaseDetail(caseId: number) {
    const res = await fetch(`/api/cases/${caseId}`);
    if (res.ok) {
      const data = await res.json();
      setSelectedCase(data.case);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Đang tải dữ liệu đối tác...
      </div>
    );
  }

  const totalCases = cases.length;
  const waitingCount = cases.filter((c) => c.status === "SUBMITTED").length;
  const inProgressCount = cases.filter((c) =>
    ["RECEIVED", "PROCESSING", "ANALYZING"].includes(c.status)
  ).length;
  const completedCount = cases.filter((c) => c.status === "COMPLETED").length;
  const totalAmount = cases.reduce((s, c) => s + (c.total_price || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Theo dõi mẫu xét nghiệm
            </h1>
            <p className="text-sm text-slate-500">
              Đơn vị: <strong className="text-sky-700">{user.organization_name}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/api/cases/export"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-sky-300 hover:text-sky-700"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Xuất bảng kê Excel
            </a>
            <Link
              href="/partner/submit"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700"
            >
              <FilePlus2 className="h-4 w-4" />
              Gửi mẫu mới / Upload Excel
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Tổng số Case", value: totalCases, icon: FlaskConical, color: "text-sky-600 bg-sky-50" },
            { label: "Chờ Lab nhận", value: waitingCount, icon: Clock, color: "text-amber-600 bg-amber-50" },
            { label: "Đang xử lý / PT", value: inProgressCount, icon: FlaskConical, color: "text-blue-600 bg-blue-50" },
            { label: "Đã có kết quả", value: completedCount, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
            { label: "Tổng chi phí (giá riêng)", value: formatVND(totalAmount), icon: Wallet, color: "text-indigo-600 bg-indigo-50" },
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

        {/* Filter & Table */}
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo Mã Case hoặc Tên bệnh nhân..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-sky-500 focus:outline-none"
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

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã Case</th>
                  <th className="px-4 py-3">Bệnh nhân</th>
                  <th className="px-4 py-3">Xét nghiệm</th>
                  <th className="px-4 py-3">Chi phí (giá riêng)</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày gửi</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Chưa có hồ sơ mẫu nào. Hãy bấm <strong>Gửi mẫu mới</strong> để bắt đầu.
                    </td>
                  </tr>
                ) : (
                  cases.map((c) => {
                    const meta = STATUS_META[c.status] || STATUS_META.SUBMITTED;
                    return (
                      <tr key={c.id} className="hover:bg-sky-50/30">
                        <td className="px-4 py-3.5 font-mono text-xs font-bold text-sky-700">
                          {c.case_code}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-900">{c.patient_name}</div>
                          <div className="text-xs text-slate-500">
                            {c.patient_gender} • NS: {c.patient_dob || "—"}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          <span className="font-semibold">{c.completed_test_count || 0}</span> /{" "}
                          {c.test_count || 0} XN hoàn thành
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                          {formatVND(c.total_price)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatDateTime(c.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/cases/${c.id}/barcode`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-300 hover:text-sky-700"
                              title="In tem Barcode"
                            >
                              <Barcode className="h-3.5 w-3.5" />
                              Tem
                            </Link>
                            <button
                              onClick={() => openCaseDetail(c.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Chi tiết
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Case Detail Modal */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-sky-700">
                    {selectedCase.case_code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_META[selectedCase.status].badgeClass
                    }`}
                  >
                    {STATUS_META[selectedCase.status].label}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {selectedCase.patient_name} ({selectedCase.patient_gender}, NS:{" "}
                  {selectedCase.patient_dob || "—"})
                </h2>
              </div>
              <button
                onClick={() => setSelectedCase(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedCase.status === "REJECTED" && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <div className="font-bold">Mẫu bị từ chối bởi Lab</div>
                  <div className="text-xs mt-0.5">
                    Lý do: {selectedCase.rejection_reason || "Mẫu không đạt tiêu chuẩn"}
                  </div>
                </div>
              </div>
            )}

            {/* 5-step Progress Bar */}
            {selectedCase.status !== "REJECTED" && (
              <div className="mt-5">
                <div className="grid grid-cols-5 gap-2">
                  {CASE_STEPS.map((step, idx) => {
                    const currentIdx = STATUS_META[selectedCase.status].stepIndex;
                    const done = idx <= currentIdx;
                    return (
                      <div key={step.key} className="text-center">
                        <div
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            done
                              ? "bg-sky-600 text-white"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div
                          className={`mt-1.5 text-[11px] font-medium ${
                            done ? "text-sky-700" : "text-slate-400"
                          }`}
                        >
                          {step.shortLabel}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tests list */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Danh sách xét nghiệm ({selectedCase.tests?.length || 0})
                </h3>
                <span className="text-sm font-bold text-sky-700">
                  Tổng: {formatVND(selectedCase.total_price)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {selectedCase.tests?.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          t.is_completed ? "text-emerald-600" : "text-slate-300"
                        }`}
                      />
                      <div>
                        <span className="font-mono text-xs font-semibold text-sky-700 mr-1.5">
                          [{t.test_code}]
                        </span>
                        <span className="font-medium text-slate-800">{t.test_name}</span>
                        <div className="text-[11px] text-slate-500">{t.tube_type}</div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {formatVND(t.unit_price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Result Files */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                File kết quả từ Lab ({selectedCase.results?.length || 0})
              </h3>
              {!selectedCase.results || selectedCase.results.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                  Chưa có file kết quả. Khi Lab upload kết quả, bạn sẽ nhận được thông báo và tải về tại đây.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedCase.results.map((rf) => (
                    <div
                      key={rf.id}
                      className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {rf.file_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Upload bởi {rf.uploaded_by} • {formatDateTime(rf.uploaded_at)}
                        </div>
                      </div>
                      <a
                        href={`/api/results/${rf.id}/download`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải kết quả
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Lịch sử tiến trình (Audit Trail)
              </h3>
              <div className="space-y-2.5 border-l-2 border-sky-100 pl-4">
                {selectedCase.events?.map((ev) => (
                  <div key={ev.id} className="relative text-xs">
                    <div className="font-semibold text-slate-800">{ev.title}</div>
                    {ev.description && (
                      <div className="text-slate-600">{ev.description}</div>
                    )}
                    <div className="text-[11px] text-slate-400">
                      {ev.actor_name} • {formatDateTime(ev.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
