"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { CalendarClock, FileText, Layers3 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/shared/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";
import { useTakeoff } from "@/features/takeoff/hooks";
import { TakeoffLineCard } from "@/features/takeoff/components/takeoff-line-card";
import { QuotationDialog } from "@/features/quotation/components/quotation-dialog";
import { formatDateTime, formatVnd } from "@/lib/format";

export default function TakeoffDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id as string;
  const { can } = useAuth();
  const [quoteOpen, setQuoteOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useTakeoff(id);

  if (isLoading) {
    return <LoadingPanel label="Đang tải bản bóc tách…" />;
  }
  if (isError || !data) {
    return (
      <ErrorState
        title="Không tìm thấy bản bóc tách"
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  const subtotal = data.lines.reduce((sum, line) => sum + line.amount, 0);
  const warnings = [...new Set(data.lines.flatMap((line) => line.pricing.warnings))].filter(
    (warning) => warning.length > 0,
  );
  const quoteLines = data.lines.map((line) => ({
    ruleCode: line.ruleCode,
    variant: line.variant,
    category: line.category,
    opening: line.opening,
    quantity: line.quantity,
    input: line.input,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={data.code}
        title={data.title}
        description={`Tạo lúc ${formatDateTime(data.createdAt)} · ${data.lines.length} dòng`}
        backHref="/takeoffs"
        actions={
          can("quotation.create") ? (
            <Button variant="gold" onClick={() => setQuoteOpen(true)}>
              <FileText className="size-4" />
              Tạo báo giá
            </Button>
          ) : null
        }
      />

      {warnings.length > 0 ? (
        <Alert tone="warning" title={`${warnings.length} hạng mục chưa có giá`}>
          Bản bóc tách đã lưu BOM; báo giá sẽ bằng 0 cho các hạng mục thiếu giá cho đến khi cập nhật
          bảng giá.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="space-y-3">
          {data.lines.map((line, index) => (
            <TakeoffLineCard key={index} line={line} index={index} />
          ))}
        </div>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Layers3 className="size-4 text-brand-700" />
                Tổng quan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-0 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Trạng thái</span>
                <StatusBadge status={data.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Số dòng</span>
                <span className="font-medium tabular-nums">{data.lines.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Tạm tính</span>
                <span className="font-semibold tabular-nums text-brand-950">{formatVnd(subtotal)}</span>
              </div>
              <div className="flex items-center gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
                <CalendarClock className="size-3.5" />
                {formatDateTime(data.createdAt)}
              </div>
            </CardContent>
          </Card>

          {data.note ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ghi chú</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line pt-0 text-[13px] text-muted-foreground">
                {data.note}
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>

      <QuotationDialog
        open={quoteOpen}
        onOpenChange={setQuoteOpen}
        lines={quoteLines}
        subtotal={subtotal}
      />
    </div>
  );
}
