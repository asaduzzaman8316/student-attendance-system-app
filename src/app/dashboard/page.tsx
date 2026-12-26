"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  BookOpen,
  CheckCircle2,
  Clock3,
  XCircle,
  ScanLine,
  UserPlus,
  CalendarOff,
  ArrowRight,
  TrendingUp,
  LogOut,
} from "lucide-react";
import { Avatar, StatusBadge, LoadingState, ErrorBanner, EmptyState } from "@/components/ui";
import { formatClock, formatTime12h } from "@/lib/utils";

interface DashboardData {
  date: string;
  isOffDay: boolean;
  schoolStartTime: string;
  lateAfterTime: string;
  stats: {
    totalStudents: number;
    totalClasses: number;
    present: number;
    late: number;
    absent: number;
    left: number;
    attendanceRate: number;
  };
  classSummary: { className: string; total: number; present: number; late: number; left: number }[];
  recentScans: {
    studentId: string;
    name: string;
    className: string;
    roll: string;
    picture: string;
    status: "present" | "late" | "left";
    scannedAt: string;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(json.error || "Could not load the dashboard.");
        setData(json);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load the dashboard.")
      );
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Loading dashboard..." />;

  const { stats } = data;
  const cards = [
    { label: "Total Students", value: stats.totalStudents, Icon: Users, classes: "bg-primary-faint text-primary" },
    { label: "Total Classes", value: stats.totalClasses, Icon: BookOpen, classes: "bg-blue-50 text-info" },
    { label: "Present Today", value: stats.present, Icon: CheckCircle2, classes: "bg-green-50 text-success" },
    { label: "Late Today", value: stats.late, Icon: Clock3, classes: "bg-amber-50 text-warning" },
    { label: "Left Today", value: stats.left ?? 0, Icon: LogOut, classes: "bg-blue-50 text-info" },
    { label: "Absent Today", value: stats.absent, Icon: XCircle, classes: "bg-red-50 text-danger" },
    { label: "Attendance Rate", value: `${stats.attendanceRate}%`, Icon: TrendingUp, classes: "bg-teal-50 text-primary-dark" },
  ];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Today: {data.date} · School starts {formatTime12h(data.schoolStartTime)} ·
            Late after {formatTime12h(data.lateAfterTime)}
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link href="/dashboard/students/add" className="btn-secondary">
            <UserPlus size={17} />
            Add Student
          </Link>
          <Link href="/dashboard/scanner" className="btn-primary">
            <ScanLine size={17} />
            Open Scanner
          </Link>
        </div>
      </div>

      {data.isOffDay && (
        <div className="mt-5 flex items-center gap-3 rounded-card border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800 animate-fade-in">
          <CalendarOff size={20} className="shrink-0" />
          Today is a school off day. Attendance scanning is closed. You can
          change off days in Settings.
        </div>
      )}

      {/* Stat cards */}
      <div className="stagger mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-7">
        {cards.map(({ label, value, Icon, classes }) => (
          <div key={label} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-pop">
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${classes}`}>
              <Icon size={20} strokeWidth={2.2} />
            </div>
            <p className="font-display text-2xl font-extrabold leading-none text-ink">{value}</p>
            <p className="mt-1.5 text-xs font-semibold text-muted">{label}</p>
          </div>
        ))}
      </div>

      {/* Attendance progress */}
      <div className="card mt-4 p-5">
        <div className="flex items-center justify-between text-sm">
          <p className="font-display font-bold text-ink">Today&apos;s Attendance</p>
          <p className="font-semibold text-muted">
            {stats.present + stats.late + (stats.left ?? 0)} of {stats.totalStudents} students
          </p>
        </div>
        <div className="mt-3 flex h-3.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-success transition-all duration-700"
            style={{ width: stats.totalStudents ? `${(stats.present / stats.totalStudents) * 100}%` : "0%" }}
          />
          <div
            className="bg-warning transition-all duration-700"
            style={{ width: stats.totalStudents ? `${(stats.late / stats.totalStudents) * 100}%` : "0%" }}
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-4 text-xs font-semibold text-muted">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success" /> Present {stats.present}</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-warning" /> Late {stats.late}</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-slate-200" /> Absent {stats.absent}</span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Class summary */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-base font-bold text-ink">Class-wise Today</h2>
            <Link href="/dashboard/attendance" className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark">
              Full report <ArrowRight size={15} />
            </Link>
          </div>
          {data.classSummary.length === 0 ? (
            <EmptyState
              title="No students yet"
              message="Add your first student to start taking attendance."
              action={
                <Link href="/dashboard/students/add" className="btn-primary">
                  <UserPlus size={17} /> Add Student
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.classSummary.map((c) => {
                const absent = c.total - c.present - c.late - (c.left ?? 0);
                return (
                  <li key={c.className} className="flex items-center justify-between px-5 py-3.5 transition hover:bg-primary-faint/60">
                    <div>
                      <p className="text-sm font-bold text-ink">Class {c.className}</p>
                      <p className="text-xs text-muted">{c.total} students</p>
                    </div>
                    <div className="flex gap-2 text-xs font-bold">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-success">{c.present} present</span>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-warning">{c.late} late</span>
                      {(c.left ?? 0) > 0 && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-info">{c.left} left</span>
                      )}
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-danger">{absent} absent</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent scans */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-base font-bold text-ink">Recent Scans Today</h2>
            <Link href="/dashboard/scanner" className="flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark">
              Scanner <ArrowRight size={15} />
            </Link>
          </div>
          {data.recentScans.length === 0 ? (
            <EmptyState
              title="No scans yet today"
              message="When students scan their ID card QR code, they will appear here."
              action={
                <Link href="/dashboard/scanner" className="btn-primary">
                  <ScanLine size={17} /> Open QR Scanner
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentScans.map((s) => (
                <li key={`${s.studentId}-${s.scannedAt}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-primary-faint/60">
                  <Avatar name={s.name} picture={s.picture} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{s.name}</p>
                    <p className="text-xs text-muted">
                      Class {s.className} · Roll {s.roll} · {formatClock(s.scannedAt)}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
