"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  XCircle,
  Users,
  CalendarOff,
  Phone,
  RefreshCw,
  Search,
  LogOut,
  MessageCircle,
} from "lucide-react";
import { Avatar, StatusBadge, LoadingState, ErrorBanner, EmptyState } from "@/components/ui";
import { formatClock, todayDhaka } from "@/lib/utils";
import type { AttendanceRow, AttendanceStatus } from "@/lib/types";

interface AttendanceData {
  date: string;
  isOffDay: boolean;
  rows: AttendanceRow[];
  summary: { total: number; present: number; late: number; absent: number; left: number };
  classes: string[];
  groups: string[];
}

export default function AttendancePage() {
  const [date, setDate] = useState(todayDhaka());
  const [className, setClassName] = useState("");
  const [group, setGroup] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | AttendanceStatus>("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ date });
      if (className) params.set("className", className);
      if (group) params.set("group", group);
      const res = await fetch(`/api/attendance?${params.toString()}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not load attendance.");
      setData(json);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load attendance.");
    } finally {
      setLoading(false);
    }
  }, [date, className, group]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = (data?.rows ?? []).filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        r.student.name.toLowerCase().includes(q) ||
        r.student.roll.toLowerCase().includes(q) ||
        r.student.studentId.toLowerCase().includes(q) ||
        r.student.fatherName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const summaryCards = data
    ? [
        { label: "Total Students", value: data.summary.total, Icon: Users, classes: "bg-primary-faint text-primary", filter: "" as const },
        { label: "Present", value: data.summary.present, Icon: CheckCircle2, classes: "bg-green-50 text-success", filter: "present" as const },
        { label: "Late", value: data.summary.late, Icon: Clock3, classes: "bg-amber-50 text-warning", filter: "late" as const },
        { label: "Left", value: data.summary.left ?? 0, Icon: LogOut, classes: "bg-blue-50 text-info", filter: "left" as const },
        { label: "Absent", value: data.summary.absent, Icon: XCircle, classes: "bg-red-50 text-danger", filter: "absent" as const },
      ]
    : [];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Attendance Report
          </h1>
          <p className="mt-1 text-sm text-muted">
            Entry and leave times come from QR scans. Students with no entry
            scan are shown as absent.
          </p>
        </div>
        <button onClick={load} className="btn-secondary">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="card mt-6 p-4">
        <div className="grid gap-3 md:grid-cols-[190px_1fr_190px_190px]">
          <div>
            <label className="label" htmlFor="date">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} /> Date
              </span>
            </label>
            <input id="date" type="date" className="input" value={date}
              onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="search">Search</label>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="search" className="input pl-10" placeholder="Name, roll or student ID..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="className">Class</label>
            <select id="className" className="input" value={className}
              onChange={(e) => setClassName(e.target.value)}>
              <option value="">All Classes</option>
              {(data?.classes ?? []).map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="group">Group</label>
            <select id="group" className="input" value={group}
              onChange={(e) => setGroup(e.target.value)}>
              <option value="">All Groups</option>
              {(data?.groups ?? []).map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {data?.isOffDay && (
        <div className="mt-4 flex items-center gap-3 rounded-card border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
          <CalendarOff size={20} className="shrink-0" />
          {data.date} is a school off day. Attendance records for this day are
          shown for reference only.
        </div>
      )}

      <div className="mt-4">
        <ErrorBanner message={error} />
      </div>

      {/* Summary cards double as status filters */}
      <div className="stagger mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {summaryCards.map(({ label, value, Icon, classes, filter }) => (
          <button
            key={label}
            onClick={() => setStatusFilter(filter)}
            className={`card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-pop ${
              statusFilter === filter ? "ring-2 ring-primary" : ""
            }`}
          >
            <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${classes}`}>
              <Icon size={20} strokeWidth={2.2} />
            </div>
            <p className="font-display text-2xl font-extrabold leading-none text-ink">{value}</p>
            <p className="mt-1.5 text-xs font-semibold text-muted">{label}</p>
          </button>
        ))}
      </div>

      <div className="card mt-4 overflow-hidden">
        {loading && !data ? (
          <LoadingState label="Loading attendance..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No attendance to show"
            message={
              data && data.summary.total === 0
                ? "There are no students in this class filter yet. Add students first, then scan their ID cards."
                : "No student matches this filter for the selected date."
            }
            action={
              data && data.summary.total === 0 ? (
                <Link href="/dashboard/students/add" className="btn-primary">
                  Add Student
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-primary-faint/70 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3.5 font-bold">Student</th>
                  <th className="px-4 py-3.5 font-bold">Class / Roll</th>
                  <th className="px-4 py-3.5 font-bold">Status</th>
                  <th className="px-4 py-3.5 font-bold">Entry Time</th>
                  <th className="px-4 py-3.5 font-bold">Leave Time</th>
                  <th className="px-5 py-3.5 font-bold">Guardian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ student: s, status, scannedAt, checkOutAt }) => (
                  <tr key={s.id} className="transition hover:bg-primary-faint/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} picture={s.picture} size={40} />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{s.name}</p>
                          <p className="font-mono text-xs font-semibold text-primary-dark">{s.studentId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink-soft">
                      Class {s.className}
                      {s.group ? ` · ${s.group}` : ""} · Roll {s.roll}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink-soft">
                      {scannedAt ? formatClock(scannedAt) : "--"}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink-soft">
                      {checkOutAt ? formatClock(checkOutAt) : "--"}
                    </td>
                    <td className="px-5 py-3.5">
                      <a href={`tel:${s.guardianPhone}`} className="inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-primary">
                        <Phone size={13} className="text-primary" />
                        {s.guardianPhone}
                      </a>
                      {s.whatsappPhone && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                          <MessageCircle size={13} /> WhatsApp {s.whatsappPhone}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
