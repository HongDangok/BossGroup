"use client";

import { useState } from "react";
import { ChevronDown, Ruler, Trash2, TriangleAlert } from "lucide-react";
import type { TakeoffLineView } from "@/features/takeoff/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatNumber, formatVnd } from "@/lib/format";
import { categoryName } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { BomView } from "./bom-view";

export function dimensionsLabel(input: Record<string, number>): string {
  const width = input.W;
  const height = input.H;
  if (!width || !height) return "—";
  return `${formatNumber(width)} × ${formatNumber(height)} mm`;
}

export function TakeoffLineCard({
  line,
  index,
  onRemove,
  defaultOpen = false,
}: {
  line: TakeoffLineView;
  index?: number;
  onRemove?: () => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const extraInputs = Object.entries(line.input).filter(([key]) => key !== "W" && key !== "H");

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-3 p-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {index !== undefined ? (
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-[11px] font-semibold text-brand-700">
              {index + 1}
            </span>
          ) : null}
          <div className="min-w-0 space-y-1">
            <p className="truncate text-[14px] font-semibold leading-tight">
              {line.ruleName || line.ruleCode}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              <Badge variant="outline">{categoryName(line.category)}</Badge>
              <span className="inline-flex items-center gap-1">
                <Ruler className="size-3" />
                {dimensionsLabel(line.input)}
              </span>
              <span>SL: {formatNumber(line.quantity, 2)}</span>
              {extraInputs.slice(0, 3).map(([key, value]) => (
                <span key={key} className="font-mono">
                  {key}={formatNumber(value, 2)}
                </span>
              ))}
              {line.pricing.warnings.length > 0 ? (
                <span className="inline-flex items-center gap-1 text-gold-700">
                  <TriangleAlert className="size-3" />
                  {line.pricing.warnings.length} thiếu giá
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Thành tiền</p>
            <p className="text-sm font-semibold tabular-nums text-brand-950">
              {line.pricing.warnings.length > 0 ? "Chưa đủ giá" : formatVnd(line.amount)}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {line.pricing.warnings.length > 0
                ? "Cần cập nhật bảng giá vật tư"
                : `Đơn giá ${formatVnd(line.unitCost)}`}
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
          {onRemove ? (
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
          ) : null}
        </div>
      </div>

      {open ? (
        <div className="border-t border-border/70 bg-muted/20 p-4">
          <BomView result={line.result} pricing={line.pricing} quantity={line.quantity} />
        </div>
      ) : null}
    </Card>
  );
}
