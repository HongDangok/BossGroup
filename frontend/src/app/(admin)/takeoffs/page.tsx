"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField, PaginationBar } from "@/components/shared/search-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useTakeoffs } from "@/features/takeoff/hooks";
import type { TakeoffSummary } from "@/features/takeoff/types";
import { formatDateTime } from "@/lib/format";

export default function TakeoffsPage() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [keyword, setKeyword] = useState("");
  const { data, isLoading, isError, error, refetch } = useTakeoffs(page);

  const rows = useMemo(() => {
    const list = data?.content ?? [];
    const query = keyword.trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (item) =>
        item.code.toLowerCase().includes(query) || item.title.toLowerCase().includes(query),
    );
  }, [data, keyword]);

  const columns: DataTableColumn<TakeoffSummary>[] = [
    {
      id: "code",
      header: "Mã",
      cell: (row) => <span className="font-mono text-[12px] font-semibold">{row.code}</span>,
    },
    {
      id: "title",
      header: "Tên bản bóc tách",
      cell: (row) => (
        <Link
          href={`/takeoffs/${row.id}`}
          className="font-medium text-foreground hover:text-brand-700"
          onClick={(event) => event.stopPropagation()}
        >
          {row.title}
        </Link>
      ),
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
        eyebrow="Bóc tách"
        title="Bản bóc tách"
        description="Tra cứu bản bóc tách đã lưu, xem BOM snapshot và chuyển thành báo giá."
        actions={
          <Button asChild>
            <Link href="/takeoff/new">
              <Plus className="size-4" />
              Bóc tách mới
            </Link>
          </Button>
        }
      />

      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã hoặc tên…" />
          <span className="text-xs text-muted-foreground">
            {data ? `${data.totalElements.toLocaleString("vi-VN")} bản` : ""}
          </span>
        </div>

        {isError ? (
          <ErrorState
            title="Không tải được danh sách"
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
              emptyIcon={ClipboardList}
              emptyTitle="Chưa có bản bóc tách"
              emptyDescription="Bắt đầu bằng cách tạo bóc tách mới từ hệ nhôm."
              onRowClick={(row) => router.push(`/takeoffs/${row.id}`)}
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
