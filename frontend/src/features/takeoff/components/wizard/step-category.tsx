"use client";

import { ArrowLeft, ArrowRight, Check, FolderTree, Ruler } from "lucide-react";
import type { SystemVariant } from "@/features/catalog/types";
import { useCategories, useOpenings } from "@/features/catalog/hooks";
import { EmptyState, ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { Button } from "@/components/ui/button";
import { CATEGORY_NAMES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StepCategory({
  variant,
  categoryCodes,
  onToggle,
  onBack,
  onNext,
}: {
  variant: SystemVariant;
  categoryCodes: string[];
  onToggle: (code: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const categories = useCategories();
  const openings = useOpenings(variant.code);

  const countByCategory = new Map<string, number>();
  for (const opening of openings.data ?? []) {
    countByCategory.set(opening.categoryCode, (countByCategory.get(opening.categoryCode) ?? 0) + 1);
  }

  const known = categories.data ?? [];
  const codes = known.length > 0 ? known.map((item) => item.code) : [...countByCategory.keys()];

  return (
    <div className="space-y-5">
      {openings.isLoading ? (
        <LoadingPanel label="Đang tải danh mục của hệ…" />
      ) : openings.isError ? (
        <ErrorState
          title="Không tải được danh mục"
          message={openings.error instanceof Error ? openings.error.message : undefined}
          onRetry={() => openings.refetch()}
        />
      ) : codes.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="Hệ này chưa có kiểu mở nào"
          description="Kiểm tra lại rule YAML hoặc chạy đồng bộ rule để cập nhật danh mục."
        />
      ) : (
        <>
          <div className="mb-3 text-xs text-muted-foreground">
            Chọn một hoặc nhiều danh mục; từng sản phẩm sẽ nhập kích thước và số lượng riêng.
            {categoryCodes.length > 0 ? ` Đã chọn ${categoryCodes.length}.` : ""}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {codes.map((code) => {
              const count = countByCategory.get(code) ?? 0;
              const disabled = count === 0;
              const selected = categoryCodes.includes(code);
              const name =
                known.find((item) => item.code === code)?.name ?? CATEGORY_NAMES[code] ?? code;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => onToggle(code)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
                    selected
                      ? "border-brand-300 bg-brand-50/70 shadow-soft ring-1 ring-brand-200"
                      : "border-border bg-card hover:border-brand-200 hover:shadow-soft",
                    disabled && "cursor-not-allowed opacity-50 hover:border-border hover:shadow-none",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-xl",
                          selected ? "bg-brand-950 text-white" : "bg-muted text-brand-700",
                        )}
                      >
                        {selected ? <Check className="size-[18px]" /> : <FolderTree className="size-[18px]" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-brand-950">{name}</span>
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Ruler className="size-3" />
                          {disabled ? "Chưa có rule" : `${count} kiểu mở`}
                        </span>
                      </span>
                    </span>
                  </span>
                  <CategoryIllustration code={code} name={name} />
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Quay lại
        </Button>
        <Button onClick={onNext} disabled={categoryCodes.length === 0}>
          Tiếp tục
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function CategoryIllustration({ code, name }: { code: string; name: string }) {
  return (
    <span className="grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-50 p-1.5">
      <svg
        viewBox="0 0 80 96"
        role="img"
        aria-label={`Minh họa ${name}`}
        className="h-full w-full text-brand-700"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      >
        <rect x="10" y="6" width="60" height="84" rx="2" fill="white" stroke="#cbd5e1" />
        {code === "cua-di" ? (
          <>
            <rect x="17" y="12" width="46" height="72" rx="1" className="fill-brand-50" />
            <path d="M40 12v72M20 16h16v64H20zM44 16h16v64H44z" />
            <path d="M36 49h2M42 49h2" strokeWidth="3" />
          </>
        ) : null}
        {code === "cua-so" ? (
          <>
            <rect x="16" y="16" width="48" height="64" rx="1" className="fill-brand-50" />
            <path d="M16 48h48M40 16v64M20 20h16v24H20zM44 20h16v24H44zM20 52h16v24H20zM44 52h16v24H44z" />
          </>
        ) : null}
        {code === "vach-kinh-co-khung" ? (
          <>
            <rect x="15" y="14" width="50" height="68" rx="1" className="fill-brand-50" />
            <path d="M31.5 14v68M48.5 14v68M15 48h50" />
            <path d="M19 18h9v26h-9zM36 18h9v26h-9zM52 18h9v26h-9z" opacity=".45" />
          </>
        ) : null}
        {code === "vach-kinh-khong-khung" ? (
          <>
            <path d="M16 15h48v66H16z" className="fill-brand-50" />
            <path d="M40 15v66M19 18h18v60H19zM43 18h18v60H43z" />
            <path d="M13 13h5v5h-5zM62 13h5v5h-5zM13 78h5v5h-5zM62 78h5v5h-5z" fill="#cbd5e1" stroke="none" />
          </>
        ) : null}
        {code === "vach-nhom-khong-kinh" ? (
          <>
            <rect x="16" y="14" width="48" height="68" rx="1" className="fill-brand-50" />
            <path d="M16 36h48M16 59h48M31.5 14v68M48.5 14v68" />
            <path d="M20 18h8v14h-8zM36 18h9v14h-9zM52 18h8v14h-8zM20 40h8v15h-8zM36 40h9v15h-9zM52 40h8v15h-8z" opacity=".4" />
          </>
        ) : null}
        {!Object.prototype.hasOwnProperty.call(CATEGORY_NAMES, code) ? (
          <>
            <rect x="16" y="14" width="48" height="68" rx="1" className="fill-brand-50" />
            <path d="M32 14v68M48 14v68M16 48h48" />
          </>
        ) : null}
      </svg>
    </span>
  );
}
