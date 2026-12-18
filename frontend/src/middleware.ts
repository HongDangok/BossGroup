import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, HOME_COOKIE, REFRESH_COOKIE } from "@/lib/auth/constants";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasAccess = Boolean(request.cookies.get(ACCESS_COOKIE)?.value);
  const hasRefresh = Boolean(request.cookies.get(REFRESH_COOKIE)?.value);
  const home = request.cookies.get(HOME_COOKIE)?.value || "/dashboard";

  if (pathname === "/login") {
    if (hasAccess) {
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  if (!hasAccess && !hasRefresh) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
