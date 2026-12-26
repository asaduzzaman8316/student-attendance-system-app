import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { NotificationLog } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { maskPhone } from "@/lib/utils";

/** GET recent parent-notification logs for this school (numbers masked). */
export async function GET() {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();
  const logs = await NotificationLog.find({ schoolId: session.schoolId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return NextResponse.json({
    notifications: logs.map((l) => ({
      id: String(l._id),
      studentId: l.studentId,
      studentName: l.studentName,
      type: l.type,
      channel: l.channel,
      to: maskPhone(l.to),
      message: l.message,
      status: l.status,
      detail: l.detail,
      createdAt: new Date(l.createdAt).toISOString(),
    })),
  });
}
