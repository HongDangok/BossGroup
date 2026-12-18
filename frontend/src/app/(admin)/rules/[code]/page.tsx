"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Sigma } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Alert } from "@/components/shared/alert";
import { ReadyBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRule } from "@/features/rules/hooks";
import { RuleTestPanel } from "@/features/rules/components/rule-test-panel";
import { useVariants } from "@/features/catalog/hooks";
import type {
  AccessorySpec,
  GlassSpec,
  PanelSpec,
  PartSpec,
} from "@/features/rules/types";
import { categoryName, profileRoleLabel } from "@/lib/constants";
import { formatDate, formatNumber } from "@/lib/format";

export default function RuleDetailPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code as string;
  const { data: rule, isLoading, isError, error, refetch } = useRule(code);
  const variants = useVariants();
  const catalogVariant = variants.data?.find((item) => item.ruleDir === rule?.variant);

  if (isLoading) return <LoadingPanel label="Đang tải rule…" />;
  if (isError || !rule) {
    return (
      <ErrorState
        title="Không tìm thấy rule"
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
      />
    );
  }

  const takeoffHref = catalogVariant
    ? `/takeoff/new?variant=${encodeURIComponent(catalogVariant.code)}&category=${encodeURIComponent(
        rule.category,
      )}&opening=${encodeURIComponent(rule.opening)}`
    : null;

  const partColumns: DataTableColumn<PartSpec>[] = [
    { id: "role", header: "Vai trò", cell: (row) => profileRoleLabel(row.role) },
    {
      id: "profile",
      header: "Mã thanh",
      cell: (row) => <span className="font-mono text-[11px]">{row.profile ?? "—"}</span>,
    },
    { id: "name", header: "Tên", cell: (row) => row.name ?? "—" },
    { id: "qty", header: "SL", cell: (row) => <span className="font-mono text-[11px]">{row.qty ?? "—"}</span> },
    { id: "length", header: "Dài", cell: (row) => <span className="font-mono text-[11px]">{row.length ?? "—"}</span> },
    { id: "angle", header: "Góc", cell: (row) => <span className="font-mono text-[11px]">{row.angle ?? "—"}</span> },
  ];

  const glassColumns: DataTableColumn<GlassSpec>[] = [
    { id: "code", header: "Mã", cell: (row) => <span className="font-mono text-[11px]">{row.code ?? "—"}</span> },
    { id: "qty", header: "SL", cell: (row) => <span className="font-mono text-[11px]">{row.qty ?? "—"}</span> },
    { id: "width", header: "Rộng", cell: (row) => <span className="font-mono text-[11px]">{row.width ?? "—"}</span> },
    { id: "height", header: "Cao", cell: (row) => <span className="font-mono text-[11px]">{row.height ?? "—"}</span> },
    { id: "thickness", header: "Dày", cell: (row) => <span className="font-mono text-[11px]">{row.thickness ?? "—"}</span> },
  ];

  const panelColumns: DataTableColumn<PanelSpec>[] = [
    { id: "code", header: "Mã", cell: (row) => <span className="font-mono text-[11px]">{row.code ?? "—"}</span> },
    { id: "qty", header: "SL", cell: (row) => <span className="font-mono text-[11px]">{row.qty ?? "—"}</span> },
    { id: "width", header: "Rộng", cell: (row) => <span className="font-mono text-[11px]">{row.width ?? "—"}</span> },
    { id: "height", header: "Cao", cell: (row) => <span className="font-mono text-[11px]">{row.height ?? "—"}</span> },
    { id: "thickness", header: "Dày", cell: (row) => <span className="font-mono text-[11px]">{row.thickness ?? "—"}</span> },
  ];

  const accessoryColumns: DataTableColumn<AccessorySpec>[] = [
    { id: "code", header: "Mã", cell: (row) => <span className="font-mono text-[11px]">{row.code ?? "—"}</span> },
    { id: "name", header: "Tên", cell: (row) => row.name ?? "—" },
    { id: "unit", header: "ĐVT", cell: (row) => row.unit ?? "—" },
    { id: "qty", header: "SL", cell: (row) => <span className="font-mono text-[11px]">{row.qty ?? "—"}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={rule.variant}
        title={rule.name}
        description={`${rule.code} · ${categoryName(rule.category)} · ${rule.opening}`}
        backHref="/rules"
        actions={
          takeoffHref ? (
            <Button asChild variant="gold">
              <Link href={takeoffHref}>
                Mở trong bóc tách
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          ) : null
        }
      />

      {!rule.ready ? (
        <Alert tone="warning" title="Rule chưa đủ BOM">
          Khối `parts` đang rỗng nên rule không thể dùng để bóc tách. Bổ sung YAML và đồng bộ lại.
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-4">
        <Meta label="Phiên bản" value={rule.version ?? "—"} />
        <Meta label="Hiệu lực từ" value={formatDate(rule.effectiveFrom)} />
        <Meta label="Danh mục" value={categoryName(rule.category)} />
        <Meta label="BOM" value={<ReadyBadge ready={rule.ready} />} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sigma className="size-4 text-brand-700" />
              Tham số mặc định
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] sm:grid-cols-3">
              {Object.entries(rule.params).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-2 border-b border-border/50 py-1">
                  <dt className="font-mono text-muted-foreground">{key}</dt>
                  <dd className="font-medium tabular-nums">{formatNumber(value, 4)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Biến dẫn xuất</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <dl className="space-y-1.5 text-[12px]">
              {Object.entries(rule.derived).map(([key, expression]) => (
                <div key={key} className="flex items-start justify-between gap-3 border-b border-border/50 py-1">
                  <dt className="font-mono text-brand-800">{key}</dt>
                  <dd className="font-mono text-[11px] text-muted-foreground">{expression}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Định mức BOM</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <Tabs defaultValue="parts">
            <TabsList>
              <TabsTrigger value="parts">Thanh nhôm ({rule.parts.length})</TabsTrigger>
              <TabsTrigger value="glass">Kính ({rule.glass.length})</TabsTrigger>
              <TabsTrigger value="panels">Panel ({rule.panels.length})</TabsTrigger>
              <TabsTrigger value="accessories">Phụ kiện ({rule.accessories.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="parts">
              <DataTable columns={partColumns} rows={rule.parts} getRowKey={(row, index) => String(index)} emptyTitle="Không có thanh nhôm" />
            </TabsContent>
            <TabsContent value="glass">
              <DataTable columns={glassColumns} rows={rule.glass} getRowKey={(row, index) => String(index)} emptyTitle="Không có kính" />
            </TabsContent>
            <TabsContent value="panels">
              <DataTable columns={panelColumns} rows={rule.panels} getRowKey={(row, index) => String(index)} emptyTitle="Không có panel" />
            </TabsContent>
            <TabsContent value="accessories">
              <DataTable columns={accessoryColumns} rows={rule.accessories} getRowKey={(row, index) => String(index)} emptyTitle="Không có phụ kiện" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Kiểm thử rule</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <RuleTestPanel rule={rule} />
        </CardContent>
      </Card>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="surface px-4 py-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-brand-950">{value}</div>
    </div>
  );
}
