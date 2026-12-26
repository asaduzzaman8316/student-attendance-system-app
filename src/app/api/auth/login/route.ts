import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { School } from "@/lib/models";
import { createToken, setAuthCookie } from "@/lib/auth";
import { serializeSchool } from "@/lib/serialize";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const school = await School.findOne({ email });
    if (!school || !(await bcrypt.compare(password, school.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await createToken({
      schoolId: String(school._id),
      email: school.email,
      schoolName: school.name,
    });
    return setAuthCookie(
      NextResponse.json({ school: serializeSchool(school) }),
      token
    );
  } catch (err) {
    console.error("login error", err);
    return NextResponse.json(
      { error: "Login failed. Please check the database connection and try again." },
      { status: 500 }
    );
  }
}
