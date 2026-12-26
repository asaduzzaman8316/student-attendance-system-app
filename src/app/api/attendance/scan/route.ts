import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School, Student, Attendance } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeStudent } from "@/lib/serialize";
import { notifyParent } from "@/lib/notify";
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
 * POST { code: "<raw QR text>", mode: "entry" | "leave" }
 * mode defaults to "entry" for backward compatibility.
 *
 * Entry responses:
 *  200 { result: "present" | "late", student, scannedAt, notification }
 *  200 { result: "already", student, scannedAt, checkOutAt }  already entered
 * Leave responses:
 *  200 { result: "left", student, scannedAt, checkOutAt, notification }
 *  200 { result: "already_left", student, checkOutAt }
 *  409 { result: "no_entry", error, student }                 no entry today
 * Common:
 *  400 { result: "invalid", error }     not a student QR
 *  404 { result: "not_found", error }   ID not in this school
 *  409 { result: "off_day", error }     school is closed today
 *
 * Parent notification is sent only on a successful entry/leave, never on
 * duplicates or errors, and a notification failure never fails the scan.
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "");
  const mode = body.mode === "leave" ? "leave" : "entry";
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

  if (mode === "leave") {
    if (!existing) {
      return NextResponse.json(
        {
          result: "no_entry",
          error: `${student.name} has no entry scan today, so leave cannot be marked. Scan in Entry mode first.`,
          student: serializeStudent(student),
        },
        { status: 409 }
      );
    }
    if (existing.checkOutAt) {
      return NextResponse.json({
        result: "already_left",
        student: serializeStudent(student),
        status: existing.status,
        scannedAt: existing.scannedAt.toISOString(),
        checkOutAt: existing.checkOutAt.toISOString(),
      });
    }
    // Atomic: only the first leave scan sets checkOutAt.
    const updated = await Attendance.findOneAndUpdate(
      {
        _id: existing._id,
        $or: [{ checkOutAt: null }, { checkOutAt: { $exists: false } }],
      },
      { $set: { checkOutAt: now } },
      { new: true }
    );
    if (!updated) {
      const record = await Attendance.findById(existing._id);
      return NextResponse.json({
        result: "already_left",
        student: serializeStudent(student),
        status: record?.status ?? existing.status,
        scannedAt: (record?.scannedAt ?? existing.scannedAt).toISOString(),
        checkOutAt: record?.checkOutAt?.toISOString() ?? now.toISOString(),
      });
    }
    const notification = await notifyParent({ school, student, type: "leave", at: now });
    return NextResponse.json({
      result: "left",
      student: serializeStudent(student),
      status: updated.status,
      scannedAt: updated.scannedAt.toISOString(),
      checkOutAt: now.toISOString(),
      notification,
    });
  }

  // Entry mode
  if (existing) {
    return NextResponse.json({
      result: "already",
      student: serializeStudent(student),
      status: existing.status,
      scannedAt: existing.scannedAt.toISOString(),
      checkOutAt: existing.checkOutAt?.toISOString() ?? null,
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
      checkOutAt: null,
    });
    const notification = await notifyParent({ school, student, type: "entry", at: now });
    return NextResponse.json({
      result: status,
      student: serializeStudent(student),
      status,
      scannedAt: record.scannedAt.toISOString(),
      checkOutAt: null,
      notification,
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
        checkOutAt: record?.checkOutAt?.toISOString() ?? null,
      });
    }
    throw err;
  }
}
