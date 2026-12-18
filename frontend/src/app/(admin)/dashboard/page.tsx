"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardList,
  Cog,
  DoorOpen,
  FileText,
  Layers2,
  Layers3,
  Plus,
  ReceiptText,
  Wrench,
} from "lucide-react";
import { StatCard } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/feedback";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { useQuotations } from "@/features/quotation/hooks";
import { useTakeoffs } from "@/features/takeoff/hooks";
import { useRules } from "@/features/rules/hooks";
import { useVariants } from "@/features/catalog/hooks";
import { formatDateTime, formatVnd } from "@/lib/format";

export default function DashboardPage() {
  const { user, can } = useAuth();
  const canQuotes = can("quotation.read");
  const canTakeoffs = can("takeoff.create");
  const canRules = can("rule.read");
  const canCatalog = can("catalog.read");

  const quotations = useQuotations(0, 5, canQuotes);
  const takeoffs = useTakeoffs(0, 5, canTakeoffs);
  const rules = useRules(canRules);
  const variants = useVariants(undefined, canCatalog);

  const readyRules = rules.data?.filter((rule) => rule.ready).length ?? 0;
  const today = new Date().toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-brand-950 p-6 text-white shadow-lift sm:p-7">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.07]" />
        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-300/90">{today}</p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
              Xin chào, {user.displayName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-white/70">
              Bóc tách chính xác theo rule YAML, chấm giá theo bảng giá hiệu lực và xuất báo giá
              trong một luồng duy nhất.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canTakeoffs ? (
              <Button asChild variant="gold">
                <Link href="/takeoff/new">
                  <Plus className="size-4" />
                  Bóc tách mới
                </Link>
              </Button>
            ) : null}
            {canQuotes ? (
              <Button asChild variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                <Link href="/quotations">
                  <ReceiptText className="size-4" />
                  Xem báo giá
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Báo giá"
          value={canQuotes ? quotations.data?.totalElements ?? "—" : "—"}
          hint="Tổng số báo giá đã lập"
          icon={FileText}
          tone="gold"
        />
        <StatCard
          label="Bản bóc tách"
          value={canTakeoffs ? takeoffs.data?.totalElements ?? "—" : "—"}
          hint="BOM snapshot đã lưu"
          icon={ClipboardList}
          tone="brand"
        />
        <StatCard
          label="Rule đủ BOM"
          value={canRules ? `${readyRules}/${rules.data?.length ?? 0}` : "—"}
          hint="Sẵn sàng bóc tách"
          icon={Cog}
          tone="emerald"
        />
        <StatCard
          label="Hệ nhôm"
          value={canCatalog ? variants.data?.length ?? "—" : "—"}
          hint="Đang kinh doanh"
          icon={Layers3}
          tone="sky"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <RecentCard
          title="Báo giá gần đây"
          href={canQuotes ? "/quotations" : undefined}
          loading={canQuotes && quotations.isLoading}
          empty="Chưa có báo giá nào"
        >
          {quotations.data?.content.map((item) => (
            <Link
              key={item.id}
              href={`/quotations/${item.id}`}
              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-foreground">{item.customerName}</p>
                <p className="text-[11px] text-muted-foreground">
                  <span className="font-mono">{item.code}</span> · {formatDateTime(item.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-sm font-semibold tabular-nums">{formatVnd(item.totalAmount)}</span>
                <StatusBadge status={item.status} />
              </div>
            </Link>
          ))}
        </RecentCard>

        <RecentCard
          title="Bóc tách gần đây"
          href={canTakeoffs ? "/takeoffs" : undefined}
          loading={canTakeoffs && takeoffs.isLoading}
          empty="Chưa có bản bóc tách nào"
        >
          {takeoffs.data?.content.map((item) => (
            <Link
              key={item.id}
              href={`/takeoffs/${item.id}`}
              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
            >
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-foreground">{item.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  <span className="font-mono">{item.code}</span> · {formatDateTime(item.createdAt)}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </Link>
          ))}
        </RecentCard>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-brand-950">Truy cập nhanh</h2>
          {canRules ? (
            <Button asChild variant="link" size="sm">
              <Link href="/rules">
                Quy tắc BOM
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickTile href="/catalog/systems" icon={Layers3} title="Hệ nhôm" hint="Thương hiệu & hệ" />
          <QuickTile href="/catalog/glass" icon={Layers2} title="Kính" hint="Giá theo m²" />
          <QuickTile href="/catalog/panels" icon={DoorOpen} title="Panel" hint="Vách & cửa" />
          <QuickTile href="/catalog/accessories" icon={Wrench} title="Phụ kiện" hint="Nhôm, inox" />
        </div>
      </section>

      {canRules && rules.data && rules.data.some((rule) => !rule.ready) ? (
        <div className="surface flex flex-wrap items-center justify-between gap-3 border-gold-300/60 bg-gold-100/40 px-4 py-3">
          <p className="text-[12.5px] text-gold-800">
            Một số rule chưa đủ BOM — kiểm tra trước khi bóc tách các kiểu mở tương ứng.
          </p>
          <Link
            href="/rules"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-gold-800 hover:underline"
          >
            Xem rule
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function RecentCard({
  title,
  href,
  loading,
  empty,
  children,
}: {
  title: string;
  href?: string;
  loading?: boolean;
  empty: string;
  children: React.ReactNode;
}) {
  const hasContent = Array.isArray(children) ? children.some(Boolean) : Boolean(children);
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <h2 className="text-sm font-semibold text-brand-950">{title}</h2>
        {href ? (
          <Link href={href} className="text-[11px] font-medium text-brand-700 hover:underline">
            Xem tất cả
          </Link>
        ) : null}
      </div>
      {loading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-9 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : hasContent ? (
        <div className="divide-y divide-border/60">{children}</div>
      ) : (
        <EmptyState icon={ReceiptText} title={empty} className="py-8" />
      )}
    </div>
  );
}

function QuickTile({
  href,
  icon: Icon,
  title,
  hint,
}: {
  href: string;
  icon: typeof Layers3;
  title: string;
  hint: string;
}) {
  return (
    <Link href={href} className="surface surface-hover flex items-center gap-3 p-4">
      <span className="grid size-9 place-items-center rounded-xl bg-muted text-brand-700">
        <Icon className="size-[17px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-foreground">{title}</span>
        <span className="block text-[11px] text-muted-foreground">{hint}</span>
      </span>
      <ArrowUpRight className="size-4 text-muted-foreground" />
    </Link>
  );
}
