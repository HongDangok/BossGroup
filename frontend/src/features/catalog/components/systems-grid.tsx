"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Layers3, Search } from "lucide-react";
import { useBrands, useVariants } from "@/features/catalog/hooks";
import { EmptyState, ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/format";

export function SystemsGrid({ detailBase }: { detailBase: string }) {
  const [keyword, setKeyword] = useState("");
  const brands = useBrands();
  const variants = useVariants();

  const groups = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    const list = (variants.data ?? []).filter((item) => {
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query) ||
        item.ruleDir.toLowerCase().includes(query)
      );
    });
    const map = new Map<string, typeof list>();
    for (const item of list) {
      const brandCode = item.ruleDir.includes("/") ? item.ruleDir.split("/")[0] : "other";
      map.set(brandCode, [...(map.get(brandCode) ?? []), item]);
    }
    return [...map.entries()];
  }, [variants.data, keyword]);

  const brandName = (code: string) =>
    brands.data?.find((brand) => brand.code === code)?.name ?? code;

  if (variants.isLoading) return <LoadingPanel label="Đang tải hệ nhôm…" />;
  if (variants.isError) {
    return (
      <ErrorState
        title="Không tải được hệ nhôm"
        message={variants.error instanceof Error ? variants.error.message : undefined}
        onRetry={() => variants.refetch()}
      />
    );
  }
  if (!variants.data || variants.data.length === 0) {
    return (
      <EmptyState
        icon={Layers3}
        title="Danh mục hệ nhôm đang trống"
        description="Chạy đồng bộ rule YAML tại trang Quy tắc BOM để tạo thương hiệu, hệ nhôm và kiểu mở."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm hệ nhôm, mã hoặc thư mục rule…"
          className="pl-9"
          aria-label="Tìm hệ nhôm"
        />
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Search} title="Không tìm thấy hệ nhôm phù hợp" />
      ) : (
        groups.map(([brandCode, items]) => (
          <section key={brandCode} className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-brand-950">{brandName(brandCode)}</h2>
              <Badge variant="muted">{items.length} hệ</Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((variant) => (
                <Link
                  key={variant.id}
                  href={`${detailBase}/${variant.code}`}
                  className="group surface surface-hover flex items-start gap-3 p-4"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Layers3 className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-brand-950">
                        {variant.name}
                      </span>
                      <ArrowUpRight className="size-4 text-muted-foreground transition-colors group-hover:text-brand-700" />
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                      <span className="font-mono">{variant.code}</span> · {variant.ruleDir}
                    </span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">
                      {variant.glassThickness
                        ? `Kính ${formatNumber(variant.glassThickness, 2)} mm`
                        : "Chưa cấu hình độ dày kính"}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
