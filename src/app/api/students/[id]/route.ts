import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Student, Attendance } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeStudent } from "@/lib/serialize";
import { parseStudentInput } from "@/lib/studentInput";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { session, error } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;
  await connectDB();
  const student = await Student.findOne({ _id: id, schoolId: session.schoolId }).catch(() => null);
  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }
  return NextResponse.json({ student: serializeStudent(student) });
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const { session, error } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;

  const body = await req.json().catch(() => ({}));
  const { data, error: inputError } = parseStudentInput(body);
  if (inputError) return NextResponse.json({ error: inputError }, { status: 400 });

  await connectDB();
  // studentId never changes on edit, so printed ID cards / QR codes keep working.
  const student = await Student.findOneAndUpdate(
    { _id: id, schoolId: session.schoolId },
    { $set: data },
    { new: true }
  ).catch(() => null);
  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }
  return NextResponse.json({ student: serializeStudent(student) });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const { session, error } = await requireSession();
  if (error) return error;
  const { id } = await ctx.params;
  await connectDB();
  const student = await Student.findOneAndDelete({
    _id: id,
    schoolId: session.schoolId,
  }).catch(() => null);
  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }
  await Attendance.deleteMany({ schoolId: session.schoolId, student: student._id });
  return NextResponse.json({ ok: true });
}
