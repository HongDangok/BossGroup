"use client";

import { useMemo, useState } from "react";
import { CircuitBoard, FileSpreadsheet, Info, Ruler, Wrench } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatNumber } from "@/lib/format";
import type { DrawingScene, BomSheet } from "../types";
import { DrawingViewer } from "./drawing-viewer";

type TabKey = "drawing" | "bom" | "specs";

const TABS: Array<{ key: TabKey; label: string; icon: typeof CircuitBoard }> = [
  { key: "drawing", label: "Bản vẽ kỹ thuật", icon: CircuitBoard },
  { key: "bom", label: "BOM tham chiếu", icon: FileSpreadsheet },
  { key: "specs", label: "Thông số", icon: Info },
];

export function DrawingTab({ scene, bom }: { scene: DrawingScene; bom: BomSheet }) {
  const [active, setActive] = useState<TabKey>("drawing");

  const counts = scene.meta.counts;
  const dims = useMemo(
    () => scene.entities.filter((entity) => entity.kind === "dimension"),
    [scene.entities],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Bản vẽ & bóc tách"
        title="Bản vẽ kỹ thuật"
        description="Xem bản vẽ kỹ thuật mẫu kèm thử thao tác trực tiếp trên bản vẽ bằng React Konva — kéo, phóng to, chọn phần tử, đo khoảng cách."
        actions={
          <Button asChild variant="outline">
            <a href="/takeoff/new" title="Bóc tách wizard">
              <Wrench className="size-4" />
              Bóc tách mới
            </a>
          </Button>
        }
      />

      <Tabs value={active} onValueChange={(value) => setActive(value as TabKey)}>
        <TabsList className="w-full sm:w-auto">
          {TABS.map(({ key, label, icon: Icon }) => (
            <TabsTrigger key={key} value={key} className="flex-1 sm:flex-none">
              <Icon className="size-4" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="drawing" className="mt-4">
          <DrawingViewer scene={scene} />
        </TabsContent>

        <TabsContent value="bom" className="mt-4">
          <div className="surface overflow-hidden">
            <div className="border-b border-border/70 px-4 py-3">
              <p className="eyebrow">BOM tham chiếu</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Dữ liệu từ bảng bóc tách mẫu ({bom.source}) — tham chiếu tham số kỹ thuật của bản vẽ.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left">
                    <th className="table-head px-4 py-2.5">STT</th>
                    <th className="table-head px-4 py-2.5">Tên gọi</th>
                    <th className="table-head px-4 py-2.5">Mã nhôm</th>
                    <th className="table-head px-4 py-2.5">Mã cửa</th>
                    <th className="table-head px-4 py-2.5">Góc cắt</th>
                    <th className="table-head px-4 py-2.5 text-right">Dài (mm)</th>
                    <th className="table-head px-4 py-2.5 text-right">SL thanh</th>
                  </tr>
                </thead>
                <tbody>
                  {bom.rows.map((row) => (
                    <tr key={String(row.stt) + "-" + row.name} className="border-b border-border/50 last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{row.stt}</td>
                      <td className="px-4 py-2.5 font-medium">{row.name}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-brand-800">{row.code}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px]">{row.doorCode || "—"}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{row.angle || "—"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{row.length === null || row.length === "" ? "—" : formatNumber(Number(row.length))}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">{row.qty ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="specs" className="mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="surface p-5">
              <p className="eyebrow">Bản vẽ</p>
              <dl className="mt-3 space-y-2 text-sm">
                <SpecRow label="Nguồn" value={scene.meta.source} />
                <SpecRow label="Hệ thống" value={`${scene.meta.bbox.width.toFixed(0)} × ${scene.meta.bbox.height.toFixed(0)} mm`} />
                <SpecRow label="Tổng phần tử" value={String(scene.meta.entityCount)} />
                <SpecRow label="Số lớp" value={String(scene.meta.layerCount)} />
                <SpecRow label="Generated" value={new Date(scene.meta.generatedAt).toLocaleString("vi-VN")} />
              </dl>
            </div>

            <div className="surface p-5">
              <p className="eyebrow">Thành phần</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <SpecChip label="Đường thẳng" value={counts?.line ?? 0} />
                <SpecChip label="Đa tuyến" value={counts?.polyline ?? 0} />
                <SpecChip label="Arc" value={counts?.arc ?? 0} />
                <SpecChip label="Kích thước" value={counts?.dimension ?? 0} />
                <SpecChip label="Chữ" value={(counts?.text ?? 0) + (counts?.mtext ?? 0)} />
              </div>
            </div>

            <div className="surface p-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Kích thước ({dims.length})</p>
                <Ruler className="size-4 text-muted-foreground" />
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {dims.map((dim) => {
                  // Giá trị đo của CAD (group 42) — không suy lại từ hình học,
                  // vì 2 điểm đầu-cuối cũ là điểm giữa đường kích thước.
                  const label = dim.label ?? String(Math.round(dim.value));
                  return (
                    <div key={dim.id} className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
                      <p className="font-mono text-lg font-semibold tabular-nums text-brand-950">
                        {label}
                        <span className="ml-1 text-xs font-normal text-muted-foreground">mm</span>
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {dim.layer} · {dim.id}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="max-w-[65%] truncate font-medium text-foreground" title={String(value)}>
        {value}
      </dd>
    </div>
  );
}

function SpecChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums text-brand-950">{value}</p>
    </div>
  );
}
