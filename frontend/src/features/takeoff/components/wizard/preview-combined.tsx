"use client";

import { useMemo } from "react";
import { Check, Download, Loader2, Ruler, TriangleAlert } from "lucide-react";
import type {
  AccessoryLine,
  BomPart,
  GlassLine,
  PanelLine,
  TakeoffLineView,
  TakeoffResult,
} from "@/features/takeoff/types";
import { BomView } from "@/features/takeoff/components/bom-view";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber, formatVnd } from "@/lib/format";

export type CombinedPreviewItem = {
  key: string;
  name: string;
  categoryCode: string;
  width: number;
  height: number;
  quantity: number;
  preview: TakeoffLineView;
  stale: boolean;
  added: boolean;
};

function mergeResults(items: CombinedPreviewItem[]): TakeoffResult | null {
  const partMap = new Map<string, BomPart>();
  const glassMap = new Map<string, GlassLine>();
  const panelMap = new Map<string, PanelLine>();
  const accessoryMap = new Map<string, AccessoryLine>();
  for (const item of items) {
    const result = item.preview.result;
    for (const part of result.parts) {
      const key = `${part.profile ?? ""}|${part.role}|${part.length}|${part.angle ?? ""}`;
      const existing = partMap.get(key);
      if (existing) {
        existing.qty += part.qty * item.quantity;
      } else {
        partMap.set(key, { ...part, qty: part.qty * item.quantity });
      }
    }
    for (const glass of result.glass) {
      const key = `${glass.code}|${glass.width}|${glass.height}|${glass.thickness ?? ""}`;
      const existing = glassMap.get(key);
      if (existing) {
        existing.qty += glass.qty * item.quantity;
      } else {
        glassMap.set(key, { ...glass, qty: glass.qty * item.quantity });
      }
    }
    for (const panel of result.panels) {
      const key = `${panel.code}|${panel.width}|${panel.height}|${panel.thickness ?? ""}`;
      const existing = panelMap.get(key);
      if (existing) {
        existing.qty += panel.qty * item.quantity;
      } else {
        panelMap.set(key, { ...panel, qty: panel.qty * item.quantity });
      }
    }
    for (const accessory of result.accessories) {
      const key = `${accessory.code}|${accessory.unit}`;
      const existing = accessoryMap.get(key);
      if (existing) {
        existing.qty += accessory.qty * item.quantity;
      } else {
        accessoryMap.set(key, { ...accessory, qty: accessory.qty * item.quantity });
      }
    }
  }
  if (partMap.size + glassMap.size + panelMap.size + accessoryMap.size === 0) return null;
  const first = items[0].preview.result;
  return {
    ruleCode: "TONG_HOP",
    ruleName: `Tổng hợp ${items.length} kiểu mở`,
    variant: first.variant,
    category: first.category,
    opening: "tong-hop",
    ruleVersion: null,
    variables: {},
    parts: [...partMap.values()],
    glass: [...glassMap.values()],
    panels: [...panelMap.values()],
    accessories: [...accessoryMap.values()],
  };
}

export function PreviewCombined({
  items,
  exporting = false,
  onExport,
}: {
  items: CombinedPreviewItem[];
  exporting?: boolean;
  onExport?: () => void;
}) {
  const merged = useMemo(() => mergeResults(items), [items]);
  const warningCount = items.filter((item) => item.preview.pricing.warnings.length > 0).length;
  const warnings = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const warning of item.preview.pricing.warnings) set.add(warning);
    }
    return [...set];
  }, [items]);
  const total = items.reduce(
    (sum, item) =>
      item.preview.pricing.warnings.length === 0
        ? sum + item.preview.unitCost * item.quantity
        : sum,
    0,
  );

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Xem trước tổng hợp</p>
          <p className="text-sm font-semibold text-brand-950">
            BOM tất cả · {items.length} kiểu mở
          </p>
        </div>
        <div className="flex items-center gap-3">
          {onExport ? (
            <Button variant="outline" onClick={onExport} disabled={exporting}>
              {exporting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              {exporting ? "Đang xuất…" : "Xuất Excel"}
            </Button>
          ) : null}
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Tổng tạm tính</p>
            <p className="text-lg font-semibold tabular-nums text-brand-950">
              {warningCount > 0
                ? `${formatVnd(total)} · ${warningCount} kiểu chưa đủ giá`
                : formatVnd(total)}
            </p>
            <p className="text-[11px] text-muted-foreground">Chưa gồm VAT, theo thông số đang nhập</p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/70">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Kiểu mở</TableHead>
              <TableHead className="text-right">Kích thước</TableHead>
              <TableHead className="text-right">SL</TableHead>
              <TableHead className="text-right">Phụ kiện</TableHead>
              <TableHead className="text-right">Thành tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const hasWarnings = item.preview.pricing.warnings.length > 0;
              return (
                <TableRow key={item.key}>
                  <TableCell>
                    <p className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                      <span className="truncate">{item.name}</span>
                      {item.added ? (
                        <Badge variant="success" className="shrink-0 gap-1">
                          <Check className="size-3" />
                          Đã thêm
                        </Badge>
                      ) : null}
                    </p>
                    {item.stale ? (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-gold-700">
                        <TriangleAlert className="size-3" />
                        Thông số đã đổi — cần tính lại
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span className="inline-flex items-center gap-1 text-[12px]">
                      <Ruler className="size-3 text-muted-foreground" />
                      {formatNumber(item.width)} × {formatNumber(item.height)} mm
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item.preview.result.accessories.length > 0 ? (
                      <span className="text-[12px] text-foreground">
                        {item.preview.result.accessories.length} loại
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <p
                      className={
                        hasWarnings
                          ? "text-[13px] font-medium text-gold-700"
                          : "text-[13px] font-semibold tabular-nums text-brand-950"
                      }
                    >
                      {hasWarnings
                        ? "Chưa đủ giá"
                        : formatVnd(item.preview.unitCost * item.quantity)}
                    </p>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {warnings.length > 0 ? (
        <Alert tone="warning" title={`${warnings.length} hạng mục chưa có giá trong bảng giá`}>
          {warnings.slice(0, 4).join(" · ")}
          {warnings.length > 4 ? " …" : ""}
        </Alert>
      ) : null}

      {merged ? <BomView result={merged} quantity={1} /> : null}
    </div>
  );
}
