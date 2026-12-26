import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School, Student, Attendance } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeStudent } from "@/lib/serialize";
import {
  parseScannedCode,
  todayDhaka,
  timeDhaka,
  timeToMinutes,
  isOffDay,
  DAY_NAMES,
  weekdayOf,
} from "@/lib/utils";

/**
 * POST { code: "<raw QR text>" }
 * Marks the student present (or late) for today.
 * Responses:
 *  200 { result: "present" | "late", student, scannedAt }
 *  200 { result: "already", student, scannedAt }   already marked today
 *  400 { result: "invalid", error }                 not a student QR
 *  404 { result: "not_found", error }               ID not in this school
 *  409 { result: "off_day", error }                 school is closed today
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "");
  const studentId = parseScannedCode(code);
  if (!studentId) {
    return NextResponse.json(
      { result: "invalid", error: "This QR code is not a student ID card." },
      { status: 400 }
    );
  }

  await connectDB();
  const [school, student] = await Promise.all([
    School.findById(session.schoolId),
    Student.findOne({ schoolId: session.schoolId, studentId }),
  ]);
  if (!school) {
    return NextResponse.json({ error: "School account not found." }, { status: 404 });
  }
  if (!student) {
    return NextResponse.json(
      { result: "not_found", error: `No student with ID ${studentId} in this school.` },
      { status: 404 }
    );
  }

  const now = new Date();
  const date = todayDhaka(now);
  const settings = {
    weeklyOffDays: school.settings?.weeklyOffDays ?? [5, 6],
    holidays: school.settings?.holidays ?? [],
  };
  if (isOffDay(date, settings)) {
    return NextResponse.json(
      {
        result: "off_day",
        error: `Today (${DAY_NAMES[weekdayOf(date)]}, ${date}) is a school off day. Attendance is closed.`,
        student: serializeStudent(student),
      },
      { status: 409 }
    );
  }

  const existing = await Attendance.findOne({
    schoolId: session.schoolId,
    student: student._id,
    date,
  });
  if (existing) {
    return NextResponse.json({
      result: "already",
      student: serializeStudent(student),
      status: existing.status,
      scannedAt: existing.scannedAt.toISOString(),
    });
  }

  const lateAfter = school.settings?.lateAfterTime ?? "08:15";
  const status =
    timeToMinutes(timeDhaka(now)) > timeToMinutes(lateAfter) ? "late" : "present";

  try {
    const record = await Attendance.create({
      schoolId: session.schoolId,
      student: student._id,
      studentId: student.studentId,
      date,
      status,
      scannedAt: now,
    });
    return NextResponse.json({
      result: status,
      student: serializeStudent(student),
      status,
      scannedAt: record.scannedAt.toISOString(),
    });
  } catch (err: unknown) {
    // Unique index race: another scan landed first.
    if (err && typeof err === "object" && (err as { code?: number }).code === 11000) {
      const record = await Attendance.findOne({
        schoolId: session.schoolId,
        student: student._id,
        date,
      });
      return NextResponse.json({
        result: "already",
        student: serializeStudent(student),
        status: record?.status ?? "present",
        scannedAt: record?.scannedAt.toISOString() ?? now.toISOString(),
      });
    }
    throw err;
  }
}
