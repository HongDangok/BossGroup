import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getSessionUser } from "@/lib/auth/session";
import { isDealer } from "@/lib/auth/roles";

export default async function DealerLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isDealer(user)) redirect("/dashboard");

  return (
    <AppShell user={user} variant="dealer">
      {children}
    </AppShell>
  );
}
