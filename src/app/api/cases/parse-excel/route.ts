import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentUser } from "@/lib/auth";
import { getPartnerCatalog } from "@/lib/db";
import type { TestCatalogItem } from "@/lib/types";

interface ParsedCasePreview {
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

function pickField(row: Record<string, unknown>, keys: string[]): string {
  for (const k of Object.keys(row)) {
    const norm = k.trim().toLowerCase().replace(/[\s_-]+/g, "");
    if (keys.includes(norm)) {
      const val = row[k];
      if (val !== undefined && val !== null) return String(val).trim();
    }
  }
  return "";
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "Vui lòng chọn file Excel (.xlsx, .xls, .csv)" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: "File Excel không có dữ liệu" }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheetName], {
      defval: "",
    });

    if (rows.length === 0) {
      return NextResponse.json({ error: "File Excel trống" }, { status: 400 });
    }

    const catalog = getPartnerCatalog(user.id) as unknown as TestCatalogItem[];
    const byCode = new Map(catalog.map((t) => [t.test_code.toUpperCase(), t]));
    const byName = new Map(catalog.map((t) => [t.test_name.toLowerCase(), t]));

    const grouped = new Map<string, ParsedCasePreview>();
    const warnings: string[] = [];

    rows.forEach((row, idx) => {
      const caseCode = pickField(row, ["macase", "caseid", "casecode", "mamau", "mabenhan"]);
      const patientName = pickField(row, ["tenbenhnhan", "hoten", "patientname", "benhnhan"]);
      const dob = pickField(row, ["namsinh", "ngaysinh", "dob"]);
      const gender = pickField(row, ["gioitinh", "gender"]) || "Nam";
      const sampleType = pickField(row, ["loaimau", "sampletype"]) || "Máu toàn phần";
      const testCode = pickField(row, ["maxetnghiem", "testcode", "maxet"]);
      const testName = pickField(row, ["tenxetnghiem", "testname", "xetnghiem", "chidinh"]);
      const notes = pickField(row, ["ghichu", "notes", "note"]);

      if (!patientName && !caseCode) return;
      if (!testCode && !testName) {
        warnings.push(`Dòng ${idx + 2}: Thiếu mã/tên xét nghiệm, đã bỏ qua.`);
        return;
      }

      const groupKey = caseCode || `${patientName}_${dob || idx}`;
      if (!grouped.has(groupKey)) {
        grouped.set(groupKey, {
          case_code: caseCode || "",
          patient_name: patientName || `Bệnh nhân (${caseCode})`,
          patient_dob: dob,
          patient_gender: gender,
          sample_type: sampleType,
          notes,
          tests: [],
          total_price: 0,
          tubes: [],
        });
      }

      const entry = grouped.get(groupKey)!;
      const matched =
        byCode.get(testCode.toUpperCase()) || byName.get(testName.toLowerCase());

      const resolvedTest = {
        test_code: matched?.test_code || (testCode || "CUSTOM").toUpperCase(),
        test_name: matched?.test_name || testName || testCode,
        tube_type: matched?.tube_type || "Ống Serum (Đỏ)",
        unit_price: matched ? matched.effective_price : 0,
        matched: Boolean(matched),
      };

      entry.tests.push(resolvedTest);
      entry.total_price += resolvedTest.unit_price;
      if (!entry.tubes.includes(resolvedTest.tube_type)) {
        entry.tubes.push(resolvedTest.tube_type);
      }
    });

    const cases = Array.from(grouped.values());
    const grandTotal = cases.reduce((s, c) => s + c.total_price, 0);

    return NextResponse.json({
      cases,
      totalCases: cases.length,
      totalTests: cases.reduce((s, c) => s + c.tests.length, 0),
      grandTotal,
      warnings,
    });
  } catch (err) {
    console.error("Parse Excel error:", err);
    return NextResponse.json({ error: "Không thể đọc file Excel. Vui lòng dùng đúng file mẫu." }, { status: 400 });
  }
}
