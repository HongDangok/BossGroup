"use client";

import { useMemo } from "react";
import { Calculator, Layers3, Package, PanelsTopLeft, Sigma, SquareStack } from "lucide-react";
import type {
  PricedBom,
  TakeoffResult,
} from "@/features/takeoff/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/feedback";
import { PricingTable } from "./pricing-table";
import { formatArea, formatMm, formatNumber } from "@/lib/format";
import { profileRoleLabel } from "@/lib/constants";
import {
  BAR_NOMINAL_MM,
  BAR_USABLE_MM,
  CUT_LOSS_MM,
  REMNANT_MIN_MM,
  formatPieces,
  optimizeBars,
} from "@/features/takeoff/bar-estimate";
import { cn } from "@/lib/utils";

function VariablesPanel({ variables }: { variables: Record<string, number> }) {
  const entries = useMemo(() => {
    return Object.entries(variables).sort(([a], [b]) => {
      if (a === "W" || a === "H") return -1;
      if (b === "W" || b === "H") return 1;
      return a.localeCompare(b);
    });
  }, [variables]);

  if (entries.length === 0) {
    return <EmptyState icon={Sigma} title="Không có biến số" />;
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {entries.map(([name, value]) => (
        <div key={name} className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
          <p className="font-mono text-[11px] text-muted-foreground">{name}</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
            {formatNumber(value, 3)}
          </p>
        </div>
      ))}
    </div>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
      {count}
    </span>
  );
}

export function BomView({
  result,
  pricing,
  quantity = 1,
  className,
}: {
  result: TakeoffResult;
  pricing?: PricedBom | null;
  quantity?: number;
  className?: string;
}) {
  const hasBom =
    result.parts.length + result.glass.length + result.panels.length + result.accessories.length > 0;

  const defaultTab = result.parts.length
    ? "parts"
    : result.glass.length
      ? "glass"
      : result.panels.length
        ? "panels"
        : result.accessories.length
          ? "accessories"
          : "variables";

  const barPlans = useMemo(() => {
    const byCode = new Map<string, { lengthMm: number; qty: number }[]>();
    for (const part of result.parts) {
      const code = part.profile ?? "(không mã)";
      const list = byCode.get(code) ?? [];
      list.push({ lengthMm: part.length, qty: part.qty * quantity });
      byCode.set(code, list);
    }
    const rows = [...byCode.entries()].map(([code, items]) => ({
      code,
      totalQty: items.reduce((sum, item) => sum + item.qty, 0),
      plan: optimizeBars(items),
    }));
    rows.sort((a, b) => b.plan.cuts.length - a.plan.cuts.length || a.code.localeCompare(b.code));
    return rows;
  }, [result.parts, quantity]);
  const totalOversized = barPlans.reduce((sum, row) => sum + row.plan.oversized, 0);
  const totals = useMemo(() => {
    let partQty = 0;
    let partMeters = 0;
    for (const part of result.parts) {
      partQty += part.qty * quantity;
      partMeters += (part.length * part.qty * quantity) / 1000;
    }
    let glassQty = 0;
    let glassArea = 0;
    for (const glass of result.glass) {
      glassQty += glass.qty * quantity;
      glassArea += glass.areaM2 * glass.qty * quantity;
    }
    let panelQty = 0;
    let panelArea = 0;
    for (const panel of result.panels) {
      panelQty += panel.qty * quantity;
      panelArea += panel.areaM2 * panel.qty * quantity;
    }
    let accessoryQty = 0;
    for (const accessory of result.accessories) {
      accessoryQty += accessory.qty * quantity;
    }
    let planQty = 0;
    let planBars = 0;
    let remnantCount = 0;
    let remnantMm = 0;
    for (const row of barPlans) {
      planQty += row.totalQty;
      planBars += row.plan.cuts.length;
      for (const cut of row.plan.cuts) {
        if (cut.remnant > REMNANT_MIN_MM) {
          remnantCount += 1;
          remnantMm += cut.remnant;
        }
      }
    }
    return { partQty, partMeters, glassQty, glassArea, panelQty, panelArea, accessoryQty, planQty, planBars, remnantCount, remnantMm };
  }, [result, quantity, barPlans]);

  if (!hasBom) {
    return (
      <div className={cn("space-y-3", className)}>
        {quantity > 1 ? (
          <p className="text-[11px] font-medium text-muted-foreground">
            BOM tổng cho {formatNumber(quantity, 2)} bộ
          </p>
        ) : null}
        <EmptyState
          icon={Layers3}
          title="Rule chưa có bộ BOM"
          description="File rule YAML của hệ này chưa khai báo parts/glass/panels. Kỹ thuật cần bổ sung trước khi bóc tách."
        />
        <VariablesPanel variables={result.variables} />
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      {quantity > 1 ? (
        <p className="text-[11px] font-medium text-muted-foreground">
          BOM tổng cho {formatNumber(quantity, 2)} bộ
        </p>
      ) : null}
      <Tabs defaultValue={defaultTab}>
        <TabsList className="flex h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="parts">
            Thanh nhôm <CountBadge count={result.parts.length} />
          </TabsTrigger>
          <TabsTrigger value="glass">
            Kính <CountBadge count={result.glass.length} />
          </TabsTrigger>
          <TabsTrigger value="panels">
            Panel <CountBadge count={result.panels.length} />
          </TabsTrigger>
          <TabsTrigger value="accessories">
            Phụ kiện <CountBadge count={result.accessories.length} />
          </TabsTrigger>
          {pricing ? (
            <TabsTrigger value="pricing">
              Bảng giá <CountBadge count={pricing.components.length} />
            </TabsTrigger>
          ) : null}
          <TabsTrigger value="variables">Biến số</TabsTrigger>
        </TabsList>

        <TabsContent value="parts">
          {result.parts.length === 0 ? (
            <EmptyState icon={Package} title="Không có thanh nhôm" />
          ) : (
            <div className="space-y-2">
            <div className="rounded-xl border border-border/70">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Mã profile</TableHead>
                    <TableHead>Vai trò</TableHead>
                    <TableHead className="text-right">Chiều dài</TableHead>
                    <TableHead className="text-right">SL tổng</TableHead>
                    <TableHead>Góc cắt</TableHead>
                    <TableHead className="hidden lg:table-cell">Công thức</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.parts.map((part, index) => (
                    <TableRow key={`${part.profile}-${part.role}-${index}`}>
                      <TableCell>
                        <p className="font-mono text-[12px] font-medium text-foreground">
                          {part.profile ?? "—"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{part.name ?? "—"}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-medium">
                          {profileRoleLabel(part.role)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatMm(part.length)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{part.qty * quantity}</TableCell>
                      <TableCell className="font-mono text-[12px] text-muted-foreground">
                        {part.angle ?? "—"}
                      </TableCell>
                      <TableCell className="hidden max-w-[260px] lg:table-cell">
                        <code className="break-all rounded bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {part.lengthExpr ?? "—"} × {part.qtyExpr ?? "—"}
                        </code>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Tổng cộng: {formatNumber(totals.partQty)} thanh ·{" "}
              {formatNumber(totals.partMeters, 2)} m nhôm
            </p>
            {barPlans.length > 0 ? (
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                <p className="text-[12px] font-semibold text-foreground">
                  Tối ưu cây nhôm {BAR_NOMINAL_MM}mm — thực dụng {formatNumber(BAR_USABLE_MM)}mm,
                  bù hao cắt {CUT_LOSS_MM}mm/lần cắt, đoạn dư &gt; {REMNANT_MIN_MM}mm tái sử dụng
                  được
                </p>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Mã profile</TableHead>
                      <TableHead className="text-right">Tổng thanh</TableHead>
                      <TableHead className="text-right">Số cây tối ưu</TableHead>
                      <TableHead>Chi tiết cắt từng cây</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {barPlans.map((row) => (
                      <TableRow key={row.code}>
                        <TableCell className="font-mono text-[12px] font-medium">{row.code}</TableCell>
                        <TableCell className="text-right tabular-nums">{row.totalQty}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {row.plan.cuts.length}
                        </TableCell>
                        <TableCell className="text-[11px] leading-relaxed">
                          <div className="flex flex-col gap-0.5">
                            {row.plan.cuts.map((cut, cutIndex) => (
                              <span key={cutIndex}>
                                <span className="font-medium text-foreground">
                                  Cây {cutIndex + 1}:
                                </span>{" "}
                                <span className="font-mono">{formatPieces(cut.pieces)}</span>
                                <span className="text-muted-foreground">
                                  {" "}· dùng {formatNumber(cut.used, 1)}mm · dư{" "}
                                  {formatNumber(cut.remnant)}mm
                                </span>
                              </span>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell className="text-[12px] font-semibold">TỔNG CỘNG</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatNumber(totals.planQty)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatNumber(totals.planBars)}
                      </TableCell>
                      <TableCell className="text-[11px] text-muted-foreground">
                        {totals.remnantCount > 0
                          ? `${formatNumber(totals.remnantCount)} đoạn dư tái sử dụng · tổng ${formatNumber(totals.remnantMm)} mm`
                          : "—"}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                {totalOversized > 0 ? (
                  <p className="text-[11px] text-gold-700">
                    {totalOversized} thanh dài hơn {formatNumber(BAR_USABLE_MM)}mm — không ghép được
                    trên cây 6000, cần cây dài hơn.
                  </p>
                ) : null}
              </div>
            ) : null}
            </div>
          )}
        </TabsContent>

      <TabsContent value="glass">
        {result.glass.length === 0 ? (
          <EmptyState icon={SquareStack} title="Không có hạng mục kính" />
        ) : (
          <div className="space-y-2">
          <div className="rounded-xl border border-border/70">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Loại kính</TableHead>
                  <TableHead className="text-right">Rộng × Cao</TableHead>
                  <TableHead className="text-right">Diện tích</TableHead>
                  <TableHead className="text-right">SL</TableHead>
                  <TableHead className="text-right">Độ dày</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.glass.map((line, index) => (
                  <TableRow key={`${line.code}-${index}`}>
                    <TableCell className="font-mono text-[12px] font-medium">{line.code}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(line.width)} × {formatNumber(line.height)} mm
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatArea(line.areaM2)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{line.qty * quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {line.thickness ? `${formatNumber(line.thickness, 2)} mm` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-[11px] font-medium text-muted-foreground">
            Tổng cộng: {formatNumber(totals.glassQty)} tấm · {formatNumber(totals.glassArea, 2)} m²
          </p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="panels">
        {result.panels.length === 0 ? (
          <EmptyState icon={PanelsTopLeft} title="Không có panel/lam" />
        ) : (
          <div className="space-y-2">
          <div className="rounded-xl border border-border/70">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Mã panel</TableHead>
                  <TableHead className="text-right">Rộng × Cao</TableHead>
                  <TableHead className="text-right">Diện tích</TableHead>
                  <TableHead className="text-right">SL</TableHead>
                  <TableHead className="text-right">Độ dày</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.panels.map((line, index) => (
                  <TableRow key={`${line.code}-${index}`}>
                    <TableCell className="font-mono text-[12px] font-medium">{line.code}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(line.width)} × {formatNumber(line.height)} mm
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatArea(line.areaM2)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{line.qty * quantity}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {line.thickness ? `${formatNumber(line.thickness, 2)} mm` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-[11px] font-medium text-muted-foreground">
            Tổng cộng: {formatNumber(totals.panelQty)} tấm · {formatNumber(totals.panelArea, 2)} m²
          </p>
          </div>
        )}
      </TabsContent>

      <TabsContent value="accessories">
        {result.accessories.length === 0 ? (
          <EmptyState icon={Calculator} title="Không có phụ kiện" />
        ) : (
          <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            {result.accessories.map((line, index) => (
              <div
                key={`${line.code}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{line.name ?? line.code}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{line.code}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{line.qty * quantity}</p>
                  <p className="text-[11px] text-muted-foreground">{line.unit}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] font-medium text-muted-foreground">
            Tổng cộng: {formatNumber(totals.accessoryQty)} (cộng số lượng mọi phụ kiện)
          </p>
          </div>
        )}
      </TabsContent>

      {pricing ? (
        <TabsContent value="pricing">
          <PricingTable pricing={pricing} quantity={quantity} />
        </TabsContent>
      ) : null}

      <TabsContent value="variables">
        <VariablesPanel variables={result.variables} />
      </TabsContent>
      </Tabs>
    </div>
  );
}
