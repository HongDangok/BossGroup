"use client";

import { ReceiptText } from "lucide-react";
import type { PricedBom } from "@/features/takeoff/types";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/feedback";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber, formatVnd } from "@/lib/format";
import { ITEM_TYPE_LABELS } from "@/lib/constants";

const TYPE_VARIANTS: Record<string, "info" | "success" | "warning" | "secondary"> = {
  PROFILE: "info",
  GLASS: "secondary",
  PANEL: "warning",
  ACCESSORY: "success",
};

export function PricingTable({
  pricing,
  quantity = 1,
}: {
  pricing: PricedBom;
  quantity?: number;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <ReceiptText className="size-3.5" />
        Bảng giá áp dụng:
        <Badge variant={pricing.priceListCode ? "info" : "warning"}>
          {pricing.priceListCode ?? "Chưa có bảng giá hiệu lực"}
        </Badge>
      </div>

      {pricing.warnings.length > 0 ? (
        <Alert tone="warning" title="Thiếu giá trong bảng giá">
          <ul className="list-inside list-disc space-y-0.5">
            {pricing.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      {pricing.components.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Chưa có cấu phần để tính giá"
          description="Bảng giá hiệu lực chưa có dòng nào khớp với BOM, hoặc rule chưa có vật tư."
        />
      ) : (
        <div className="rounded-xl border border-border/70">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Hạng mục</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead className="text-right">Số lượng</TableHead>
                <TableHead className="text-right">Đơn giá</TableHead>
                <TableHead className="text-right">Thành tiền</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pricing.components.map((component, index) => (
                <TableRow key={`${component.itemType}-${component.code}-${index}`}>
                  <TableCell>
                    <p className="text-[13px] font-medium">{component.name ?? component.code}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{component.code}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={TYPE_VARIANTS[component.itemType] ?? "outline"}>
                      {ITEM_TYPE_LABELS[component.itemType] ?? component.itemType}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(component.quantity * quantity, 2)}{" "}
                    <span className="text-[11px] text-muted-foreground">{component.unit}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatVnd(component.unitPrice)}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatVnd(component.amount * quantity)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="text-right text-sm font-semibold">
                  Tổng giá vốn / {formatNumber(quantity, 2)} bộ
                </TableCell>
                <TableCell className="text-right text-base font-semibold tabular-nums text-brand-950">
                  {pricing.warnings.length > 0
                    ? "Chưa đủ giá"
                    : formatVnd(pricing.total * quantity)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </div>
  );
}
