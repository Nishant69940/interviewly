import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "interviewly_session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/prepare",
  "/practice",
  "/sql-lab",
  "/mock",
  "/reports",
  "/progress",
  "/profile",
  "/admin",
];

function getSecretKey() {
  const secret = process.env.JWT_SECRET || "interviewly-dev-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (!isProtected) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = String(payload.role || "STUDENT");

    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      // Students cannot access any /admin route
      if (role === "STUDENT") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
      // Raters can ONLY access /admin/study and /admin/study/rate (no student emails or question editing)
      if (role === "RATER" && !pathname.startsWith("/admin/study")) {
        return NextResponse.redirect(new URL("/admin/study/rate", request.url));
      }
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/prepare/:path*",
    "/practice/:path*",
    "/sql-lab/:path*",
    "/mock/:path*",
    "/reports/:path*",
    "/progress/:path*",
    "/profile/:path*",
    "/admin/:path*",
  ],
};
