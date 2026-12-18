import { NextRequest, NextResponse } from "next/server";
import {
  REFRESH_COOKIE,
  REMEMBER_COOKIE,
  USER_COOKIE,
} from "@/lib/auth/constants";
import {
  applySession,
  clearSession,
  refreshSession,
  sessionProblem,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const auth = await refreshSession(request.cookies.get(REFRESH_COOKIE)?.value);
  if (!auth) {
    const response = sessionProblem(401, "REFRESH_TOKEN_INVALID", "Phiên làm việc đã hết hạn");
    clearSession(response);
    return response;
  }
  const response = NextResponse.json({ user: auth.user });
  applySession(response, auth, request.cookies.get(REMEMBER_COOKIE)?.value === "1");
  return response;
}

export async function GET(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const hasSession = Boolean(refreshToken || request.cookies.get(USER_COOKIE)?.value);
  return NextResponse.json({ hasSession });
}
