"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  FilePlus2,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Tag,
  CheckCheck,
} from "lucide-react";
import type { NotificationItem, User } from "@/lib/types";
import { formatDateTime } from "@/lib/types";

interface Props {
  user: User;
}

export default function PortalNavbar({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [openNotif, setOpenNotif] = useState(false);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  async function loadNotifs() {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifs(data.notifications || []);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadNotifs();
    const timer = setInterval(loadNotifs, 15000);
    return () => clearInterval(timer);
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", body: JSON.stringify({}) });
    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navLinks =
    user.role === "partner"
      ? [
          { href: "/partner", label: "Theo dõi mẫu", icon: LayoutDashboard },
          { href: "/partner/submit", label: "Gửi mẫu mới", icon: FilePlus2 },
          { href: "/partner/pricing", label: "Bảng giá riêng", icon: Tag },
        ]
      : [
          { href: "/lab", label: "Điều phối mẫu", icon: FlaskConical },
          { href: "/lab/pricing", label: "Bảng giá đối tác", icon: Tag },
        ];

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight text-slate-900">
                DieuphoimauTV
              </div>
              <div className="text-[11px] font-medium text-sky-700">
                {user.role === "lab" ? "Cổng Quản trị Lab" : "Cổng Đối tác Gửi mẫu"}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-sky-50 text-sky-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setOpenNotif((v) => !v)}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-sky-600"
              title="Thông báo"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {openNotif && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-900">Thông báo</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Đánh dấu đã đọc
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {notifs.length === 0 ? (
                    <div className="p-4 text-center text-sm text-slate-500">
                      Chưa có thông báo nào.
                    </div>
                  ) : (
                    notifs.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 text-sm ${
                          n.is_read ? "bg-white" : "bg-sky-50/60"
                        }`}
                      >
                        <div className="font-semibold text-slate-800">{n.title}</div>
                        <div className="mt-0.5 text-xs text-slate-600">{n.message}</div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {formatDateTime(n.created_at)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User info */}
          <div className="hidden text-right sm:block">
            <div className="text-xs font-semibold text-slate-800">{user.organization_name}</div>
            <div className="text-[11px] text-slate-500">{user.name}</div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}
