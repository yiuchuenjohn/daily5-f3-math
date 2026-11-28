import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isApi = pathname.startsWith("/api/");
  const isStudentRoute =
    pathname.startsWith("/student") || pathname.startsWith("/api/student");
  const isTeacherRoute =
    pathname.startsWith("/teacher") || pathname.startsWith("/api/teacher");

  // Unauthenticated access to protected routes
  if ((isStudentRoute || isTeacherRoute) && !session) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Strict Role-Based Access Control (RBAC)
  if (isStudentRoute && session && session.role !== "STUDENT") {
    if (isApi) {
      return NextResponse.json({ error: "Forbidden: Students only" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/teacher", request.url));
  }

  if (isTeacherRoute && session && session.role !== "TEACHER") {
    if (isApi) {
      return NextResponse.json({ error: "Forbidden: Teachers only" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/student", request.url));
  }

  // Redirect already authenticated users away from /login
  if (pathname === "/login" && session) {
    const dest = session.role === "TEACHER" ? "/teacher" : "/student";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/student/:path*",
    "/teacher/:path*",
    "/api/student/:path*",
    "/api/teacher/:path*",
  ],
};
