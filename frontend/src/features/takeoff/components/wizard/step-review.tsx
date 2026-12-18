"use client";

import { useState } from "react";
import {
  ChevronDown,
  ClipboardCheck,
  FileText,
  Loader2,
  Plus,
  ReceiptText,
  Scissors,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import type { CuttingRunView, TakeoffLineInput } from "@/features/takeoff/types";
import type { WizardLine } from "./types";
import { QuotationDialog } from "@/features/quotation/components/quotation-dialog";
import { SaveTakeoffDialog } from "@/features/takeoff/components/save-takeoff-dialog";
import { BomView } from "@/features/takeoff/components/bom-view";
import { dimensionsLabel } from "@/features/takeoff/components/takeoff-line-card";
import { Alert } from "@/components/shared/alert";
import { EmptyState } from "@/components/shared/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { categoryName } from "@/lib/constants";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StepReview({
  lines,
  subtotal,
  quoteLines,
  warnings,
  canSaveTakeoff,
  canQuote,
  quotesBase,
  cuttingRun,
  cuttingPending,
  cuttingError,
  onRemove,
  onQuantity,
  onBack,
  onAddMore,
  onOptimizeCutting,
}: {
  lines: WizardLine[];
  subtotal: number;
  quoteLines: TakeoffLineInput[];
  warnings: string[];
  canSaveTakeoff: boolean;
  canQuote: boolean;
  quotesBase: string;
  cuttingRun: CuttingRunView | null;
  cuttingPending: boolean;
  cuttingError: string | null;
  onRemove: (key: string) => void;
  onQuantity: (key: string, quantity: number) => void;
  onBack: () => void;
  onAddMore: () => void;
  onOptimizeCutting: () => void;
}) {
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="Giỏ bóc tách đang trống"
        description="Quay lại bước kích thước để thêm sản phẩm vào giỏ."
        action={
          <Button variant="outline" onClick={onBack}>
            Quay lại
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {lines.map((line, index) => (
          <ReviewLine
            key={line.key}
            line={line}
            index={index}
            onRemove={() => onRemove(line.key)}
            onQuantity={(quantity) => onQuantity(line.key, quantity)}
          />
        ))}
      </div>

      {warnings.length > 0 ? (
        <Alert tone="warning" title={`${warnings.length} hạng mục chưa có giá trong bảng giá`}>
          {warnings.slice(0, 4).join(" · ")}
          {warnings.length > 4 ? " …" : ""}
        </Alert>
      ) : null}

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-brand-950">Tối ưu cắt nhôm</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Gộp tất cả sản phẩm, ưu tiên dùng đoạn dư cùng mã profile trước khi mở cây mới.
            </p>
          </div>
          <Button
            variant={cuttingRun ? "outline" : "secondary"}
            onClick={onOptimizeCutting}
            disabled={cuttingPending || Boolean(cuttingRun)}
          >
            {cuttingPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Scissors className="size-4" />
            )}
            {cuttingPending
              ? "Đang tối ưu…"
              : cuttingRun
                ? "Đã lưu phiếu cắt"
                : "Tối ưu cắt & lưu đoạn dư"}
          </Button>
        </div>
        {cuttingError ? (
          <Alert tone="danger" title="Không tối ưu được">
            {cuttingError}
          </Alert>
        ) : null}
        {cuttingRun ? <CuttingPlanDetails plan={cuttingRun} /> : null}
      </div>

      <div className="rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Số dòng</span>
          <span className="font-medium tabular-nums">{lines.length}</span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Tổng số bộ</span>
          <span className="font-medium tabular-nums">
            {formatNumber(lines.reduce((sum, line) => sum + line.quantity, 0))}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
          <span className="font-semibold">Tạm tính (chưa VAT)</span>
          <span className="text-lg font-semibold tabular-nums text-brand-950">
            {warnings.length > 0 ? "Chưa đủ giá" : formatVnd(subtotal)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Giá theo bảng giá hiệu lực tại thời điểm báo giá; VAT và chiết khấu nhập ở bước tạo báo giá.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" onClick={onBack}>
          <ChevronDown className="size-4 rotate-90" />
          Quay lại
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onAddMore}>
            <Plus className="size-4" />
            Thêm dòng khác
          </Button>
          {canSaveTakeoff ? (
            <Button variant="subtle" onClick={() => setSaveOpen(true)}>
              <ClipboardCheck className="size-4" />
              Lưu bóc tách
            </Button>
          ) : null}
          {canQuote ? (
            <Button variant="gold" onClick={() => setQuoteOpen(true)}>
              <FileText className="size-4" />
              Tạo báo giá
            </Button>
          ) : null}
        </div>
      </div>

      <QuotationDialog
        open={quoteOpen}
        onOpenChange={setQuoteOpen}
        lines={quoteLines}
        subtotal={subtotal}
        redirectBase={quotesBase}
      />
      <SaveTakeoffDialog open={saveOpen} onOpenChange={setSaveOpen} lines={quoteLines} />
    </div>
  );
}

function CuttingPlanDetails({ plan }: { plan: CuttingRunView }) {
  return (
    <div className="mt-4 space-y-3">
      <div className="grid gap-2 text-center text-[11px] sm:grid-cols-4">
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="font-semibold">{plan.newStockBars}</p>
          <p className="text-muted-foreground">Cây mới</p>
        </div>
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="font-semibold">{plan.previousRemnantsUsed}</p>
          <p className="text-muted-foreground">Đoạn dư đã dùng</p>
        </div>
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="font-semibold">{formatNumber(plan.kerfLossMm)} mm</p>
          <p className="text-muted-foreground">Hao lưỡi ({plan.kerfMm} mm/lần cắt)</p>
        </div>
        <div className="rounded-lg bg-muted/40 p-2">
          <p className="font-semibold">{plan.remnantsSaved}</p>
          <p className="text-muted-foreground">Đoạn dư lưu cho lần sau</p>
        </div>
      </div>
      {plan.scrapMm > 0 ? (
        <Alert tone="warning" title="Phế liệu không còn cắt được">
          {formatNumber(plan.scrapMm)} mm
        </Alert>
      ) : null}
      {plan.bars.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Các sản phẩm này không cần cắt thanh nhôm.
        </p>
      ) : (
        <div className="space-y-2">
          {plan.bars.map((bar, index) => (
            <div
              key={`${bar.variantCode}-${bar.profileCode}-${index}`}
              className="rounded-lg border border-border/70 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-brand-950">
                  {bar.profileCode} · {bar.profileName}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {bar.sourceRemnantId ? "Dùng đoạn dư đã lưu" : "Cây mới"} ·{" "}
                  {formatNumber(bar.initialLengthMm)} mm
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {bar.pieces.map((piece, pieceIndex) => (
                  <span
                    key={`${piece.ruleCode}-${piece.role}-${pieceIndex}`}
                    className="rounded-md bg-brand-50 px-2 py-1 text-[10px] text-brand-800"
                  >
                    {piece.role} · {formatNumber(piece.lengthMm)} mm
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                Phần dư {formatNumber(bar.remnantLengthMm)} mm
                {bar.remnantLengthMm > plan.kerfMm
                  ? " · đã lưu để dùng lần sau"
                  : " · phế liệu"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReviewLine({
  line,
  index,
  onRemove,
  onQuantity,
}: {
  line: WizardLine;
  index: number;
  onRemove: () => void;
  onQuantity: (quantity: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const amount = line.view.unitCost * line.quantity;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-start gap-3 p-4">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-[11px] font-semibold text-brand-700">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-semibold text-brand-950">{line.view.ruleName}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
            <Badge variant="outline">{categoryName(line.categoryCode)}</Badge>
            <span>{dimensionsLabel(line.input)}</span>
            <span className="font-mono text-[10px]">{line.view.ruleCode}</span>
            {line.view.pricing.warnings.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-gold-700">
                <TriangleAlert className="size-3" />
                {line.view.pricing.warnings.length} thiếu giá
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">SL</span>
            <Input
              type="number"
              min={1}
              max={9999}
              value={line.quantity}
              onChange={(event) => onQuantity(Math.max(1, Math.round(Number(event.target.value)) || 1))}
              className="h-8 w-[72px] tabular-nums"
            />
          </div>
          <div className="w-[120px] text-right">
            <p className="text-sm font-semibold tabular-nums text-brand-950">
              {line.view.pricing.warnings.length > 0 ? "Chưa đủ giá" : formatVnd(amount)}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {line.view.pricing.warnings.length > 0
                ? "Cần cập nhật bảng giá"
                : `ĐG ${formatVnd(line.view.unitCost)}`}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Thu gọn BOM" : "Xem BOM"}
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            className="text-red-500 hover:bg-red-50 hover:text-red-600"
            aria-label="Xoá dòng"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      {open ? (
        <div className="border-t border-border/70 bg-muted/20 p-4">
          <BomView
            result={line.view.result}
            pricing={line.view.pricing}
            quantity={line.quantity}
          />
        </div>
      ) : null}
    </div>
  );
}
