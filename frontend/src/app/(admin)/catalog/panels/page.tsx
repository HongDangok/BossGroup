"use client";

import { useMemo, useState } from "react";
import { Layers2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField } from "@/components/shared/search-field";
import { PriceBadge } from "@/components/shared/status-badge";
import { usePanelTypes } from "@/features/catalog/hooks";
import type { PanelTypeDto } from "@/features/catalog/types";
import { formatMm, formatVnd } from "@/lib/format";

export default function CatalogPanelsPage() {
  const [keyword, setKeyword] = useState("");
  const { data, isLoading, isError, error, refetch } = usePanelTypes();

  const rows = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return data ?? [];
    return (data ?? []).filter(
      (item) =>
        item.code.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
    );
  }, [data, keyword]);

  const columns: DataTableColumn<PanelTypeDto>[] = [
    {
      id: "code",
      header: "Mã panel",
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
        title="Panel"
        description="Panel nhôm/kính và đơn giá theo m² cho các dòng vách, cửa."
      />
      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã hoặc tên panel…" />
          <span className="text-xs text-muted-foreground">
            {data ? `${data.length} loại panel` : ""}
          </span>
        </div>
        {isError ? (
          <ErrorState
            title="Không tải được danh mục panel"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={isLoading}
            getRowKey={(row) => row.code}
            emptyIcon={Layers2}
            emptyTitle="Chưa có panel"
            emptyDescription="Bổ sung panel khi có dòng sản phẩm vách nhôm."
          />
        )}
      </div>
    </div>
  );
}
