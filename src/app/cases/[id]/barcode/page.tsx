"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import BarcodeSvg from "@/components/BarcodeSvg";
import { formatDateTime, type LabCase } from "@/lib/types";

export default function CaseBarcodePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [labCase, setLabCase] = useState<LabCase | null>(null);
  const [labelSize, setLabelSize] = useState<"50x30" | "40x25" | "a4">("50x30");

  useEffect(() => {
    fetch(`/api/cases/${id}`)
      .then((r) => r.json())
      .then((d) => setLabCase(d.case || null));
  }, [id]);

  if (!labCase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Đang tải tem Barcode...
      </div>
    );
  }

  // Automatically group tests by tube_type so each tube gets its own barcode label!
  const tubeGroups = new Map<string, string[]>();
  for (const t of labCase.tests || []) {
    const tube = t.tube_type || "Ống mẫu chung";
    if (!tubeGroups.has(tube)) tubeGroups.set(tube, []);
    tubeGroups.get(tube)!.push(t.test_code);
  }
  const labels = Array.from(tubeGroups.entries());

  const cardSizeClass =
    labelSize === "50x30"
      ? "w-[240px]"
      : labelSize === "40x25"
      ? "w-[200px]"
      : "w-[260px]";

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="no-print mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="javascript:history.back()"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:text-sky-600"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-slate-900">
              In tem Barcode chuẩn Code 128 — {labCase.case_code}
            </h1>
            <p className="text-xs text-slate-500">
              Hệ thống tự động tách thành <strong>{labels.length} tem</strong> tương ứng theo loại ống mẫu.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={labelSize}
            onChange={(e) => setLabelSize(e.target.value as "50x30" | "40x25" | "a4")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="50x30">Tem nhiệt 50×30mm</option>
            <option value="40x25">Tem nhiệt 40×25mm</option>
            <option value="a4">In nhiều tem khổ A4</option>
          </select>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            <Printer className="h-4 w-4" />
            In tem ngay
          </button>
        </div>
      </div>

      {/* Printable Labels Grid */}
      <div className="mx-auto flex max-w-4xl flex-wrap gap-4 justify-center print:justify-start">
        {labels.map(([tubeType, testCodes], idx) => (
          <div
            key={idx}
            className={`${cardSizeClass} rounded-xl border border-slate-300 bg-white p-3 text-slate-900 shadow-xs print:rounded-none print:border-slate-400 print:shadow-none`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-tight text-slate-700">
              <span className="truncate max-w-[140px]">{labCase.partner_name}</span>
              <span>
                Ống {idx + 1}/{labels.length}
              </span>
            </div>
            <div className="mt-0.5 text-xs font-extrabold uppercase text-slate-950 truncate">
              {labCase.patient_name}
            </div>
            <div className="text-[10px] text-slate-600">
              {labCase.patient_gender} • NS: {labCase.patient_dob || "—"} •{" "}
              {formatDateTime(labCase.created_at).split(" ")[0]}
            </div>

            <div className="my-1.5 flex justify-center">
              <BarcodeSvg value={labCase.case_code} height={36} width={1.4} fontSize={11} />
            </div>

            <div className="border-t border-slate-200 pt-1 text-[10px]">
              <div className="font-bold text-sky-800">{tubeType}</div>
              <div className="font-mono text-[9px] text-slate-700 truncate">
                XN: {testCodes.join(", ")}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
