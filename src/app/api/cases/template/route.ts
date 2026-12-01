import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

export async function GET() {
  const sampleRows = [
    {
      MaCase: "PK-2026-101",
      TenBenhNhan: "Nguyễn Văn An",
      NamSinh: "1985",
      GioiTinh: "Nam",
      LoaiMau: "Máu toàn phần",
      MaXetNghiem: "CBC",
      TenXetNghiem: "Tổng phân tích tế bào máu (Công thức máu)",
      GhiChu: "Gửi xe lạnh sáng",
    },
    {
      MaCase: "PK-2026-101",
      TenBenhNhan: "Nguyễn Văn An",
      NamSinh: "1985",
      GioiTinh: "Nam",
      LoaiMau: "Máu toàn phần",
      MaXetNghiem: "LIPID",
      TenXetNghiem: "Bộ mỡ máu (Cholesterol, Triglycerid, HDL, LDL)",
      GhiChu: "Gửi xe lạnh sáng",
    },
    {
      MaCase: "PK-2026-101",
      TenBenhNhan: "Nguyễn Văn An",
      NamSinh: "1985",
      GioiTinh: "Nam",
      LoaiMau: "Máu toàn phần",
      MaXetNghiem: "GLU",
      TenXetNghiem: "Định lượng Glucose máu",
      GhiChu: "Gửi xe lạnh sáng",
    },
    {
      MaCase: "PK-2026-102",
      TenBenhNhan: "Trần Thị Bích Ngọc",
      NamSinh: "1991",
      GioiTinh: "Nữ",
      LoaiMau: "Huyết thanh",
      MaXetNghiem: "TSH",
      TenXetNghiem: "Định lượng TSH (Tuyến giáp)",
      GhiChu: "Ưu tiên",
    },
    {
      MaCase: "PK-2026-102",
      TenBenhNhan: "Trần Thị Bích Ngọc",
      NamSinh: "1991",
      GioiTinh: "Nữ",
      LoaiMau: "Huyết thanh",
      MaXetNghiem: "FT4",
      TenXetNghiem: "Định lượng FT4 (Tuyến giáp)",
      GhiChu: "Ưu tiên",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "GuiMau");
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Mau_Gui_Chi_Dinh_TVLab.xlsx"',
    },
  });
}
