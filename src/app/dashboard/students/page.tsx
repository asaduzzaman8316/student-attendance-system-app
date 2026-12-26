"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  UserPlus,
  QrCode,
  IdCard,
  Pencil,
  Trash2,
  Phone,
  MessageCircle,
  Filter,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { Avatar, LoadingState, ErrorBanner, EmptyState, Modal } from "@/components/ui";
import { QrModal, IdCardModal } from "@/components/QrAndIdCard";
import type { StudentInfo, SchoolInfo } from "@/lib/types";

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [groups, setGroups] = useState<string[]>([]);
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [search, setSearch] = useState("");
  const [className, setClassName] = useState("");
  const [group, setGroup] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qrStudent, setQrStudent] = useState<StudentInfo | null>(null);
  const [idCardStudent, setIdCardStudent] = useState<StudentInfo | null>(null);
  const [deleteStudent, setDeleteStudent] = useState<StudentInfo | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (className) params.set("className", className);
      if (group) params.set("group", group);
      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load students.");
      setStudents(data.students ?? []);
      setClasses(data.classes ?? []);
      setGroups(data.groups ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load students.");
    } finally {
      setLoading(false);
    }
  }, [search, className, group]);

  // Debounce search/filter changes
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data?.school && setSchool(data.school))
      .catch(() => {});
  }, []);

  async function confirmDelete() {
    if (!deleteStudent) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/students/${deleteStudent.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete the student.");
      setDeleteStudent(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the student.");
    } finally {
      setDeleting(false);
    }
  }

  const hasFilter = Boolean(search || className || group);

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Students</h1>
          <p className="mt-1 text-sm text-muted">
            {students.length} student{students.length === 1 ? "" : "s"}
            {hasFilter ? " matching your filter" : " in your school"}
          </p>
        </div>
        <Link href="/dashboard/students/add" className="btn-primary">
          <UserPlus size={17} />
          Add Student
        </Link>
      </div>

      {/* Search + filters */}
      <div className="card mt-6 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_200px_200px]">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="input pl-10"
              placeholder="Search by name, roll, father name, student ID or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="relative">
            <Filter size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <select className="input pl-10" value={className} onChange={(e) => setClassName(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c} value={c}>Class {c}</option>
              ))}
            </select>
          </div>
          <select className="input" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All Groups</option>
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <ErrorBanner message={error} />
      </div>

      <div className="card mt-4 overflow-hidden">
        {loading ? (
          <LoadingState label="Loading students..." />
        ) : students.length === 0 ? (
          <EmptyState
            title={hasFilter ? "No student found" : "No students yet"}
            message={
              hasFilter
                ? "No student matches this search or filter. Try a different name, roll or class."
                : "Add your first student. A unique ID and QR code will be created automatically."
            }
            action={
              !hasFilter ? (
                <Link href="/dashboard/students/add" className="btn-primary">
                  <UserPlus size={17} /> Add First Student
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-primary-faint/70 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3.5 font-bold">Student</th>
                  <th className="px-4 py-3.5 font-bold">Roll</th>
                  <th className="px-4 py-3.5 font-bold">Father Name</th>
                  <th className="px-4 py-3.5 font-bold">Class</th>
                  <th className="px-4 py-3.5 font-bold">Guardian Phone</th>
                  <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s) => (
                  <tr key={s.id} className="transition hover:bg-primary-faint/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} picture={s.picture} size={42} />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{s.name}</p>
                          <p className="font-mono text-xs font-semibold text-primary-dark">{s.studentId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-ink-soft">{s.roll}</td>
                    <td className="px-4 py-3.5 text-ink-soft">{s.fatherName}</td>
                    <td className="px-4 py-3.5 text-ink-soft">
                      Class {s.className}
                      {s.group && (
                        <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary-dark">
                          {s.group}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <a href={`tel:${s.guardianPhone}`} className="inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-primary">
                        <Phone size={13} className="text-primary" />
                        {s.guardianPhone}
                      </a>
                      {s.whatsappPhone && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                          <MessageCircle size={13} />
                          WhatsApp {s.whatsappPhone}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setQrStudent(s)} className="btn-secondary !px-3 !py-2 text-xs" title="Show QR code">
                          <QrCode size={15} /> Show QR
                        </button>
                        <button onClick={() => setIdCardStudent(s)} className="btn-secondary !px-3 !py-2 text-xs" title="ID card">
                          <IdCard size={15} /> ID Card
                        </button>
                        <Link href={`/dashboard/students/${s.id}/edit`} className="icon-btn" title="Edit student" aria-label={`Edit ${s.name}`}>
                          <Pencil size={15} />
                        </Link>
                        <button
                          onClick={() => setDeleteStudent(s)}
                          className="icon-btn hover:!border-red-300 hover:!text-danger"
                          title="Delete student"
                          aria-label={`Delete ${s.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {qrStudent && <QrModal student={qrStudent} onClose={() => setQrStudent(null)} />}
      {idCardStudent && (
        <IdCardModal student={idCardStudent} school={school} onClose={() => setIdCardStudent(null)} />
      )}

      {deleteStudent && (
        <Modal title="Delete Student" onClose={() => setDeleteStudent(null)}>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-danger">
              <TriangleAlert size={26} />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-ink-soft">
              Delete <strong className="text-ink">{deleteStudent.name}</strong> (Class{" "}
              {deleteStudent.className}, Roll {deleteStudent.roll})? The student
              record and all attendance history will be permanently removed.
            </p>
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <button onClick={() => setDeleteStudent(null)} className="btn-secondary" disabled={deleting}>
                Cancel
              </button>
              <button onClick={confirmDelete} className="btn-danger" disabled={deleting}>
                {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
