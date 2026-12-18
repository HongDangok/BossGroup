"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Cog, RefreshCcw } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { SearchField } from "@/components/shared/search-field";
import { ReadyBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/components/providers/auth-provider";
import { useRules } from "@/features/rules/hooks";
import { RuleSyncDialog } from "@/features/rules/components/rule-sync-dialog";
import type { RuleSummary } from "@/features/rules/types";
import { CATEGORY_NAMES, CATEGORY_ORDER, categoryName } from "@/lib/constants";

export default function RulesPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("all");
  const [readiness, setReadiness] = useState("all");
  const [syncOpen, setSyncOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useRules();

  const rows = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return (data ?? []).filter((rule) => {
      if (category !== "all" && rule.category !== category) return false;
      if (readiness === "ready" && !rule.ready) return false;
      if (readiness === "incomplete" && rule.ready) return false;
      if (!query) return true;
      return (
        rule.code.toLowerCase().includes(query) ||
        rule.name.toLowerCase().includes(query) ||
        rule.variant.toLowerCase().includes(query) ||
        rule.opening.toLowerCase().includes(query)
      );
    });
  }, [data, keyword, category, readiness]);

  const readyCount = data?.filter((rule) => rule.ready).length ?? 0;
  const incompleteCount = (data?.length ?? 0) - readyCount;
  const canSync = can("rule.sync") || can("rule.write");

  const columns: DataTableColumn<RuleSummary>[] = [
    {
      id: "code",
      header: "Mã rule",
      cell: (row) => <span className="font-mono text-[12px] font-semibold">{row.code}</span>,
    },
    {
      id: "name",
      header: "Tên",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: "variant",
      header: "Hệ",
      cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.variant}</span>,
    },
    {
      id: "category",
      header: "Danh mục",
      cell: (row) => <Badge variant="outline">{categoryName(row.category)}</Badge>,
    },
    {
      id: "opening",
      header: "Kiểu mở",
      cell: (row) => <span className="font-mono text-[11px]">{row.opening}</span>,
    },
    {
      id: "ready",
      header: "BOM",
      cell: (row) => <ReadyBadge ready={row.ready} />,
    },
    {
      id: "version",
      header: "v",
      className: "text-center tabular-nums",
      headerClassName: "text-center",
      cell: (row) => row.version ?? "—",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Kỹ thuật"
        title="Quy tắc BOM"
        description="Rule YAML là nguồn chuẩn cho bóc tách. Đồng bộ để cập nhật danh mục; rule đã duyệt giữ nguyên khi hash không đổi."
        actions={
          canSync ? (
            <Button onClick={() => setSyncOpen(true)}>
              <RefreshCcw className="size-4" />
              Đồng bộ rule
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="surface flex items-center justify-between px-4 py-3">
          <span className="text-[12px] text-muted-foreground">Tổng rule</span>
          <span className="text-lg font-semibold tabular-nums">{data?.length ?? "—"}</span>
        </div>
        <div className="surface flex items-center justify-between px-4 py-3">
          <span className="text-[12px] text-muted-foreground">Đủ BOM</span>
          <span className="text-lg font-semibold tabular-nums text-emerald-600">{readyCount}</span>
        </div>
        <div className="surface flex items-center justify-between px-4 py-3">
          <span className="text-[12px] text-muted-foreground">Chưa đủ BOM</span>
          <span className="text-lg font-semibold tabular-nums text-gold-700">{incompleteCount}</span>
        </div>
      </div>

      {incompleteCount > 0 ? (
        <Alert tone="warning" title={`${incompleteCount} rule chưa có bộ parts`}>
          Các rule này chưa thể bóc tách. Bổ sung khối `parts` trong YAML rồi đồng bộ lại.
        </Alert>
      ) : null}

      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/70 p-4">
          <SearchField value={keyword} onChange={setKeyword} placeholder="Tìm mã, tên, hệ…" />
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Danh mục" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả danh mục</SelectItem>
              {CATEGORY_ORDER.map((code) => (
                <SelectItem key={code} value={code}>
                  {CATEGORY_NAMES[code] ?? code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={readiness} onValueChange={setReadiness}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Trạng thái BOM" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Mọi trạng thái</SelectItem>
              <SelectItem value="ready">Đủ BOM</SelectItem>
              <SelectItem value="incomplete">Chưa đủ BOM</SelectItem>
            </SelectContent>
          </Select>
          <span className="ml-auto text-xs text-muted-foreground">{rows.length} rule</span>
        </div>

        {isError ? (
          <ErrorState
            title="Không tải được danh sách rule"
            message={error instanceof Error ? error.message : undefined}
            onRetry={() => refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            loading={isLoading}
            getRowKey={(row) => row.code}
            emptyIcon={Cog}
            emptyTitle="Không có rule phù hợp"
            emptyDescription="Điều chỉnh bộ lọc hoặc chạy đồng bộ rule YAML."
            onRowClick={(row) => router.push(`/rules/${encodeURIComponent(row.code)}`)}
          />
        )}
      </div>

      <RuleSyncDialog open={syncOpen} onOpenChange={setSyncOpen} />
    </div>
  );
}
