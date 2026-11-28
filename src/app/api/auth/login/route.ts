import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, verifyPassword } from "@/lib/auth";
import type { UserRole } from "@/lib/jwt";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { mode, email, className, classNo, password } = body as {
      mode?: "class" | "email";
      email?: string;
      className?: string;
      classNo?: string;
      password?: string;
    };

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { error: "Please enter your password." },
        { status: 400 }
      );
    }

    let user = null;

    if (mode === "class") {
      if (!className || !classNo) {
        return NextResponse.json(
          { error: "Please enter both Class (e.g. 3A) and Class No. (e.g. 01)." },
          { status: 400 }
        );
      }
      const normClass = className.trim().toUpperCase();
      const rawNo = classNo.trim();
      const paddedNo = /^\d+$/.test(rawNo) ? rawNo.padStart(2, "0") : rawNo;

      user = await prisma.user.findUnique({
        where: {
          className_classNo: {
            className: normClass,
            classNo: paddedNo,
          },
        },
      });
    } else {
      if (!email || typeof email !== "string") {
        return NextResponse.json(
          { error: "Please enter your email address." },
          { status: 400 }
        );
      }
      user = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() },
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials. Please check and try again." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials. Please check and try again." },
        { status: 401 }
      );
    }

    const role = user.role as UserRole;
    await createSessionCookie({
      userId: user.id,
      role,
      name: user.name,
      className: user.className,
      classNo: user.classNo,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        role,
        name: user.name,
        email: user.email,
        className: user.className,
        classNo: user.classNo,
        streakCount: user.streakCount,
      },
      redirectTo: role === "TEACHER" ? "/teacher" : "/student",
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Something went wrong while signing in." },
      { status: 500 }
    );
  }
}
