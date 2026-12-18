"use client";

import { ArrowRight, Building2, Layers3 } from "lucide-react";
import type { SystemVariant } from "@/features/catalog/types";
import { useBrands, useVariants } from "@/features/catalog/hooks";
import { ErrorState, EmptyState, LoadingPanel } from "@/components/shared/feedback";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export function StepSystem({
  brandCode,
  onBrandChange,
  variant,
  onSelectVariant,
  onNext,
}: {
  brandCode?: string;
  onBrandChange: (code?: string) => void;
  variant: SystemVariant | null;
  onSelectVariant: (variant: SystemVariant) => void;
  onNext: () => void;
}) {
  const brands = useBrands();
  const variants = useVariants(brandCode);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="eyebrow">Thương hiệu</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onBrandChange(undefined)}
            className={cn(
              "rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors",
              !brandCode
                ? "border-brand-950 bg-brand-950 text-white"
                : "border-border bg-card text-foreground/80 hover:border-brand-200",
            )}
          >
            Tất cả
          </button>
          {brands.data?.map((brand) => (
            <button
              key={brand.id}
              type="button"
              onClick={() => onBrandChange(brand.code)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors",
                brandCode === brand.code
                  ? "border-brand-950 bg-brand-950 text-white"
                  : "border-border bg-card text-foreground/80 hover:border-brand-200",
              )}
            >
              <Building2 className="size-3.5 opacity-70" />
              {brand.name}
            </button>
          ))}
        </div>
        {brands.isError ? (
          <ErrorState
            title="Không tải được thương hiệu"
            message={brands.error instanceof Error ? brands.error.message : undefined}
            onRetry={() => brands.refetch()}
          />
        ) : null}
      </div>

      <div className="space-y-2">
        <p className="eyebrow">Hệ nhôm</p>
        {variants.isLoading ? (
          <LoadingPanel label="Đang tải hệ nhôm…" />
        ) : variants.isError ? (
          <ErrorState
            title="Không tải được hệ nhôm"
            message={variants.error instanceof Error ? variants.error.message : undefined}
            onRetry={() => variants.refetch()}
          />
        ) : variants.data && variants.data.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {variants.data.map((item) => {
              const selected = variant?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectVariant(item)}
                  className={cn(
                    "group flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
                    selected
                      ? "border-brand-300 bg-brand-50/70 shadow-soft ring-1 ring-brand-200"
                      : "border-border bg-card hover:border-brand-200 hover:shadow-soft",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-xl",
                      selected ? "bg-brand-950 text-white" : "bg-muted text-brand-700",
                    )}
                  >
                    <Layers3 className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-brand-950">{item.name}</span>
                      <span className="rounded-md bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground ring-1 ring-border">
                        {item.code}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                      {item.ruleDir}
                      {item.glassThickness ? ` · kính ${formatNumber(item.glassThickness, 2)} mm` : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Layers3}
            title="Chưa có hệ nhôm nào"
            description="Đồng bộ rule tại trang Quy tắc BOM để tạo hệ nhôm và danh mục."
          />
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={onNext} disabled={!variant}>
          Tiếp tục
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
