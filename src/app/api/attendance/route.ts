import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School, Student, Attendance } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeStudent } from "@/lib/serialize";
import { todayDhaka, isValidDateStr, isOffDay } from "@/lib/utils";

/**
 * GET /api/attendance?date=YYYY-MM-DD&className=6&group=Science
 * Returns every matching student with derived status:
 * present / late (from scan records) or absent (no record that day).
 */
export async function GET(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();

  const params = req.nextUrl.searchParams;
  const dateParam = params.get("date") ?? "";
  const date = isValidDateStr(dateParam) ? dateParam : todayDhaka();
  const className = (params.get("className") ?? "").trim();
  const group = (params.get("group") ?? "").trim();

  const studentFilter: Record<string, unknown> = { schoolId: session.schoolId };
  if (className) studentFilter.className = className;
  if (group) studentFilter.group = group;

  const [school, students, records, classes, groups] = await Promise.all([
    School.findById(session.schoolId),
    Student.find(studentFilter).sort({ className: 1, roll: 1, name: 1 }).lean(),
    Attendance.find({ schoolId: session.schoolId, date }).lean(),
    Student.distinct("className", { schoolId: session.schoolId }),
    Student.distinct("group", { schoolId: session.schoolId }),
  ]);

  const byStudent = new Map(records.map((r) => [String(r.student), r]));
  const rows = students.map((s) => {
    const record = byStudent.get(String(s._id));
    return {
      student: serializeStudent(s as never),
      status: record
        ? record.checkOutAt
          ? ("left" as const)
          : record.status
        : ("absent" as const),
      scannedAt: record ? new Date(record.scannedAt).toISOString() : null,
      checkOutAt: record?.checkOutAt ? new Date(record.checkOutAt).toISOString() : null,
    };
  });

  const summary = {
    total: rows.length,
    present: rows.filter((r) => r.status === "present").length,
    late: rows.filter((r) => r.status === "late").length,
    absent: rows.filter((r) => r.status === "absent").length,
    left: rows.filter((r) => r.status === "left").length,
  };

  const settings = {
    weeklyOffDays: school?.settings?.weeklyOffDays ?? [5, 6],
    holidays: school?.settings?.holidays ?? [],
  };

  return NextResponse.json({
    date,
    isOffDay: isOffDay(date, settings),
    rows,
    summary,
    classes: (classes as string[]).filter(Boolean).sort(),
    groups: (groups as string[]).filter(Boolean).sort(),
  });
}
