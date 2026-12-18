"use client";

import {
  BarChart3,
  Boxes,
  Calculator,
  ClipboardCheck,
  CircuitBoard,
  ClipboardList,
  Factory,
  FilePlus2,
  FileText,
  Layers,
  LayoutDashboard,
  PanelsTopLeft,
  Scissors,
  Settings,
  SquareStack,
  Truck,
  Workflow,
  Wrench,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/providers/auth-provider";
import { BrandMark } from "@/components/layout/brand-mark";
import { navFor } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  dealerDashboard: LayoutDashboard,
  takeoffs: ClipboardList,
  newTakeoff: FilePlus2,
  takeoffDrawing: CircuitBoard,
  quotations: FileText,
  systems: Layers,
  glass: SquareStack,
  panels: PanelsTopLeft,
  accessories: Wrench,
  rules: Workflow,
  cutting: Scissors,
  orders: ClipboardCheck,
  production: Factory,
  inventory: Boxes,
  purchasing: Truck,
  reports: BarChart3,
  settings: Settings,
  accounts: UserRound,
  dealerTakeoff: Calculator,
  dealerQuotations: FileText,
  dealerCatalog: Boxes,
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard" || href === "/dealer") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({
  variant,
  onNavigate,
  className,
}: {
  variant: "admin" | "dealer";
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const { user, can } = useAuth();

  const sections = navFor(variant)
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => can(item.permission)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#081226] via-[#0b1a33] to-[#081226] text-slate-200",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(80%_100%_at_50%_0%,rgba(59,130,246,0.24),transparent)]" />
      <div className="relative flex items-center gap-3 px-5 pb-5 pt-6">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-tight text-white">BOSSGroup</p>
          <p className="truncate text-[11px] text-slate-400">Bóc tách nhôm kính</p>
        </div>
      </div>

      <div className="relative mx-3 mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Chi nhánh</p>
          <p className="truncate text-xs font-medium text-slate-200">{user.tenantCode}</p>
        </div>
        <span className="rounded-md bg-gold-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold-300">
          R1
        </span>
      </div>

      <nav className="relative flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin">
        {sections.map((section) => (
          <div key={section.key}>
            <p className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              {t(`sections.${section.key}`)}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.key] ?? LayoutDashboard;
                const label = t(`items.${item.key}`);

                if (item.soon || !item.href) {
                  return (
                    <li key={item.key}>
                      <div className="flex cursor-default items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-500">
                        <Icon className="size-4 text-slate-600" />
                        <span className="flex-1">{label}</span>
                        <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                          {t("comingSoon")}
                        </span>
                      </div>
                    </li>
                  );
                }

                const active = isActive(pathname, item.href);
                return (
                  <li key={item.key} className="relative">
                    {active ? (
                      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-400" />
                    ) : null}
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-white/[0.09] text-white"
                          : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 transition-colors",
                          active ? "text-gold-400" : "text-slate-500 group-hover:text-slate-300",
                        )}
                      />
                      <span className="flex-1">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Lõi bóc tách &amp; báo giá</span>
            <span className="font-semibold text-gold-300">R1</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-brand-400 to-gold-400" />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Quy tắc đồng bộ từ YAML · Golden-master CI
          </p>
        </div>
      </div>
    </div>
  );
}
