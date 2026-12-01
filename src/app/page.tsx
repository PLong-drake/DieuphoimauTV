import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  Barcode,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FlaskConical,
  Mail,
  MapPin,
  Microscope,
  Phone,
  ShieldCheck,
  Truck,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-slate-900">
                DieuphoimauTV
              </div>
              <div className="text-[11px] font-medium text-sky-700">
                Trung tâm Xét nghiệm Y khoa TV Lab
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#gioi-thieu" className="hover:text-sky-600">
              Giới thiệu Lab
            </a>
            <a href="#quy-trinh" className="hover:text-sky-600">
              Quy trình gửi mẫu
            </a>
            <a href="#dich-vu" className="hover:text-sky-600">
              Danh mục xét nghiệm
            </a>
            <a href="#lien-he" className="hover:text-sky-600">
              Liên hệ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Đăng nhập Cổng Đối tác / Lab
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="gioi-thieu"
        className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white pt-16 pb-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-700">
                <ShieldCheck className="h-4 w-4" />
                Đạt chuẩn chất lượng ISO 15189:2022
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-[1.15]">
                Hệ thống Điều phối &amp;{" "}
                <span className="text-sky-600">Theo dõi Mẫu Xét nghiệm</span>{" "}
                trực tuyến
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                Nền tảng kết nối trực tiếp giữa <strong>TV Lab</strong> và các
                phòng khám, bệnh viện đối tác trên toàn quốc. Gửi chỉ định nhanh
                bằng biểu mẫu hoặc file Excel tự động tách Case, in tem Barcode
                Code 128, theo dõi tiến trình từng xét nghiệm và nhận kết quả
                online tức thì.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-700"
                >
                  Truy cập Cổng Điều phối
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#quy-trinh"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50/50"
                >
                  Xem quy trình gửi mẫu
                </a>
              </div>

              {/* Key Metrics */}
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-100 pt-8">
                <div>
                  <div className="text-2xl font-bold text-sky-700">250+</div>
                  <div className="text-xs text-slate-500">
                    Đơn vị phòng khám, bệnh viện đối tác
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-sky-700">2–24h</div>
                  <div className="text-xs text-slate-500">
                    Thời gian trả kết quả trực tuyến
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-sky-700">99.9%</div>
                  <div className="text-xs text-slate-500">
                    Độ chính xác định danh Barcode
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual Card */}
            <div className="relative">
              <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xl shadow-sky-900/5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Theo dõi hành trình mẫu thời gian thực
                      </div>
                      <div className="text-xs text-slate-500">
                        Mã Case: TV261130-002 • Bệnh nhân: Trần Quốc Bảo
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 border border-sky-200">
                    Đang phân tích
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {[
                    {
                      step: "1. Đối tác gửi chỉ định (Excel / Nhập tay)",
                      time: "08:15",
                      done: true,
                    },
                    {
                      step: "2. TV Lab quét Barcode xác nhận đã nhận mẫu (Đạt chuẩn)",
                      time: "10:05",
                      done: true,
                    },
                    {
                      step: "3. Đang chạy phân tích (Hoàn thành 1/2 xét nghiệm)",
                      time: "12:30",
                      done: true,
                    },
                    {
                      step: "4. Duyệt & Upload file kết quả PDF cho đối tác",
                      time: "Dự kiến 15:00",
                      done: false,
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between rounded-xl border p-3.5 ${
                        item.done
                          ? "border-sky-100 bg-sky-50/50"
                          : "border-slate-100 bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2
                          className={`h-5 w-5 shrink-0 ${
                            item.done ? "text-sky-600" : "text-slate-300"
                          }`}
                        />
                        <span
                          className={`text-sm font-medium ${
                            item.done ? "text-slate-800" : "text-slate-500"
                          }`}
                        >
                          {item.step}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Workflow */}
      <section id="quy-trinh" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Quy trình điều phối mẫu từ xa chuẩn quốc tế
            </h2>
            <p className="mt-3 text-slate-600">
              Tối ưu hóa toàn bộ vòng đời mẫu từ lúc lấy mẫu tại phòng khám đến
              khi trả kết quả về tay bác sĩ.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FileSpreadsheet,
                title: "1. Gửi chỉ định & Excel",
                desc: "Nhập trực tiếp hoặc upload file Excel hàng loạt. Hệ thống tự động tách từng Case, áp bảng giá riêng theo tài khoản đối tác.",
              },
              {
                icon: Barcode,
                title: "2. In tem Barcode Code 128",
                desc: "Tự động phân loại ống mẫu (EDTA, Serum, NaF...) và in tem mã vạch chuẩn y tế dán trực tiếp lên ống nghiệm.",
              },
              {
                icon: Truck,
                title: "3. Lab quét nhận mẫu",
                desc: "Khi mẫu tới Lab, KTV quét Barcode xác nhận đã nhận mẫu & kiểm tra chất lượng, tự động gửi thông báo cho đối tác.",
              },
              {
                icon: Clock,
                title: "4. Theo dõi & Nhận KQ",
                desc: "Theo dõi tiến trình tích từng xét nghiệm theo thời gian thực. Tải file kết quả PDF và xuất bảng kê đối soát công nợ cuối tháng.",
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:border-sky-200 hover:shadow-md"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lab Services */}
      <section id="dich-vu" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Chuyên khoa Xét nghiệm tại TV Lab
              </h2>
              <p className="mt-2 text-slate-600">
                Hệ thống máy phân tích tự động hoàn toàn từ Roche, Abbott, Sysmex.
              </p>
            </div>
            <Link
              href="/login"
              className="text-sm font-semibold text-sky-600 hover:text-sky-700"
            >
              Đăng nhập xem bảng giá đối tác →
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Huyết học & Đông máu",
                items: "Công thức máu, HbA1c, Nhóm máu, Đông cầm máu cơ bản & chuyên sâu.",
              },
              {
                title: "Sinh hóa lâm sàng",
                items: "Chức năng gan, thận, bộ mỡ máu, đường huyết, điện giải đồ, men tim.",
              },
              {
                title: "Miễn dịch & Nội tiết",
                items: "Tuyến giáp (TSH, FT3, FT4), Viêm gan B/C, Dấu ấn ung thư, Hormone sinh sản.",
              },
              {
                title: "Sinh học phân tử (PCR)",
                items: "Định lượng HBV-DNA, HCV-RNA, HPV Genotype, Xét nghiệm gen chuyên sâu.",
              },
            ].map((s, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-100 bg-sky-50/30 p-6"
              >
                <div className="flex items-center gap-2 text-sky-700 font-bold">
                  <Microscope className="h-5 w-5" />
                  {s.title}
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {s.items}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer / Contact */}
      <footer id="lien-he" className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2.5 text-white">
                <Activity className="h-6 w-6 text-sky-400" />
                <span className="text-lg font-bold">DieuphoimauTV — TV Lab</span>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                Trung tâm Xét nghiệm Y khoa &amp; Điều phối mẫu đối tác chuẩn ISO
                15189. Chính xác – Minh bạch – Tốc độ.
              </p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="font-semibold text-white">Thông tin liên hệ</div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-sky-400" /> Hotline điều phối mẫu: 1900 6868
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sky-400" /> dieuphoimau@tvlab.vn
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sky-400" /> Tòa nhà Y khoa TV Lab, TP. Hồ Chí Minh
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="font-semibold text-white">Chứng nhận &amp; Hỗ trợ</div>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-sky-400" /> ISO 15189:2022 • Ngoại kiểm CAP
              </div>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="inline-block rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  Đăng nhập hệ thống
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            © 2026 Trung tâm Xét nghiệm Y khoa TV Lab (DieuphoimauTV). All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
