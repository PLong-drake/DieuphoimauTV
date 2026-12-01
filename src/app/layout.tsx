import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DieuphoimauTV — Trung tâm Xét nghiệm Y khoa & Điều phối Mẫu",
  description:
    "Hệ thống điều phối mẫu xét nghiệm từ xa dành cho đối tác phòng khám, bệnh viện và trung tâm xét nghiệm y khoa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
