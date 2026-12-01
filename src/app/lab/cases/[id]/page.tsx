"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  CheckCircle2,
  Download,
  Upload,
} from "lucide-react";
import PortalNavbar from "@/components/PortalNavbar";
import {
  CASE_STEPS,
  STATUS_META,
  formatDateTime,
  formatVND,
  type CaseStatus,
  type LabCase,
  type User,
} from "@/lib/types";

export default function LabCaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [labCase, setLabCase] = useState<LabCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [toast, setToast] = useState("");

  const loadCase = useCallback(async () => {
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

      const res = await fetch(`/api/cases/${id}`);
      if (res.ok) {
        const data = await res.json();
        setLabCase(data.case);
      }
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    loadCase();
  }, [loadCase]);

  function notifyToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  async function updateStatus(status: CaseStatus, extra?: Record<string, unknown>) {
    const res = await fetch(`/api/cases/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...extra }),
    });
    if (res.ok) {
      notifyToast(`Đã cập nhật trạng thái: ${STATUS_META[status].label}`);
      setShowRejectBox(false);
      loadCase();
    }
  }

  async function toggleTest(testId: number) {
    const res = await fetch(`/api/cases/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleTestId: testId }),
    });
    if (res.ok) {
      loadCase();
    }
  }

  async function handleUploadResult(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("markCompleted", "true");
      const res = await fetch(`/api/cases/${id}/results`, {
        method: "POST",
        body: fd,
      });
      if (res.ok) {
        notifyToast("Đã upload file kết quả và gửi thông báo cho đối tác!");
        loadCase();
      }
    } finally {
      setUploading(false);
    }
  }

  if (loading || !user || !labCase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Đang tải hồ sơ mẫu...
      </div>
    );
  }

  const meta = STATUS_META[labCase.status];

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalNavbar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/lab"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-sky-600"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-mono text-xl font-bold text-sky-700">
                  {labCase.case_code}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                Bệnh nhân: <strong>{labCase.patient_name}</strong> ({labCase.patient_gender}, NS:{" "}
                {labCase.patient_dob || "—"}) • Đơn vị gửi:{" "}
                <strong className="text-sky-700">{labCase.partner_name}</strong>
              </p>
            </div>
          </div>

          <Link
            href={`/cases/${labCase.id}/barcode`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700"
          >
            <Barcode className="h-4 w-4" />
            In tem Barcode
          </Link>
        </div>

        {toast && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stepper Controls */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  1. Cập nhật tiến trình xử lý mẫu
                </h2>
                <button
                  onClick={() => setShowRejectBox((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Báo lỗi / Từ chối mẫu
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {CASE_STEPS.map((step, idx) => {
                  const isCurrent = labCase.status === step.key;
                  const isPassed =
                    labCase.status !== "REJECTED" &&
                    idx <= STATUS_META[labCase.status].stepIndex;
                  return (
                    <button
                      key={step.key}
                      onClick={() =>
                        updateStatus(
                          step.key,
                          step.key === "RECEIVED"
                            ? { sample_condition: "ACCEPTABLE" }
                            : undefined
                        )
                      }
                      className={`rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition ${
                        isCurrent
                          ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                          : isPassed
                          ? "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                          : "border-slate-200 bg-white text-slate-600 hover:border-sky-300"
                      }`}
                    >
                      <div className="text-[10px] opacity-75">Bước {idx + 1}</div>
                      <div className="mt-0.5">{step.shortLabel}</div>
                    </button>
                  );
                })}
              </div>

              {showRejectBox && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <div className="text-xs font-bold text-rose-800 mb-2">
                    Nhập lý do từ chối mẫu (sẽ báo ngay cho đối tác):
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="VD: Mẫu bị tán huyết / Vỡ ống trong quá trình vận chuyển"
                      className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs focus:outline-none"
                    />
                    <button
                      onClick={() =>
                        updateStatus("REJECTED", {
                          sample_condition: "REJECTED",
                          rejection_reason: rejectReason || "Mẫu không đạt tiêu chuẩn",
                        })
                      }
                      className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Xác nhận từ chối
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Individual Test Checklist */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  2. Tích tiến trình từng xét nghiệm ({labCase.tests?.length || 0})
                </h2>
                <span className="text-sm font-bold text-sky-700">
                  Tổng: {formatVND(labCase.total_price)}
                </span>
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {labCase.tests?.map((t) => (
                  <label
                    key={t.id}
                    className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-sky-50/40"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={Boolean(t.is_completed)}
                        onChange={() => toggleTest(t.id)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600"
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          <span className="font-mono text-xs text-sky-700 mr-1.5">
                            [{t.test_code}]
                          </span>
                          {t.test_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {t.tube_type}
                          {t.completed_at &&
                            ` • Xong lúc ${formatDateTime(t.completed_at)}`}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {formatVND(t.unit_price)}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Upload Result File */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-2">
                3. Upload file kết quả cho đối tác
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Khi upload file kết quả (PDF, hình ảnh, Excel...), hệ thống tự động chuyển
                trạng thái Case sang <strong>Đã có kết quả</strong> và gửi thông báo cho đối tác.
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-sky-200 bg-sky-50/30 p-6 text-center hover:border-sky-400">
                <Upload className="h-7 w-7 text-sky-600" />
                <span className="mt-2 text-sm font-semibold text-slate-800">
                  {uploading ? "Đang tải file lên..." : "Chọn file kết quả (PDF, PNG, JPG, XLSX)"}
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadResult(f);
                  }}
                />
              </label>

              {labCase.results && labCase.results.length > 0 && (
                <div className="mt-4 space-y-2">
                  {labCase.results.map((rf) => (
                    <div
                      key={rf.id}
                      className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-2.5"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải về
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: Audit Trail */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Lịch sử tiến trình (Audit Trail)
            </h2>
            <div className="space-y-4 border-l-2 border-sky-100 pl-4">
              {labCase.events?.map((ev) => (
                <div key={ev.id} className="text-xs">
                  <div className="font-bold text-slate-800">{ev.title}</div>
                  {ev.description && (
                    <div className="text-slate-600 mt-0.5">{ev.description}</div>
                  )}
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {ev.actor_name} • {formatDateTime(ev.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
