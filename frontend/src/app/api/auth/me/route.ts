import { NextResponse } from "next/server";
import { getSessionUser, sessionProblem } from "@/lib/auth/session";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return sessionProblem(401, "UNAUTHORIZED", "Cần đăng nhập để thực hiện thao tác này");
  }
  return NextResponse.json({ user });
}
