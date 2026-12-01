"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Send,
  Upload,
  TestTubes,
} from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import { formatVND, type TestCatalogItem, type User } from "@/lib/types";

interface ParsedCase {
  case_code: string;
  patient_name: string;
  patient_dob: string;
  patient_gender: string;
  sample_type: string;
  notes: string;
  tests: {
    test_code: string;
    test_name: string;
    tube_type: string;
    unit_price: number;
    matched: boolean;
  }[];
  total_price: number;
  tubes: string[];
}

export default function PartnerSubmitPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [catalog, setCatalog] = useState<TestCatalogItem[]>([]);
  const [tab, setTab] = useState<"manual" | "excel">("manual");

  // Manual form state
  const [caseCode, setCaseCode] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientDob, setPatientDob] = useState("");
  const [patientGender, setPatientGender] = useState("Nam");
  const [sampleType, setSampleType] = useState("Máu toàn phần");
  const [notes, setNotes] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);

  // Excel upload state
  const [excelPreview, setExcelPreview] = useState<{
    cases: ParsedCase[];
    totalCases: number;
    totalTests: number;
    grandTotal: number;
    warnings: string[];
  } | null>(null);
  const [parsing, setParsing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    async function init() {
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

      const priceRes = await fetch("/api/pricing");
      if (priceRes.ok) {
        const pData = await priceRes.json();
        setCatalog(pData.catalog || []);
      }
    }
    init();
  }, [router]);

  function toggleTest(code: string) {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  const selectedItems = catalog.filter((t) => selectedCodes.includes(t.test_code));
  const manualTotal = selectedItems.reduce((s, t) => s + t.effective_price, 0);
  const manualTubes = Array.from(new Set(selectedItems.map((t) => t.tube_type)));

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (selectedItems.length === 0) {
      setError("Vui lòng chọn ít nhất 1 xét nghiệm cho case này.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "manual",
          cases: [
            {
              case_code: caseCode.trim() || undefined,
              patient_name: patientName,
              patient_dob: patientDob,
              patient_gender: patientGender,
              sample_type: sampleType,
              notes,
              tests: selectedItems.map((t) => ({
                test_code: t.test_code,
                test_name: t.test_name,
                tube_type: t.tube_type,
              })),
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể gửi mẫu");
        return;
      }
      setSuccessMsg("Đã gửi chỉ định mẫu thành công! Đang chuyển về trang theo dõi...");
      setTimeout(() => router.push("/partner"), 1000);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExcelFile(file: File) {
    setError("");
    setParsing(true);
    setExcelPreview(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/cases/parse-excel", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Lỗi đọc file Excel");
        return;
      }
      setExcelPreview(data);
    } finally {
      setParsing(false);
    }
  }

  async function handleExcelConfirm() {
    if (!excelPreview || excelPreview.cases.length === 0) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "excel",
          cases: excelPreview.cases,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Lỗi gửi lô mẫu Excel");
        return;
      }
      setSuccessMsg(
        `Đã gửi thành công ${data.count} Case từ file Excel! Đang chuyển về trang theo dõi...`
      );
      setTimeout(() => router.push("/partner"), 1200);
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gửi chỉ định mẫu mới</h1>
          <p className="text-sm text-slate-500">
            Đơn giá tự động áp dụng theo bảng giá riêng của{" "}
            <strong className="text-sky-700">{user.organization_name}</strong>.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            onClick={() => {
              setTab("manual");
              setError("");
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === "manual"
                ? "bg-sky-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4" />
            Nhập trực tiếp trên trang
          </button>
          <button
            onClick={() => {
              setTab("excel");
              setError("");
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === "excel"
                ? "bg-sky-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Upload file Excel (Tự động tách Case)
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {successMsg}
          </div>
        )}

        {/* TAB 1: Manual Entry */}
        {tab === "manual" && (
          <form onSubmit={handleManualSubmit} className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  1. Thông tin bệnh nhân &amp; mẫu
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Họ và tên bệnh nhân *
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mã Case (để trống để tự sinh)
                    </label>
                    <input
                      type="text"
                      value={caseCode}
                      onChange={(e) => setCaseCode(e.target.value)}
                      placeholder="VD: PK-2026-205"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Năm sinh
                    </label>
                    <input
                      type="text"
                      value={patientDob}
                      onChange={(e) => setPatientDob(e.target.value)}
                      placeholder="VD: 1989"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Giới tính
                    </label>
                    <select
                      value={patientGender}
                      onChange={(e) => setPatientGender(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Loại mẫu gửi
                    </label>
                    <input
                      type="text"
                      value={sampleType}
                      onChange={(e) => setSampleType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ghi chú vận chuyển / Lâm sàng
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="VD: Gửi xe lạnh 09h00"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  2. Chọn chỉ định xét nghiệm (Giá riêng của đơn vị)
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {catalog.map((t) => {
                    const checked = selectedCodes.includes(t.test_code);
                    return (
                      <label
                        key={t.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                          checked
                            ? "border-sky-500 bg-sky-50/70"
                            : "border-slate-200 hover:border-sky-200"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTest(t.test_code)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-sky-700">
                              {t.test_code}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {formatVND(t.effective_price)}
                            </span>
                          </div>
                          <div className="text-xs font-medium text-slate-800 mt-0.5">
                            {t.test_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {t.tube_type} • Trả KQ ~{t.turnaround_hours}h
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Summary Sidebar */}
            <div className="space-y-4">
              <div className="sticky top-24 rounded-2xl border border-sky-200 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">Tóm tắt Case</h3>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Số xét nghiệm:</span>
                    <span className="font-bold text-slate-900">{selectedItems.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tổng chi phí:</span>
                    <span className="text-base font-bold text-sky-700">
                      {formatVND(manualTotal)}
                    </span>
                  </div>
                </div>

                {manualTubes.length > 0 && (
                  <div className="mt-4 rounded-xl bg-sky-50 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <TestTubes className="h-4 w-4" />
                      Gợi ý loại ống cần lấy ({manualTubes.length} ống):
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-sky-700">
                      {manualTubes.map((tube) => (
                        <li key={tube}>• {tube}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || selectedItems.length === 0}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Đang gửi mẫu..." : "Xác nhận gửi mẫu lên Lab"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* TAB 2: Excel Upload */}
        {tab === "excel" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Upload file Excel danh sách chỉ định
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Các dòng có cùng cột <strong>MaCase</strong> sẽ tự động được gom thành 1
                    Case kèm toàn bộ xét nghiệm đi kèm và áp bảng giá riêng của đơn vị.
                  </p>
                </div>
                <a
                  href="/api/cases/template"
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                >
                  <Download className="h-4 w-4" />
                  Tải file Excel mẫu (.xlsx)
                </a>
              </div>

              <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/30 p-10 text-center transition hover:border-sky-400 hover:bg-sky-50/60">
                <Upload className="h-9 w-9 text-sky-600" />
                <span className="mt-3 text-sm font-semibold text-slate-800">
                  {parsing
                    ? "Đang phân tích & tách Case từ file Excel..."
                    : "Bấm để chọn file Excel (.xlsx, .xls, .csv)"}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Cột chuẩn: MaCase, TenBenhNhan, NamSinh, GioiTinh, LoaiMau, MaXetNghiem, TenXetNghiem, GhiChu
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleExcelFile(f);
                  }}
                />
              </label>
            </div>

            {excelPreview && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Kết quả tự động tách Case: {excelPreview.totalCases} Case (
                      {excelPreview.totalTests} xét nghiệm)
                    </h3>
                    <p className="text-sm font-semibold text-sky-700">
                      Tổng chi phí dự kiến: {formatVND(excelPreview.grandTotal)}
                    </p>
                  </div>
                  <button
                    onClick={handleExcelConfirm}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {submitting
                      ? "Đang gửi lên Lab..."
                      : `Xác nhận gửi ${excelPreview.totalCases} Case`}
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  {excelPreview.cases.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-sky-700 mr-2">
                            {c.case_code || `(Tự sinh mã #${idx + 1})`}
                          </span>
                          <span className="font-bold text-slate-900">{c.patient_name}</span>
                          <span className="ml-2 text-xs text-slate-500">
                            {c.patient_gender} • NS: {c.patient_dob || "—"} • Ống:{" "}
                            {c.tubes.join(", ")}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-sky-700">
                          {formatVND(c.total_price)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {c.tests.map((t, ti) => (
                          <span
                            key={ti}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs"
                          >
                            <strong className="font-mono text-sky-700">{t.test_code}</strong>
                            <span className="text-slate-700">{t.test_name}</span>
                            <span className="font-semibold text-slate-900">
                              ({formatVND(t.unit_price)})
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
