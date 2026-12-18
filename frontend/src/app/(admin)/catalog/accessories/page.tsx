"use client";

import { useMemo, useState } from "react";
import { Wrench } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField } from "@/components/shared/search-field";
import { PriceBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { useAccessories } from "@/features/catalog/hooks";
import type { AccessoryDto } from "@/features/catalog/types";
import { ACCESSORY_GROUP_LABELS } from "@/lib/constants";
import { formatVnd } from "@/lib/format";

export default function CatalogAccessoriesPage() {
  const [keyword, setKeyword] = useState("");
  const { data, isLoading, isError, error, refetch } = useAccessories();

  const rows = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return data ?? [];
    return (data ?? []).filter(
      (item) =>
        item.code.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
    );
  }, [data, keyword]);

  const columns: DataTableColumn<AccessoryDto>[] = [
    {
      id: "code",
      header: "Mã phụ kiện",
      cell: (row) => <span className="font-mono text-[12px] font-semibold">{row.code}</span>,
    },
    { id: "name", header: "Tên", cell: (row) => row.name },
    {
      id: "group",
      header: "Nhóm",
      cell: (row) => (
        <Badge variant="muted">{ACCESSORY_GROUP_LABELS[row.accessoryGroup] ?? row.accessoryGroup}</Badge>
      ),
    },
    { id: "unit", header: "ĐVT", cell: (row) => row.unit },
    {
      id: "price",
      header: "Đơn giá",
      className: "text-right tabular-nums",
      headerClassName: "text-right",
      cell: (row) => (row.price ? formatVnd(row.price) : <PriceBadge value={row.price} />),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Danh mục"
        title="Phụ kiện"
        description="Phụ kiện nhôm, inox và đơn giá theo đơn vị tính."
      />
      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã hoặc tên phụ kiện…" />
          <span className="text-xs text-muted-foreground">
            {data ? `${data.length} mã` : ""}
          </span>
        </div>
        {isError ? (
          <ErrorState
            title="Không tải được danh mục phụ kiện"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={isLoading}
            getRowKey={(row) => row.code}
            emptyIcon={Wrench}
            emptyTitle="Chưa có phụ kiện"
            emptyDescription="Bổ sung phụ kiện để chấm giá các dòng BOM."
          />
        )}
      </div>
    </div>
  );
}
