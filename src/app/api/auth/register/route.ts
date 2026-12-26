import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { School } from "@/lib/models";
import { createToken, setAuthCookie } from "@/lib/auth";
import { serializeSchool } from "@/lib/serialize";
import { isValidEmail } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body.name ?? "").trim();
    const location = String(body.location ?? "").trim();
    const eiin = String(body.eiin ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !location || !eiin || !email || !password) {
      return NextResponse.json(
        { error: "School name, location, EIIN, email and password are all required." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await School.findOne({ $or: [{ email }, { eiin }] }).lean();
    if (existing) {
      const field = existing.email === email ? "email" : "EIIN number";
      return NextResponse.json(
        { error: `An account with this ${field} already exists. Please log in instead.` },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const school = await School.create({ name, location, eiin, email, passwordHash });

    // Automatic login right after registration
    const token = await createToken({
      schoolId: String(school._id),
      email: school.email,
      schoolName: school.name,
    });
    return setAuthCookie(
      NextResponse.json({ school: serializeSchool(school) }, { status: 201 }),
      token
    );
  } catch (err) {
    console.error("register error", err);
    return NextResponse.json(
      { error: "Registration failed. Please check the database connection and try again." },
      { status: 500 }
    );
  }
}
