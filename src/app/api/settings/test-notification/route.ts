import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { School } from "@/lib/models";
import { requireSession } from "@/lib/auth";
import { sendTestNotification } from "@/lib/notify";
import { normalizeBdPhone } from "@/lib/utils";

/**
 * POST { guardianPhone, whatsappPhone? }
 * Sends one test parent message using the same channel logic as attendance:
 * WhatsApp number present -> WhatsApp, otherwise SMS.
 * This can cost money if the providers are live.
 */
export async function POST(req: NextRequest) {
  const { session, error } = await requireSession();
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const guardianPhone = String(body.guardianPhone ?? "").trim();
  const whatsappPhone = String(body.whatsappPhone ?? "").trim();
  if (!guardianPhone && !whatsappPhone) {
    return NextResponse.json(
      { error: "Enter a mobile number for the test message." },
      { status: 400 }
    );
  }
  if (guardianPhone && !normalizeBdPhone(guardianPhone)) {
    return NextResponse.json(
      { error: "Normal mobile number must be a valid Bangladesh number (01XXXXXXXXX)." },
      { status: 400 }
    );
  }
  if (whatsappPhone && !normalizeBdPhone(whatsappPhone)) {
    return NextResponse.json(
      { error: "WhatsApp number must be a valid Bangladesh number (01XXXXXXXXX)." },
      { status: 400 }
    );
  }

  await connectDB();
  const school = await School.findById(session.schoolId);
  if (!school) {
    return NextResponse.json({ error: "School account not found." }, { status: 404 });
  }
  const notification = await sendTestNotification({ school, guardianPhone, whatsappPhone });
  return NextResponse.json({ notification });
}
