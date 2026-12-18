import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AuthResponse, SessionUser } from "@/features/auth/types";
import { homePath } from "@/lib/auth/roles";
import {
  ACCESS_COOKIE,
  HOME_COOKIE,
  REMEMBER_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_DAYS,
  USER_COOKIE,
} from "./constants";

export function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/+$/, "");
}

export function decodeUser(raw: string | undefined | null): SessionUser | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    try {
      return JSON.parse(decodeURIComponent(raw)) as SessionUser;
    } catch {
      return null;
    }
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return decodeUser(store.get(USER_COOKIE)?.value);
}

export function applySession(response: NextResponse, auth: AuthResponse, remember = true): void {
  const secure = process.env.NODE_ENV === "production";
  const base = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };
  const sessionSeconds = remember ? REFRESH_COOKIE_DAYS * 24 * 60 * 60 : undefined;
  const persistent = sessionSeconds ? { maxAge: sessionSeconds } : {};
  response.cookies.set(ACCESS_COOKIE, auth.accessToken, {
    ...base,
    ...persistent,
    maxAge: remember ? Math.max(auth.expiresIn, 60) : undefined,
  });
  response.cookies.set(REFRESH_COOKIE, auth.refreshToken, {
    ...base,
    ...persistent,
  });
  response.cookies.set(USER_COOKIE, JSON.stringify(auth.user), {
    ...base,
    ...persistent,
  });
  response.cookies.set(HOME_COOKIE, homePath(auth.user), {
    ...base,
    ...persistent,
  });
  response.cookies.set(REMEMBER_COOKIE, remember ? "1" : "0", {
    ...base,
    ...persistent,
  });
}

export function clearSession(response: NextResponse): void {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, USER_COOKIE, HOME_COOKIE, REMEMBER_COOKIE]) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
}

export function sessionProblem(status: number, code: string, detail: string): NextResponse {
  return NextResponse.json(
    {
      type: `urn:boctach:error:${code.toLowerCase()}`,
      title: "Không thể xác thực",
      status,
      detail,
      code,
    },
    { status },
  );
}

const inflightRefreshes = new Map<string, Promise<AuthResponse | null>>();

/** Xoay vòng refresh token, gộp các request 401 đồng thời để tránh thu hồi chéo. */
export function refreshSession(rawRefreshToken: string | undefined): Promise<AuthResponse | null> {
  if (!rawRefreshToken) return Promise.resolve(null);
  const existing = inflightRefreshes.get(rawRefreshToken);
  if (existing) return existing;

  const job = (async () => {
    try {
      const response = await fetch(`${backendUrl()}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: rawRefreshToken }),
        cache: "no-store",
      });
      if (!response.ok) return null;
      return (await response.json()) as AuthResponse;
    } catch {
      return null;
    } finally {
      inflightRefreshes.delete(rawRefreshToken);
    }
  })();

  inflightRefreshes.set(rawRefreshToken, job);
  return job;
}
