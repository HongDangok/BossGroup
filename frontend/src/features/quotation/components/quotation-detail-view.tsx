"use client";

import { Download, MapPin, Phone, Printer, User2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuotation } from "@/features/quotation/hooks";
import type { QuotationLineView } from "@/features/quotation/types";
import { quotationApi } from "@/features/quotation/api";
import { BomView } from "@/features/takeoff/components/bom-view";
import { dimensionsLabel } from "@/features/takeoff/components/takeoff-line-card";
import { categoryName } from "@/lib/constants";
import { formatDate, formatDateTime, formatNumber, formatVnd } from "@/lib/format";

export function QuotationDetailView({ id, backHref }: { id: string; backHref: string }) {
  const { data, isLoading, isError, error, refetch } = useQuotation(id);

  if (isLoading) return <LoadingPanel label="Đang tải báo giá…" />;
  if (isError || !data) {
    return (
      <ErrorState
        title="Không tìm thấy báo giá"
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Báo giá ${data.code}`}
        title={data.customerName}
        description={`Lập ngày ${formatDateTime(data.createdAt)}${
          data.validUntil ? ` · hiệu lực đến ${formatDate(data.validUntil)}` : ""
        }`}
        backHref={backHref}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" />
              In
            </Button>
            <Button asChild>
              <a href={quotationApi.pdfUrl(data.id)} target="_blank" rel="noreferrer">
                <Download className="size-4" />
                Tải PDF
              </a>
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-sm">Thông tin khách hàng</CardTitle>
              <StatusBadge status={data.status} />
            </CardHeader>
            <CardContent className="grid gap-2 pt-0 text-sm sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <User2 className="size-4 text-muted-foreground" />
                {data.customerName}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <Phone className="size-4" />
                {data.customerPhone || "Chưa có số điện thoại"}
              </p>
              <p className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                <MapPin className="size-4" />
                {data.customerAddress || "Chưa có địa chỉ"}
              </p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border/70">
              <CardTitle className="text-sm">Chi tiết sản phẩm ({data.lines.length} dòng)</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border/70">
              {data.lines.map((line) => (
                <QuotationLine key={line.lineNo} line={line} />
              ))}
            </div>
          </Card>

          {data.notes ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ghi chú</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line pt-0 text-[13px] text-muted-foreground">
                {data.notes}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <aside>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-sm">Tổng kết</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0 text-sm">
              <Row label="Tạm tính" value={formatVnd(data.subtotal)} />
              <Row
                label={`Chiết khấu (${formatNumber(data.discountPercent, 2)}%)`}
                value={`−${formatVnd(data.discountAmount)}`}
                tone="text-red-600"
              />
              <Row
                label={`VAT (${formatNumber(data.vatRate * 100, 2)}%)`}
                value={formatVnd(data.vatAmount)}
              />
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="font-semibold">Tổng cộng</span>
                <span className="text-lg font-semibold tabular-nums text-brand-950">
                  {formatVnd(data.totalAmount)}
                </span>
              </div>
              {data.validUntil ? (
                <p className="pt-2 text-[11px] text-muted-foreground">
                  Hiệu lực đến {formatDate(data.validUntil)}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function QuotationLine({ line }: { line: QuotationLineView }) {
  return (
    <div className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand-950">
            {line.lineNo}. {line.description || line.bom.ruleName}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <Badge variant="outline">{categoryName(line.category)}</Badge>
            <span>{dimensionsLabel(line.input)}</span>
            <span>SL {formatNumber(line.quantity, 2)}</span>
            <span className="font-mono text-[10px]">{line.bom.ruleCode}</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold tabular-nums text-brand-950">{formatVnd(line.amount)}</p>
          <p className="text-[10px] text-muted-foreground">Đơn giá {formatVnd(line.unitPrice)}</p>
        </div>
      </div>
      <details className="group mt-2">
        <summary className="cursor-pointer list-none text-[11px] font-medium text-brand-700 hover:underline">
          Xem BOM snapshot
        </summary>
        <div className="mt-2 rounded-xl bg-muted/20 p-3">
          <BomView result={line.bom} pricing={line.pricing} quantity={line.quantity} />
        </div>
      </details>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium tabular-nums ${tone ?? ""}`}>{value}</span>
    </div>
  );
}
