import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School, Student, Attendance } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { todayDhaka, isOffDay } from "@/lib/utils";

export async function GET() {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();

  const date = todayDhaka();
  const [school, totalStudents, classes, todayRecords, recent] = await Promise.all([
    School.findById(session.schoolId),
    Student.countDocuments({ schoolId: session.schoolId }),
    Student.distinct("className", { schoolId: session.schoolId }),
    Attendance.find({ schoolId: session.schoolId, date }).lean(),
    Attendance.find({ schoolId: session.schoolId, date })
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const left = todayRecords.filter((r) => r.checkOutAt).length;
  const present = todayRecords.filter((r) => r.status === "present" && !r.checkOutAt).length;
  const late = todayRecords.filter((r) => r.status === "late" && !r.checkOutAt).length;
  const absent = Math.max(totalStudents - todayRecords.length, 0);

  // Class-wise summary for today
  const students = await Student.find({ schoolId: session.schoolId })
    .select("className")
    .lean();
  const recordByStudent = new Map(todayRecords.map((r) => [String(r.student), r.checkOutAt ? "left" : r.status]));
  const classMap = new Map<string, { className: string; total: number; present: number; late: number; left: number }>();
  for (const s of students) {
    const entry =
      classMap.get(s.className) ??
      { className: s.className, total: 0, present: 0, late: 0, left: 0 };
    entry.total += 1;
    const st = recordByStudent.get(String(s._id));
    if (st === "present") entry.present += 1;
    if (st === "late") entry.late += 1;
    if (st === "left") entry.left += 1;
    classMap.set(s.className, entry);
  }

  const recentStudents = await Student.find({
    _id: { $in: recent.map((r) => r.student) },
  })
    .select("name className roll picture studentId")
    .lean();
  const recentById = new Map(recentStudents.map((s) => [String(s._id), s]));

  const settings = {
    weeklyOffDays: school?.settings?.weeklyOffDays ?? [5, 6],
    holidays: school?.settings?.holidays ?? [],
  };

  return NextResponse.json({
    date,
    isOffDay: isOffDay(date, settings),
    schoolStartTime: school?.settings?.schoolStartTime ?? "08:00",
    lateAfterTime: school?.settings?.lateAfterTime ?? "08:15",
    stats: {
      totalStudents,
      totalClasses: (classes as string[]).filter(Boolean).length,
      present,
      late,
      absent,
      left,
      attendanceRate:
        totalStudents > 0
          ? Math.round(((present + late + left) / totalStudents) * 100)
          : 0,
    },
    classSummary: [...classMap.values()].sort((a, b) =>
      a.className.localeCompare(b.className, undefined, { numeric: true })
    ),
    recentScans: recent.map((r) => {
      const s = recentById.get(String(r.student));
      return {
        studentId: r.studentId,
        name: s?.name ?? "Unknown",
        className: s?.className ?? "",
        roll: s?.roll ?? "",
        picture: s?.picture ?? "",
        status: r.checkOutAt ? "left" : r.status,
        scannedAt: new Date(r.scannedAt).toISOString(),
        checkOutAt: r.checkOutAt ? new Date(r.checkOutAt).toISOString() : null,
      };
    }),
  });
}
