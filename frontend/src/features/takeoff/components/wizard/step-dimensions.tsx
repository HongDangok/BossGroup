"use client";

import { useState } from "react";
import { ArrowLeft, Calculator, DraftingCompass, Loader2, Plus, Ruler, SlidersHorizontal } from "lucide-react";
import type { OpeningType } from "@/features/catalog/types";
import type { RuleDetail } from "@/features/rules/types";
import type { TakeoffLineView } from "@/features/takeoff/types";
import { BomView } from "@/features/takeoff/components/bom-view";
import { Alert } from "@/components/shared/alert";
import { ReadyBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNumber, formatVnd } from "@/lib/format";
import { paramLabel } from "@/features/takeoff/lib/param-labels";
import { TechnicalDrawingDialog } from "./technical-drawing-dialog";

export function NumberField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix,
}: {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(event) => onChange(Number(event.target.value))}
          className="pr-12 tabular-nums"
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function StepDimensions({
  opening,
  rule,
  ruleLoading,
  ruleError,
  width,
  height,
  quantity,
  params,
  onWidth,
  onHeight,
  onQuantity,
  onParam,
  preview,
  previewStale,
  previewError,
  previewing,
  hidePreview = false,
  onPreview,
  onAdd,
  onBack,
}: {
  opening: OpeningType;
  rule?: RuleDetail;
  ruleLoading: boolean;
  ruleError?: string | null;
  width: number;
  height: number;
  quantity: number;
  params: Record<string, number>;
  onWidth: (value: number) => void;
  onHeight: (value: number) => void;
  onQuantity: (value: number) => void;
  onParam: (key: string, value: number) => void;
  preview?: TakeoffLineView | null;
  previewStale: boolean;
  previewError?: string | null;
  previewing: boolean;
  hidePreview?: boolean;
  onPreview: () => void;
  onAdd: () => void;
  onBack: () => void;
}) {
  const paramEntries = Object.entries(params).filter(
    ([, value]) => Number.isFinite(value),
  );
  const ruleReady = rule?.ready !== false;
  const [drawingOpen, setDrawingOpen] = useState(false);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-muted/20 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-brand-950">{opening.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{opening.ruleCode}</p>
          </div>
          {ruleLoading ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Loader2 className="size-3 animate-spin" /> Đang tải rule…
            </span>
          ) : rule ? (
            <ReadyBadge ready={rule.ready} />
          ) : null}
        </div>
      </div>

      {ruleError ? (
        <Alert tone="info" title="Không đọc được chi tiết rule">
          {ruleError} — vẫn có thể tính BOM với tham số mặc định của hệ.
        </Alert>
      ) : null}

      {rule && !rule.ready ? (
        <Alert tone="warning" title="Rule chưa có bộ quy tắc BOM">
          Rule này chưa khai báo `parts` nên không thể bóc tách. Bổ sung rule YAML rồi chạy đồng bộ.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField
          id="wizard-width"
          label="Chiều rộng (W)"
          value={width}
          min={200}
          max={20000}
          step={10}
          suffix="mm"
          onChange={onWidth}
        />
        <NumberField
          id="wizard-height"
          label="Chiều cao (H)"
          value={height}
          min={200}
          max={20000}
          step={10}
          suffix="mm"
          onChange={onHeight}
        />
        <NumberField
          id="wizard-qty"
          label="Số lượng bộ"
          value={quantity}
          min={1}
          max={9999}
          onChange={(value) => onQuantity(Math.max(1, Math.round(value) || 1))}
        />
      </div>

      {paramEntries.length > 0 ? (
        <details className="group rounded-xl border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-brand-700" />
              Tham số kỹ thuật
              <span className="rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground">
                {paramEntries.length}
              </span>
            </span>
            <span className="text-[11px] text-muted-foreground group-open:hidden">Mở rộng</span>
            <span className="hidden text-[11px] text-muted-foreground group-open:inline">Thu gọn</span>
          </summary>
          <div className="grid gap-3 border-t border-border/70 p-4 sm:grid-cols-3">
            {paramEntries.map(([key, value]) => (
              <NumberField
                key={key}
                id={`param-${key}`}
                label={paramLabel(key)}
                value={value}
                step={0.01}
                onChange={(next) => onParam(key, next)}
              />
            ))}
          </div>
        </details>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={onPreview} disabled={previewing || !ruleReady}>
          {previewing ? <Loader2 className="size-4 animate-spin" /> : <Calculator className="size-4" />}
          {previewing ? "Đang tính…" : "Tính BOM & giá"}
        </Button>
        <Button variant="outline" onClick={() => setDrawingOpen(true)}>
          <DraftingCompass className="size-4" />
          Bản vẽ kỹ thuật
        </Button>
        {preview && previewStale ? (
          <span className="text-[11px] text-gold-700">
            Thông số đã thay đổi — bấm tính lại trước khi thêm vào giỏ.
          </span>
        ) : null}
      </div>

      {previewError ? <Alert tone="danger" title="Không tính được BOM">{previewError}</Alert> : null}

      {preview && !hidePreview ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Xem trước</p>
              <p className="text-sm font-semibold text-brand-950">{preview.ruleName}</p>
              <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Ruler className="size-3" />
                {formatNumber(width)} × {formatNumber(height)} mm · SL {formatNumber(quantity)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Thành tiền</p>
              <p className="text-lg font-semibold tabular-nums text-brand-950">
                {preview.pricing.warnings.length > 0
                  ? "Chưa đủ giá"
                  : formatVnd(preview.unitCost * quantity)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {preview.pricing.warnings.length > 0
                  ? "Cần cập nhật bảng giá vật tư"
                  : `Đơn giá ${formatVnd(preview.unitCost)}`}
              </p>
            </div>
          </div>

          {preview.pricing.warnings.length > 0 ? (
            <Alert tone="warning" title={`${preview.pricing.warnings.length} hạng mục chưa có giá`}>
              {preview.pricing.warnings.slice(0, 3).join(" · ")}
              {preview.pricing.warnings.length > 3 ? " …" : ""}
            </Alert>
          ) : null}

          <BomView result={preview.result} pricing={preview.pricing} quantity={quantity} />
        </div>
      ) : null}

      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Quay lại
        </Button>
        <Button onClick={onAdd} disabled={!preview || previewStale}>
          <Plus className="size-4" />
          Thêm vào giỏ
        </Button>
      </div>

      <TechnicalDrawingDialog
        open={drawingOpen}
        onOpenChange={setDrawingOpen}
        opening={opening}
        params={params}
        width={width}
        height={height}
      />
    </div>
  );
}
