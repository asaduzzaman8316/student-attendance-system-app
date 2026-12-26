import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeSchool } from "@/lib/serialize";

export async function GET() {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();
  const school = await School.findById(session.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School account not found." }, { status: 404 });
  }
  return NextResponse.json({ school: serializeSchool(school) });
}
