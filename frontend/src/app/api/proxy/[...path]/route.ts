import { NextRequest, NextResponse } from "next/server";
import type { AuthResponse } from "@/features/auth/types";
import { ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE } from "@/lib/auth/constants";
import {
  applySession,
  backendUrl,
  clearSession,
  refreshSession,
  sessionProblem,
} from "@/lib/auth/session";

type RouteContext = { params: Promise<{ path: string[] }> };

const FORWARDED_RESPONSE_HEADERS = ["content-type", "content-disposition"];

async function callBackend(
  request: NextRequest,
  path: string[],
  accessToken: string | undefined,
): Promise<Response> {
  const target = `${backendUrl()}/api/v1/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;
  const headers = new Headers();
  const accept = request.headers.get("accept");
  if (accept) headers.set("Accept", accept);
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  return fetch(target, {
    method,
    headers,
    body,
    cache: "no-store",
    redirect: "manual",
  });
}

async function proxy(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path } = await context.params;
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;

  let upstream = await callBackend(request, path, accessToken);
  let refreshed: AuthResponse | null = null;

  if (upstream.status === 401) {
    refreshed = await refreshSession(request.cookies.get(REFRESH_COOKIE)?.value);
    if (refreshed) {
      upstream = await callBackend(request, path, refreshed.accessToken);
    }
  }

  if (upstream.status === 401) {
    const response = sessionProblem(401, "UNAUTHORIZED", "Phiên đăng nhập đã hết hạn");
    if (!refreshed) {
      clearSession(response);
    }
    return response;
  }

  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
  if (refreshed) {
    applySession(response, refreshed, request.cookies.get(REMEMBER_COOKIE)?.value === "1");
  }
  return response;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
