"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChevronDown, LogOut, Menu, Plus, Settings, UserRound } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authApi } from "@/features/auth/api";
import { navFor } from "@/lib/navigation";
import { roleLabel } from "@/lib/auth/roles";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

function useCurrentPage(variant: "admin" | "dealer") {
  const pathname = usePathname();
  const t = useTranslations("nav");
  return useMemo(() => {
    const sections = navFor(variant);
    let best: { section: string; item: string; href: string } | null = null;
    for (const section of sections) {
      for (const item of section.items) {
        if (!item.href) continue;
        const matches =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        if (matches && (!best || item.href.length > best.href.length)) {
          best = {
            section: t(`sections.${section.key}`),
            item: t(`items.${item.key}`),
            href: item.href,
          };
        }
      }
    }
    return best;
  }, [pathname, t, variant]);
}

export function Header({ variant }: { variant: "admin" | "dealer" }) {
  const router = useRouter();
  const t = useTranslations("common");
  const { user, can } = useAuth();
  const current = useCurrentPage(variant);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const quickCreateHref = variant === "dealer" ? "/dealer/takeoff/new" : "/takeoff/new";
  const quickCreateLabel = variant === "dealer" ? "Tạo báo giá" : "Tạo bóc tách";
  const primaryRole = user.roles[0];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Cookie phiên vẫn được xoá ở route BFF.
    } finally {
      window.location.assign("/login");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1480px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="focus-ring grid size-9 place-items-center rounded-lg border border-border bg-card text-foreground lg:hidden"
          aria-label="Mở menu"
        >
          <Menu className="size-4" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="hidden text-[11px] font-medium text-muted-foreground sm:block">
            {current?.section ?? "BOSSGroup"}
          </p>
          <p className="truncate text-[15px] font-semibold tracking-tight text-brand-950">
            {current?.item ?? "BOSSGroup"}
          </p>
        </div>

        {can("takeoff.create") ? (
          <Button asChild size="sm" variant="subtle" className="hidden md:inline-flex">
            <Link href={quickCreateHref}>
              <Plus className="size-3.5" />
              {quickCreateLabel}
            </Link>
          </Button>
        ) : null}

        <span className="hidden rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground xl:inline">
          MST/Chi nhánh: <span className="font-semibold text-foreground">{user.tenantCode}</span>
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="focus-ring flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2 text-left transition-colors hover:bg-muted"
            >
              <span className="grid size-8 place-items-center rounded-full bg-brand-950 text-[11px] font-semibold text-white">
                {initials(user.displayName)}
              </span>
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-[140px] truncate text-[13px] font-semibold text-foreground">
                  {user.displayName}
                </span>
                <span className="block text-[10px] text-muted-foreground">
                  {primaryRole ? roleLabel(primaryRole) : user.username}
                </span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="normal-case tracking-normal">
              <span className="block text-[13px] font-semibold text-foreground">
                {user.displayName}
              </span>
              <span className="block text-[11px] font-normal text-muted-foreground">
                @{user.username} · {user.tenantCode}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/settings")}>
              <UserRound />
              Thông tin tài khoản
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/settings")}>
              <Settings />
              Cài đặt
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={loggingOut}
              onSelect={() => {
                toast.promise(handleLogout(), { loading: "Đang đăng xuất…" });
              }}
              className="text-red-600 focus:bg-red-50 focus:text-red-700"
            >
              <LogOut className="!text-red-500" />
              {t("logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="border-none bg-transparent p-0">
          <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
          <Sidebar variant={variant} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  );
}

export function AppBreadcrumb({ variant }: { variant: "admin" | "dealer" }) {
  const current = useCurrentPage(variant);
  return (
    <span className={cn("text-xs text-muted-foreground")}>
      {current?.section} / <span className="font-medium text-foreground">{current?.item}</span>
    </span>
  );
}
