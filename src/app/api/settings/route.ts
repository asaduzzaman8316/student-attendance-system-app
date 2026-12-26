import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { serializeSchool } from "@/lib/serialize";
import { isValidTime, isValidDateStr } from "@/lib/utils";
import { providerStatus } from "@/lib/notify";

export async function GET() {
  const { session, error } = await requireSession();
  if (error) return error;
  await connectDB();
  const school = await School.findById(session.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School account not found." }, { status: 404 });
  }
  return NextResponse.json({ school: serializeSchool(school), providers: providerStatus() });
}

export async function PUT(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const schoolStartTime = String(body.schoolStartTime ?? "");
  const lateAfterTime = String(body.lateAfterTime ?? "");
  const weeklyOffDays: unknown = body.weeklyOffDays;
  const holidays: unknown = body.holidays;
  const notifyEntry: unknown = body.notifyEntry;
  const notifyLeave: unknown = body.notifyLeave;

  if (!isValidTime(schoolStartTime) || !isValidTime(lateAfterTime)) {
    return NextResponse.json(
      { error: "School start time and late cutoff must be valid times." },
      { status: 400 }
    );
  }
  if (
    !Array.isArray(weeklyOffDays) ||
    weeklyOffDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
  ) {
    return NextResponse.json({ error: "Invalid weekly off days." }, { status: 400 });
  }
  if (!Array.isArray(holidays) || holidays.some((h) => !isValidDateStr(String(h)))) {
    return NextResponse.json({ error: "Invalid holiday dates." }, { status: 400 });
  }

  if (
    (notifyEntry !== undefined && typeof notifyEntry !== "boolean") ||
    (notifyLeave !== undefined && typeof notifyLeave !== "boolean")
  ) {
    return NextResponse.json({ error: "Notification toggles must be on or off." }, { status: 400 });
  }

  await connectDB();
  const school = await School.findByIdAndUpdate(
    session.schoolId,
    {
      $set: {
        "settings.schoolStartTime": schoolStartTime,
        "settings.lateAfterTime": lateAfterTime,
        "settings.weeklyOffDays": [...new Set(weeklyOffDays as number[])].sort(),
        "settings.holidays": [...new Set(holidays as string[])].sort(),
        ...(typeof notifyEntry === "boolean"
          ? { "settings.notifyEntry": notifyEntry }
          : {}),
        ...(typeof notifyLeave === "boolean"
          ? { "settings.notifyLeave": notifyLeave }
          : {}),
      },
    },
    { new: true }
  );
  if (!school) {
    return NextResponse.json({ error: "School account not found." }, { status: 404 });
  }
  return NextResponse.json({ school: serializeSchool(school), providers: providerStatus() });
}
