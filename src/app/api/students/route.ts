import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Student } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeStudent } from "@/lib/serialize";
import { parseStudentInput } from "@/lib/studentInput";
import { generateStudentId } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();

  const params = req.nextUrl.searchParams;
  const search = (params.get("search") ?? "").trim();
  const className = (params.get("className") ?? "").trim();
  const group = (params.get("group") ?? "").trim();

  const filter: Record<string, unknown> = { schoolId: session.schoolId };
  if (className) filter.className = className;
  if (group) filter.group = group;
  if (search) {
    const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [
      { name: rx },
      { roll: rx },
      { fatherName: rx },
      { studentId: rx },
      { guardianPhone: rx },
      { whatsappPhone: rx },
    ];
  }

  const students = await Student.find(filter)
    .sort({ className: 1, roll: 1, name: 1 })
    .lean();

  const [classes, groups] = await Promise.all([
    Student.distinct("className", { schoolId: session.schoolId }),
    Student.distinct("group", { schoolId: session.schoolId }),
  ]);

  return NextResponse.json({
    students: students.map((s) => serializeStudent(s as never)),
    classes: (classes as string[]).filter(Boolean).sort(),
    groups: (groups as string[]).filter(Boolean).sort(),
  });
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const { data, error: inputError } = parseStudentInput(body);
  if (inputError) return NextResponse.json({ error: inputError }, { status: 400 });

  await connectDB();

  // Assign the unique student ID at add time (this ID goes into the QR code).
  let studentId = generateStudentId();
  for (let attempt = 0; attempt < 10; attempt++) {
    const clash = await Student.exists({ studentId });
    if (!clash) break;
    studentId = generateStudentId();
  }

  const student = await Student.create({
    ...data,
    schoolId: session.schoolId,
    studentId,
  });

  return NextResponse.json(
    { student: serializeStudent(student) },
    { status: 201 }
  );
}
