import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { VISITOR_COOKIE, VISITOR_HEADER, isVisitorId } from "./lib/visitor-id";

const SESSION_COOKIE = "nf_session";
const PUBLIC_PATHS = new Set(["/login", "/signup"]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  return false;
}

export function middleware(request: NextRequest) {
  const existingVisitor = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = isVisitorId(existingVisitor) ? existingVisitor : crypto.randomUUID();
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(VISITOR_HEADER, visitorId);

  let response: NextResponse;
  if (!session && !isPublicPath(pathname) && !pathname.startsWith("/api/")) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    response = NextResponse.redirect(loginUrl);
  } else if (!session && pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    response = NextResponse.json(
      { error: "Sign in required" },
      { status: 401, headers: { "cache-control": "private, no-store" } },
    );
  } else if (session && (pathname === "/login" || pathname === "/signup")) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    response = NextResponse.redirect(homeUrl);
  } else {
    response = NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  if (!isVisitorId(existingVisitor)) {
    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 5,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|og.jpg).*)"],
};
