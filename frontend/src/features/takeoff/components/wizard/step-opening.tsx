"use client";

import { useState } from "react";
import { Alert } from "@/components/shared/alert";
import { ArrowLeft, ArrowRight, Check, DoorOpen, KeyRound } from "lucide-react";
import type { OpeningType, SystemVariant } from "@/features/catalog/types";
import { useOpenings } from "@/features/catalog/hooks";
import { useRules } from "@/features/rules/hooks";
import { EmptyState, ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { ReadyBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { categoryName } from "@/lib/constants";

export function StepOpening({
  variant,
  categoryCodes,
  selectedOpenings,
  lineCount,
  onToggle,
  onBack,
  onNext,
  onViewCart,
  canViewRules,
}: {
  variant: SystemVariant;
  categoryCodes: string[];
  selectedOpenings: OpeningType[];
  lineCount: number;
  onToggle: (opening: OpeningType) => void;
  onBack: () => void;
  onNext: () => void;
  onViewCart: () => void;
  canViewRules: boolean;
}) {
  const [continueAttempted, setContinueAttempted] = useState(false);
  const openings = useOpenings(variant.code);
  const rules = useRules(canViewRules);
  const ruleMap = new Map(
    (canViewRules ? rules.data ?? [] : []).map((rule) => [rule.code, rule]),
  );
  const filtered = (openings.data ?? []).filter((item) =>
    categoryCodes.includes(item.categoryCode),
  );
  const selectedIds = new Set(selectedOpenings.map((item) => item.id));
  const missingCategories = categoryCodes.filter(
    (code) => !selectedOpenings.some((item) => item.categoryCode === code),
  );

  function continueToDimensions() {
    setContinueAttempted(true);
    if (selectedOpenings.length === 0 || missingCategories.length > 0) return;
    setContinueAttempted(false);
    onNext();
  }

  return (
    <div className="space-y-5">
      {openings.isLoading ? (
        <LoadingPanel label="Đang tải kiểu mở…" />
      ) : openings.isError ? (
        <ErrorState
          title="Không tải được kiểu mở"
          message={openings.error instanceof Error ? openings.error.message : undefined}
          onRetry={() => openings.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="Danh mục này chưa có kiểu mở"
          description="Chọn danh mục khác hoặc bổ sung rule cho hệ nhôm này."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Chọn một hoặc nhiều kiểu mở. Mỗi danh mục đã chọn cần có ít nhất một kiểu mở.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => {
              const rule = ruleMap.get(item.ruleCode);
              const selected = selectedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggle(item)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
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
                    {selected ? <Check className="size-[18px]" /> : <DoorOpen className="size-[18px]" />}
                  </span>
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="block text-sm font-semibold text-brand-950">{item.name}</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">
                        {categoryName(item.categoryCode)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        <KeyRound className="size-2.5" />
                        {item.ruleCode}
                      </span>
                      {rule ? <ReadyBadge ready={rule.ready} /> : null}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {continueAttempted && selectedOpenings.length === 0 ? (
        <Alert tone="warning" title="Chưa chọn kiểu mở">
          Hãy chọn ít nhất một kiểu mở để tiếp tục.
        </Alert>
      ) : null}
      {selectedOpenings.length > 0 && missingCategories.length > 0 ? (
        <Alert tone="warning" title="Chưa chọn đủ kiểu mở">
          Hãy chọn ít nhất một kiểu mở cho mỗi danh mục:{" "}
          {missingCategories.map(categoryName).join(", ")}.
        </Alert>
      ) : null}

      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Quay lại
        </Button>
        <div className="flex gap-2">
          {lineCount > 0 ? (
            <Button variant="outline" onClick={onViewCart}>
              Xem giỏ ({lineCount})
            </Button>
          ) : null}
          <Button onClick={continueToDimensions}>
            Nhập kích thước{selectedOpenings.length > 0 ? ` (${selectedOpenings.length})` : ""}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
