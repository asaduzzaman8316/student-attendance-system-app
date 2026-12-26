"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserPlus,
  CalendarCheck2,
  ScanLine,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  MapPin,
} from "lucide-react";
import type { SchoolInfo } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/dashboard/students", label: "Students", Icon: Users },
  { href: "/dashboard/students/add", label: "Add Student", Icon: UserPlus },
  { href: "/dashboard/scanner", label: "QR Scanner", Icon: ScanLine },
  { href: "/dashboard/attendance", label: "Attendance", Icon: CalendarCheck2 },
  { href: "/dashboard/notifications", label: "Notifications", Icon: Bell },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.school) setSchool(data.school);
      })
      .catch(() => {});
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/students")
      return (
        pathname === "/dashboard/students" ||
        (pathname.startsWith("/dashboard/students/") &&
          pathname !== "/dashboard/students/add")
      );
    return pathname.startsWith(href);
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
          <GraduationCap size={24} />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-extrabold leading-tight text-white">
            {school?.name ?? "Student Attendance"}
          </p>
          <p className="flex items-center gap-1 truncate text-xs text-slate-400">
            <MapPin size={11} />
            {school ? `${school.location} · EIIN ${school.eiin}` : "Loading school..."}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                active
                  ? "bg-primary text-white shadow-sm"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} strokeWidth={2.2} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="px-2 pb-2">
          <p className="truncate text-xs font-semibold text-slate-300">
            {school?.email ?? ""}
          </p>
          <p className="text-[11px] text-slate-500">School account</p>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-red-500/15 hover:text-red-300"
        >
          <LogOut size={18} />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-ink lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 bg-ink shadow-pop animate-slide-in">
            <button
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X size={19} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setMenuOpen(true)}
            className="icon-btn"
            aria-label="Open menu"
          >
            <Menu size={19} />
          </button>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <GraduationCap size={19} />
          </div>
          <p className="truncate font-display text-[15px] font-extrabold text-ink">
            {school?.name ?? "Student Attendance"}
          </p>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
