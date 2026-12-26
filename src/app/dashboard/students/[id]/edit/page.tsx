"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import StudentForm from "@/components/StudentForm";
import { LoadingState, ErrorBanner } from "@/components/ui";
import type { StudentInfo } from "@/lib/types";

export default function EditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/students/${id}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || "Student not found.");
        setStudent(data.student);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Student not found.")
      );
  }, [id]);

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
        Edit Student
      </h1>
      <p className="mt-1 text-sm text-muted">
        Update the student information. The student ID and QR code stay the
        same, so the printed ID card keeps working.
      </p>
      <div className="mt-6">
        {error ? (
          <div className="space-y-4">
            <ErrorBanner message={error} />
            <Link href="/dashboard/students" className="btn-secondary">
              <ArrowLeft size={16} /> Back to Students
            </Link>
          </div>
        ) : !student ? (
          <div className="card">
            <LoadingState label="Loading student..." />
          </div>
        ) : (
          <StudentForm mode="edit" initial={student} />
        )}
      </div>
    </div>
  );
}
