"use client";

import { AuthProvider } from "@/components/providers/auth-provider";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import type { SessionUser } from "@/features/auth/types";

export function AppShell({
  user,
  variant,
  children,
}: {
  user: SessionUser;
  variant: "admin" | "dealer";
  children: React.ReactNode;
}) {
  return (
    <AuthProvider user={user}>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] shadow-sidebar lg:block">
          <Sidebar variant={variant} />
        </aside>

        <div className="flex min-h-screen flex-col lg:pl-[272px]">
          <Header variant={variant} />
          <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="animate-fade-up">{children}</div>
          </main>
          <footer className="mx-auto flex w-full max-w-[1480px] flex-col gap-1 px-4 pb-6 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} BOSSGroup · Hệ thống bóc tách nhôm kính</span>
            <span>Release R1 · BFF cookie httpOnly · PostgreSQL RLS</span>
          </footer>
        </div>
      </div>
    </AuthProvider>
  );
}
