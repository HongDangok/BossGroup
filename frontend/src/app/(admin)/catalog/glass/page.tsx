"use client";

import { useMemo, useState } from "react";
import { GlassWater } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField } from "@/components/shared/search-field";
import { PriceBadge } from "@/components/shared/status-badge";
import { useGlassTypes } from "@/features/catalog/hooks";
import type { GlassTypeDto } from "@/features/catalog/types";
import { formatMm, formatVnd } from "@/lib/format";

export default function CatalogGlassPage() {
  const [keyword, setKeyword] = useState("");
  const { data, isLoading, isError, error, refetch } = useGlassTypes();

  const rows = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return data ?? [];
    return (data ?? []).filter(
      (item) =>
        item.code.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
    );
  }, [data, keyword]);

  const columns: DataTableColumn<GlassTypeDto>[] = [
    {
      id: "code",
      header: "Mã kính",
      cell: (row) => <span className="font-mono text-[12px] font-semibold">{row.code}</span>,
    },
    { id: "name", header: "Tên", cell: (row) => row.name },
    {
      id: "thickness",
      header: "Độ dày",
      className: "tabular-nums",
      cell: (row) => formatMm(row.thickness),
    },
    {
      id: "price",
      header: "Đơn giá / m²",
      className: "text-right tabular-nums",
      headerClassName: "text-right",
      cell: (row) => (row.pricePerM2 ? formatVnd(row.pricePerM2) : <PriceBadge value={row.pricePerM2} />),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Danh mục"
        title="Kính"
        description="Loại kính và đơn giá theo m² dùng khi chấm giá BOM."
      />
      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã hoặc tên kính…" />
          <span className="text-xs text-muted-foreground">
            {data ? `${data.length} loại kính` : ""}
          </span>
        </div>
        {isError ? (
          <ErrorState
            title="Không tải được danh mục kính"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={isLoading}
            getRowKey={(row) => row.code}
            emptyIcon={GlassWater}
            emptyTitle="Chưa có loại kính"
            emptyDescription="Danh mục kính được khởi tạo từ seed; bổ sung khi mở rộng sản phẩm."
          />
        )}
      </div>
    </div>
  );
}
