"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField, PaginationBar } from "@/components/shared/search-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useQuotations } from "@/features/quotation/hooks";
import type { QuotationSummary } from "@/features/quotation/types";
import { formatDateTime, formatVnd } from "@/lib/format";

export function QuotationListView({
  basePath,
  newTakeoffHref,
  eyebrow = "Kinh doanh",
  title = "Báo giá",
  description = "Danh sách báo giá đã phát hành, kèm BOM snapshot tại thời điểm lập.",
  newLabel = "Bóc tách mới",
}: {
  basePath: string;
  newTakeoffHref: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  newLabel?: string;
}) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [keyword, setKeyword] = useState("");
  const { data, isLoading, isError, error, refetch } = useQuotations(page);

  const rows = useMemo(() => {
    const list = data?.content ?? [];
    const query = keyword.trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (item) =>
        item.code.toLowerCase().includes(query) ||
        item.customerName.toLowerCase().includes(query),
    );
  }, [data, keyword]);

  const columns: DataTableColumn<QuotationSummary>[] = [
    {
      id: "code",
      header: "Mã báo giá",
      cell: (row) => <span className="font-mono text-[12px] font-semibold">{row.code}</span>,
    },
    {
      id: "customer",
      header: "Khách hàng",
      cell: (row) => (
        <Link
          href={`${basePath}/${row.id}`}
          className="font-medium text-foreground hover:text-brand-700"
          onClick={(event) => event.stopPropagation()}
        >
          {row.customerName}
        </Link>
      ),
    },
    {
      id: "total",
      header: "Tổng cộng",
      className: "text-right font-semibold tabular-nums",
      headerClassName: "text-right",
      cell: (row) => formatVnd(row.totalAmount),
    },
    {
      id: "status",
      header: "Trạng thái",
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: "createdAt",
      header: "Ngày tạo",
      className: "text-muted-foreground",
      cell: (row) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Button asChild>
            <Link href={newTakeoffHref}>
              <Plus className="size-4" />
              {newLabel}
            </Link>
          </Button>
        }
      />

      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã hoặc khách hàng…" />
          <span className="text-xs text-muted-foreground">
            {data ? `${data.totalElements.toLocaleString("vi-VN")} báo giá` : ""}
          </span>
        </div>

        {isError ? (
          <ErrorState
            title="Không tải được danh sách báo giá"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              loading={isLoading}
              getRowKey={(row) => row.id}
              emptyIcon={ReceiptText}
              emptyTitle="Chưa có báo giá"
              emptyDescription="Tạo bóc tách mới, thêm sản phẩm vào giỏ rồi xuất báo giá."
              onRowClick={(row) => router.push(`${basePath}/${row.id}`)}
            />
            {data && data.totalPages > 1 ? (
              <PaginationBar
                page={page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                onChange={setPage}
              />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
