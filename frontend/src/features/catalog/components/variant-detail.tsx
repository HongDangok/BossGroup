"use client";

import { useRouter } from "next/navigation";
import { DoorOpen, Ruler, Wrench } from "lucide-react";
import { useOpenings, useProfiles, useVariants } from "@/features/catalog/hooks";
import { useRules } from "@/features/rules/hooks";
import { ErrorState, LoadingPanel } from "@/components/shared/feedback";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { ReadyBadge, PriceBadge } from "@/components/shared/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { categoryName, profileRoleLabel } from "@/lib/constants";
import { formatNumber, formatVnd } from "@/lib/format";
import type { OpeningType, ProfileDto } from "@/features/catalog/types";
import type { RuleSummary } from "@/features/rules/types";

export function VariantDetail({
  variantCode,
  canViewRules,
  takeoffHref,
  backHref,
}: {
  variantCode: string;
  canViewRules: boolean;
  takeoffHref: string;
  backHref: string;
}) {
  const router = useRouter();
  const variants = useVariants();
  const variant = variants.data?.find((item) => item.code === variantCode);
  const openings = useOpenings(variantCode);
  const profiles = useProfiles(variantCode);
  const rules = useRules(canViewRules);

  if (variants.isLoading) return <LoadingPanel label="Đang tải hệ nhôm…" />;
  if (variants.isError) {
    return (
      <ErrorState
        title="Không tải được hệ nhôm"
        message={variants.error instanceof Error ? variants.error.message : undefined}
        onRetry={() => variants.refetch()}
      />
    );
  }
  if (!variant) {
    return <ErrorState title="Không tìm thấy hệ nhôm" message={`Mã ${variantCode} không tồn tại.`} />;
  }

  const variantRules = (canViewRules ? rules.data ?? [] : []).filter(
    (rule) => rule.variant === variant.ruleDir,
  );

  const openingColumns: DataTableColumn<OpeningType>[] = [
    {
      id: "name",
      header: "Kiểu mở",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: "category",
      header: "Danh mục",
      cell: (row) => <Badge variant="outline">{categoryName(row.categoryCode)}</Badge>,
    },
    {
      id: "ruleCode",
      header: "Rule",
      cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.ruleCode}</span>,
    },
    {
      id: "code",
      header: "Mã",
      cell: (row) => <span className="font-mono text-[11px]">{row.code}</span>,
    },
  ];

  const profileColumns: DataTableColumn<ProfileDto>[] = [
    {
      id: "code",
      header: "Mã thanh",
      cell: (row) => <span className="font-mono text-[12px] font-medium">{row.code}</span>,
    },
    {
      id: "name",
      header: "Tên",
      cell: (row) => row.name,
    },
    {
      id: "role",
      header: "Vai trò",
      cell: (row) => <Badge variant="muted">{profileRoleLabel(row.role)}</Badge>,
    },
    {
      id: "weight",
      header: "Kg/m",
      className: "text-right tabular-nums",
      headerClassName: "text-right",
      cell: (row) => formatNumber(row.weightPerM, 3),
    },
    {
      id: "price",
      header: "Đơn giá/m",
      className: "text-right tabular-nums",
      headerClassName: "text-right",
      cell: (row) =>
        row.pricePerM ? formatVnd(row.pricePerM) : <PriceBadge value={row.pricePerM} />,
    },
  ];

  const ruleColumns: DataTableColumn<RuleSummary>[] = [
    {
      id: "code",
      header: "Mã rule",
      cell: (row) => <span className="font-mono text-[12px] font-medium">{row.code}</span>,
    },
    {
      id: "name",
      header: "Tên",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      id: "category",
      header: "Danh mục",
      cell: (row) => <Badge variant="outline">{categoryName(row.category)}</Badge>,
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
        eyebrow={variant.ruleDir}
        title={variant.name}
        description={`Mã hệ ${variant.code}${
          variant.glassThickness ? ` · kính ${formatNumber(variant.glassThickness, 2)} mm` : ""
        }`}
        backHref={backHref}
        actions={
          <Button asChild variant="gold">
            <a href={takeoffHref}>Bóc tách hệ này</a>
          </Button>
        }
      />

      <div className="surface p-5">
        <Tabs defaultValue="openings">
          <TabsList>
            <TabsTrigger value="openings">
              <DoorOpen className="size-3.5" />
              Kiểu mở
            </TabsTrigger>
            <TabsTrigger value="profiles">
              <Wrench className="size-3.5" />
              Thanh nhôm
            </TabsTrigger>
            {canViewRules ? (
              <TabsTrigger value="rules">
                <Ruler className="size-3.5" />
                Rule BOM
              </TabsTrigger>
            ) : null}
          </TabsList>

          <TabsContent value="openings">
            {openings.isError ? (
              <ErrorState
                title="Không tải được kiểu mở"
                message={openings.error instanceof Error ? openings.error.message : undefined}
                onRetry={() => openings.refetch()}
              />
            ) : (
              <DataTable
                columns={openingColumns}
                rows={openings.data}
                loading={openings.isLoading}
                getRowKey={(row) => row.id}
                emptyTitle="Chưa có kiểu mở"
                emptyDescription="Chạy đồng bộ rule để cập nhật kiểu mở cho hệ này."
              />
            )}
          </TabsContent>

          <TabsContent value="profiles">
            {profiles.isError ? (
              <ErrorState
                title="Không tải được thanh nhôm"
                message={profiles.error instanceof Error ? profiles.error.message : undefined}
                onRetry={() => profiles.refetch()}
              />
            ) : (
              <DataTable
                columns={profileColumns}
                rows={profiles.data}
                loading={profiles.isLoading}
                getRowKey={(row) => row.code}
                emptyTitle="Chưa có thanh nhôm"
                emptyDescription="Thanh nhôm được tạo từ khối profiles trong system.yaml khi đồng bộ rule."
              />
            )}
          </TabsContent>

          {canViewRules ? (
            <TabsContent value="rules">
              <DataTable
                columns={ruleColumns}
                rows={variantRules}
                loading={rules.isLoading}
                getRowKey={(row) => row.code}
                emptyTitle="Chưa có rule cho hệ này"
                onRowClick={(row) => router.push(`/rules/${encodeURIComponent(row.code)}`)}
              />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>
    </div>
  );
}
