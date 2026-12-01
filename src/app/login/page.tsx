"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Activity, Building2, FlaskConical, Lock, Mail, ArrowLeft } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Nhân viên Lab (Quản trị & Xử lý mẫu)",
    org: "Trung tâm Xét nghiệm Y khoa TV Lab",
    email: "lab@tvlab.vn",
    role: "lab",
  },
  {
    label: "Đối tác 1 (Bảng giá ưu đãi 10%)",
    org: "Phòng khám Đa khoa An Tâm",
    email: "pk.antam@partner.vn",
    role: "partner",
  },
  {
    label: "Đối tác 2 (Bảng giá ưu đãi 20%)",
    org: "Bệnh viện Đa khoa Khu Vực Tây Nam",
    email: "bv.khuvuc@partner.vn",
    role: "partner",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại");
        setLoading(false);
        return;
      }
      if (data.user.role === "lab") {
        router.push("/lab");
      } else {
        router.push("/partner");
      }
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-50 flex flex-col justify-center py-10 px-4">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-sky-600 mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại trang giới thiệu Lab
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-sky-900/5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Đăng nhập hệ thống</h1>
              <p className="text-xs text-slate-500">
                DieuphoimauTV — Cổng Đối tác &amp; Quản trị Lab
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="mt-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email tài khoản
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vd: pk.antam@partner.vn"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
            >
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-7 border-t border-slate-100 pt-5">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Đăng nhập nhanh tài khoản mẫu (mật khẩu: 123456)
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => submitLogin(acc.email, "123456")}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:border-sky-300 hover:bg-sky-50"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      acc.role === "lab"
                        ? "bg-blue-600 text-white"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {acc.role === "lab" ? (
                      <FlaskConical className="h-4 w-4" />
                    ) : (
                      <Building2 className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {acc.org}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {acc.label} • {acc.email}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
