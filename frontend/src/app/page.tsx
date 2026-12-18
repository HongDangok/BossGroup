import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { homePath } from "@/lib/auth/roles";

export default async function RootPage() {
  const user = await getSessionUser();
  redirect(user ? homePath(user) : "/login");
}
