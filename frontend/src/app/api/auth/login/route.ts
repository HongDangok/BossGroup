import { NextRequest, NextResponse } from "next/server";
import type { AuthResponse } from "@/features/auth/types";
import { backendUrl, applySession, sessionProblem } from "@/lib/auth/session";
import { readProblem } from "@/lib/api/problem";

export async function POST(request: NextRequest) {
  let body: { username?: string; password?: string; remember?: boolean };
  try {
    body = (await request.json()) as { username?: string; password?: string; remember?: boolean };
  } catch {
    return sessionProblem(400, "MALFORMED_JSON", "Nội dung đăng nhập không hợp lệ");
  }

  if (!body.username?.trim() || !body.password) {
    return sessionProblem(400, "VALIDATION_ERROR", "Cần nhập tên đăng nhập và mật khẩu");
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${backendUrl()}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: body.username.trim(), password: body.password }),
      cache: "no-store",
    });
  } catch {
    return sessionProblem(502, "BACKEND_UNAVAILABLE", "Không kết nối được máy chủ nghiệp vụ");
  }

  if (!upstream.ok) {
    const problem = await readProblem(upstream);
    return NextResponse.json(problem, { status: upstream.status });
  }

  const auth = (await upstream.json()) as AuthResponse;
  const response = NextResponse.json({ user: auth.user });
  applySession(response, auth, body.remember === true);
  return response;
}
