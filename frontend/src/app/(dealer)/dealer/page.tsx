"use client";

import Link from "next/link";
import { ArrowUpRight, FileText, Layers3, Plus, ReceiptText } from "lucide-react";
import { StatCard } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/feedback";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { useQuotations } from "@/features/quotation/hooks";
import { useTakeoffs } from "@/features/takeoff/hooks";
import { useVariants } from "@/features/catalog/hooks";
import { formatDateTime, formatVnd } from "@/lib/format";

export default function DealerDashboardPage() {
  const { user, can } = useAuth();
  const canQuotes = can("quotation.read");
  const canTakeoffs = can("takeoff.create");
  const canCatalog = can("catalog.read");
  const quotations = useQuotations(0, 6, canQuotes);
  const takeoffs = useTakeoffs(0, 5, canTakeoffs);
  const variants = useVariants(undefined, canCatalog);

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
        <div className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-300/90">
              Kênh đại lý · {today}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
              Xin chào, {user.displayName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-white/70">
              Bóc tách theo hệ nhôm, nhận báo giá tức thì và gửi khách hàng với BOM minh bạch.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canTakeoffs ? (
              <Button asChild variant="gold">
                <Link href="/dealer/takeoff/new">
                  <Plus className="size-4" />
                  Bóc tách & báo giá
                </Link>
              </Button>
            ) : null}
            {canCatalog ? (
              <Button
                asChild
                variant="outline"
                className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/dealer/catalog">
                  <Layers3 className="size-4" />
                  Danh mục
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Báo giá của tôi"
          value={canQuotes ? quotations.data?.totalElements ?? "—" : "—"}
          hint="Tổng số báo giá đã lập"
          icon={FileText}
          tone="gold"
        />
        <StatCard
          label="Bản bóc tách"
          value={canTakeoffs ? takeoffs.data?.totalElements ?? "—" : "—"}
          hint="Đã lưu trên hệ thống"
          icon={ReceiptText}
          tone="brand"
        />
        <StatCard
          label="Hệ nhôm"
          value={canCatalog ? variants.data?.length ?? "—" : "—"}
          hint="Có thể bóc tách"
          icon={Layers3}
          tone="sky"
        />
      </div>

      <div className="surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <h2 className="text-sm font-semibold text-brand-950">Báo giá gần đây</h2>
          {canQuotes ? (
            <Link href="/dealer/quotations" className="text-[11px] font-medium text-brand-700 hover:underline">
              Xem tất cả
            </Link>
          ) : null}
        </div>
        {canQuotes && quotations.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : quotations.data && quotations.data.content.length > 0 ? (
          <div className="divide-y divide-border/60">
            {quotations.data.content.map((item) => (
              <Link
                key={item.id}
                href={`/dealer/quotations/${item.id}`}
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
          </div>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="Chưa có báo giá nào"
            description="Bắt đầu bóc tách để tạo báo giá đầu tiên gửi khách."
            action={
              canTakeoffs ? (
                <Button asChild size="sm">
                  <Link href="/dealer/takeoff/new">
                    <Plus className="size-4" />
                    Bóc tách ngay
                  </Link>
                </Button>
              ) : null
            }
            className="py-10"
          />
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/dealer/takeoff/new" className="surface surface-hover flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <ReceiptText className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Tạo báo giá mới</span>
            <span className="block text-[11px] text-muted-foreground">Chọn hệ, nhập kích thước, xuất báo giá</span>
          </span>
          <ArrowUpRight className="size-4 text-muted-foreground" />
        </Link>
        <Link href="/dealer/catalog" className="surface surface-hover flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-gold-100 text-gold-700">
            <Layers3 className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Xem danh mục</span>
            <span className="block text-[11px] text-muted-foreground">Hệ nhôm, kiểu mở và thanh nhôm</span>
          </span>
          <ArrowUpRight className="size-4 text-muted-foreground" />
        </Link>
      </div>
    </div>
  );
}
