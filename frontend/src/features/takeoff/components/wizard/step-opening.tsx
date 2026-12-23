"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Alert } from "@/components/shared/alert";
import { ArrowLeft, ArrowRight, Check, DoorOpen, DraftingCompass, KeyRound } from "lucide-react";
import type { OpeningType, SystemVariant } from "@/features/catalog/types";
import { useOpenings } from "@/features/catalog/hooks";
import { useRules } from "@/features/rules/hooks";
import { EmptyState, ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { ReadyBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { categoryName } from "@/lib/constants";
import { openingImage } from "@/features/takeoff/opening-images";
import { QuickConfig, type QuickConfigApply } from "./quick-config";

// Thời gian nhấn giữ trên màn cảm ứng trước khi hiện pop-up ảnh
const LONG_PRESS_MS = 350;

type PreviewState = { opening: OpeningType; rect: DOMRect };

export function StepOpening({
  variant,
  categoryCodes,
  selectedOpenings,
  lineCount,
  onToggle,
  onBack,
  onNext,
  onViewCart,
  onQuickConfig,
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
  onQuickConfig: (apply: QuickConfigApply) => void;
  canViewRules: boolean;
}) {
  const [continueAttempted, setContinueAttempted] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const recentTouchRef = useRef(false);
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

  // Kiểu mở không có ảnh -> để trống (không hiện pop-up)
  const showPreview = useCallback((opening: OpeningType, el: HTMLElement) => {
    if (!openingImage(opening)) return;
    setPreview({ opening, rect: el.getBoundingClientRect() });
  }, []);

  const hidePreview = useCallback(() => setPreview(null), []);

  function handleTouchStart(opening: OpeningType, el: HTMLElement) {
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => {
      pressTimerRef.current = null;
      showPreview(opening, el);
    }, LONG_PRESS_MS);
  }

  function cancelTouchPress() {
    if (pressTimerRef.current) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    setPreview(null);
  }

  // Cuộn trang hoặc bấm Esc thì đóng pop-up để ảnh không "tách rời" thẻ
  useEffect(() => {
    if (!preview) return;
    const onScroll = () => setPreview(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreview(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [preview]);

  useEffect(
    () => () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    },
    [],
  );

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
                  onClick={() => {
                    cancelTouchPress();
                    hidePreview();
                    onToggle(item);
                  }}
                  onMouseEnter={(e) => {
                    // Chạm tay trên di động cũng sinh sự kiện chuột ảo -> bỏ qua
                    if (recentTouchRef.current) return;
                    showPreview(item, e.currentTarget);
                  }}
                  onMouseLeave={hidePreview}
                  onFocus={(e) => showPreview(item, e.currentTarget)}
                  onBlur={hidePreview}
                  onTouchStart={(e) => {
                    recentTouchRef.current = true;
                    window.setTimeout(() => {
                      recentTouchRef.current = false;
                    }, 600);
                    handleTouchStart(item, e.currentTarget);
                  }}
                  onTouchMove={cancelTouchPress}
                  onTouchEnd={cancelTouchPress}
                  onTouchCancel={cancelTouchPress}
                  onContextMenu={(e) => {
                    if (preview) e.preventDefault();
                  }}
                  className={cn(
                    "flex select-none items-start gap-3 rounded-xl border p-4 text-left transition-all [-webkit-touch-callout:none]",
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

      {(openings.data ?? []).length > 0 ? (
        <details className="group rounded-xl border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <DraftingCompass className="size-4 text-brand-700" />
              Vẽ nhanh cấu hình 2D
              <span className="text-[11px] font-normal text-muted-foreground">
                — chia ô, đổi kiểu mở, hệ tự tìm rule
              </span>
            </span>
            <span className="text-[11px] text-muted-foreground group-open:hidden">Mở rộng</span>
            <span className="hidden text-[11px] text-muted-foreground group-open:inline">Thu gọn</span>
          </summary>
          <div className="border-t border-border/70 p-4">
            <QuickConfig openings={openings.data ?? []} onApply={onQuickConfig} />
          </div>
        </details>
      ) : null}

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

      {preview ? <OpeningPreviewPopover preview={preview} /> : null}
    </div>
  );
}

/**
 * Pop-up ảnh nổi: desktop hiện khi rê chuột, di động hiện khi nhấn giữ.
 * Render qua portal + position fixed nên không bị khung chứa cắt mất.
 */
function OpeningPreviewPopover({ preview }: { preview: PreviewState }) {
  const image = openingImage(preview.opening);
  if (!image) return null;

  const POPOVER_WIDTH = 240;
  const POPOVER_HEIGHT_ESTIMATE = 250;
  const rect = preview.rect;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const rawLeft = rect.left + rect.width / 2 - POPOVER_WIDTH / 2;
  const left = Math.min(Math.max(8, rawLeft), Math.max(8, vw - POPOVER_WIDTH - 8));
  const showAbove = rect.top > POPOVER_HEIGHT_ESTIMATE + 12;
  const top = showAbove ? rect.top - 8 : Math.min(rect.bottom + 8, Math.max(8, vh - POPOVER_HEIGHT_ESTIMATE));

  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 w-60 rounded-xl border border-border bg-card p-2 shadow-lift animate-in fade-in duration-150"
      style={{
        left,
        top,
        transform: showAbove ? "translate(0, -100%)" : "translate(0, 0)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={`Ảnh minh họa ${preview.opening.name}`}
        className="h-44 w-full rounded-lg bg-white object-contain p-1.5"
      />
      <p className="mt-1.5 line-clamp-2 px-1 text-xs font-semibold text-brand-950">
        {preview.opening.name}
      </p>
    </div>,
    document.body,
  );
}
