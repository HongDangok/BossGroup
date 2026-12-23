"use client";

import { useMemo, useState } from "react";
import { Calculator, Check, Minus, Plus } from "lucide-react";
import type { OpeningType } from "@/features/catalog/types";
import { Alert } from "@/components/shared/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { categoryName } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NumberField } from "./step-dimensions";

export type QuickCellKind = "quay" | "truot" | "fix";

export type QuickConfigApply = {
  opening: OpeningType;
  params: Record<string, number>;
  width: number;
  height: number;
};

type QuickConfigState = {
  width: number;
  height: number;
  topFix: boolean;
  hFix: number;
  nOFix: number;
  cells: QuickCellKind[];
  vachW: number;
  category: string;
};

type QuickMatch = { opening: OpeningType; params: Record<string, number> };

const NEXT_KIND: Record<QuickCellKind, QuickCellKind> = { quay: "truot", truot: "fix", fix: "quay" };
const KIND_LABEL: Record<QuickCellKind, string> = {
  quay: "Mở quay",
  truot: "Mở trượt",
  fix: "Kính cố định",
};

function clampSize(value: number, fallback: number) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(20000, Math.max(200, Math.round(value)));
}

/** Tách các ô kính cố định ở mép trái/phải (lấy theo cặp đối xứng) khỏi các ô ở giữa. */
function splitEdgeCells(cells: QuickCellKind[]) {
  let lead = 0;
  while (lead < cells.length && cells[lead] === "fix") lead += 1;
  let trail = 0;
  while (trail < cells.length - lead && cells[cells.length - 1 - trail] === "fix") trail += 1;
  const middle: { kind: QuickCellKind; index: number }[] = [];
  for (let i = lead; i < cells.length - trail; i++) middle.push({ kind: cells[i], index: i });
  return { lead, trail, middle };
}

/**
 * Map cấu hình vẽ nhanh về các rule có sẵn. Chỉ nhận tổ hợp mà kho rule
 * đang có công thức: quay 1/2 cánh, trượt 2 cánh, xếp trượt 4 cánh,
 * 2 cánh + vách fix 2 bên, 2 cánh + dải fix trên.
 */
export function matchQuickConfig(cfg: QuickConfigState, openings: OpeningType[]): QuickMatch[] {
  const { lead, trail, middle } = splitEdgeCells(cfg.cells);
  const quay = middle.filter((c) => c.kind === "quay").length;
  const truot = middle.filter((c) => c.kind === "truot").length;
  const fixInMiddle = middle.some((c) => c.kind === "fix");
  const symmetric = lead === trail;
  const byCode = (code: string) =>
    openings.filter((o) => o.code === code && o.categoryCode === cfg.category);
  const matches: QuickMatch[] = [];
  if (quay > 0 && truot > 0) return matches;

  if (quay === 1 && truot === 0 && lead === 0 && !cfg.topFix) {
    for (const opening of byCode("mo-quay-1-canh")) {
      matches.push({ opening, params: { n_canh: 1 } });
    }
  }
  if (quay === 2 && truot === 0 && !fixInMiddle && symmetric) {
    // Rule cửa sổ có fix chỉ có 1 ô kính fix (không khai báo n_o_fix) —
    // chỉ nhận cấu hình 1 ô fix để hình vẽ không lệch với BOM
    if (cfg.topFix && lead === 0 && cfg.nOFix === 1) {
      for (const opening of byCode("mo-quay-2-canh-co-fix")) {
        matches.push({ opening, params: { n_canh: 2, h_fix: clampSize(cfg.hFix, 500) } });
      }
    } else if (!cfg.topFix) {
      // n_vach luôn truyền tường minh (kể cả 0) để không bị leak giá trị mặc định
      // n_vach=2 của rule X55-CD-MQ2 vào cấu hình không có vách
      const params: Record<string, number> = { n_canh: 2, n_vach: lead * 2 };
      if (lead > 0) params.vach_w = clampSize(cfg.vachW, 500);
      for (const opening of byCode("mo-quay-2-canh")) matches.push({ opening, params });
    }
  }
  if (quay === 0 && truot === 2 && lead === 0) {
    // Rule cửa sổ trượt X55 (category cua-so) chưa có vùng fix — chỉ nhận cấu hình không fix
    // để hình vẽ không lệch với BOM; cửa đi trượt (cua-di) mới hỗ trợ co_fix
    if (!cfg.topFix || cfg.category === "cua-di") {
      const params: Record<string, number> = { n_canh: 2, co_fix: cfg.topFix ? 1 : 0 };
      if (cfg.topFix) {
        params.f_fix = clampSize(cfg.hFix, 530);
        params.n_o_fix = Math.max(1, Math.round(cfg.nOFix));
      }
      for (const opening of byCode("mo-truot-2-canh")) matches.push({ opening, params });
    }
  }
  if (quay === 0 && truot === 4 && lead === 0 && !cfg.topFix) {
    for (const opening of byCode("xep-truot")) matches.push({ opening, params: {} });
  }
  return matches;
}

export function QuickConfig({
  openings,
  onApply,
}: {
  openings: OpeningType[];
  onApply: (apply: QuickConfigApply) => void;
}) {
  const [width, setWidth] = useState(2000);
  const [height, setHeight] = useState(2400);
  const [topFix, setTopFix] = useState(false);
  const [hFix, setHFix] = useState(500);
  const [nOFix, setNOFix] = useState(2);
  const [cells, setCells] = useState<QuickCellKind[]>(["quay", "quay"]);
  const [vachW, setVachW] = useState(500);
  const [category, setCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(openings.map((o) => o.categoryCode));
    return [...set].sort((a, b) => Number(a !== "cua-di") - Number(b !== "cua-di"));
  }, [openings]);
  const activeCategory = category ?? (categories.includes("cua-di") ? "cua-di" : categories[0] ?? "");

  const matches = useMemo(
    () =>
      matchQuickConfig(
        { width, height, topFix, hFix, nOFix, cells, vachW, category: activeCategory },
        openings,
      ),
    [width, height, topFix, hFix, nOFix, cells, vachW, activeCategory, openings],
  );
  const match = matches.length > 0 ? matches[0] : null;
  // Cửa đi mở quay: khung bao chỉ có 2 đứng + ngang trên, không có thanh dưới
  const swingDoor = activeCategory === "cua-di" && !topFix && cells.some((c) => c === "quay");

  function cycleCell(index: number) {
    setCells((prev) => prev.map((kind, i) => (i === index ? NEXT_KIND[kind] : kind)));
  }
  function changeCellCount(next: number) {
    setCells((prev) => {
      if (next <= prev.length) return prev.slice(0, Math.max(1, next));
      if (prev.length >= 6) return prev;
      return [...prev, prev[prev.length - 1] ?? "quay"];
    });
  }

  const sizesValid =
    Number.isFinite(width) && Number.isFinite(height) && width >= 200 && height >= 200;

  return (
    <div className="space-y-4">
      {categories.length > 1 ? (
        <div className="space-y-1.5">
          <Label>Loại sản phẩm</Label>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setCategory(code)}
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                  code === activeCategory
                    ? "border-brand-950 bg-brand-950 text-white"
                    : "border-border bg-card text-brand-950 hover:border-brand-300",
                )}
              >
                {categoryName(code)}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField
          id="qc-width"
          label="Rộng phủ bì (W)"
          value={width}
          min={200}
          max={20000}
          step={10}
          suffix="mm"
          onChange={setWidth}
        />
        <NumberField
          id="qc-height"
          label="Cao phủ bì (H)"
          value={height}
          min={200}
          max={20000}
          step={10}
          suffix="mm"
          onChange={setHeight}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Button
          type="button"
          variant={topFix ? "default" : "outline"}
          size="sm"
          className="h-9"
          onClick={() => setTopFix((v) => !v)}
        >
          {topFix ? <Check className="size-4" /> : <Plus className="size-4" />}
          Dải fix phía trên
        </Button>
        {topFix ? (
          <div className="w-36">
            <NumberField
              id="qc-hfix"
              label="Cao fix"
              value={hFix}
              min={300}
              max={20000}
              step={10}
              suffix="mm"
              onChange={setHFix}
            />
          </div>
        ) : null}
        {topFix ? (
          <Stepper label="Số ô fix" value={nOFix} min={1} max={4} onChange={setNOFix} />
        ) : null}
      </div>

      <QuickCanvas
        width={width}
        height={height}
        topFix={topFix}
        hFix={hFix}
        nOFix={nOFix}
        cells={cells}
        vachW={vachW}
        swingDoor={swingDoor}
        onCellClick={cycleCell}
      />
      <p className="text-[12px] text-muted-foreground">
        Bấm vào từng ô để đổi kiểu mở: mở quay → mở trượt → kính cố định.
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <Stepper label="Số ô" value={cells.length} min={1} max={6} onChange={changeCellCount} />
        {splitEdgeCells(cells).lead > 0 ? (
          <div className="w-36">
            <NumberField
              id="qc-vach"
              label="Rộng ô vách"
              value={vachW}
              min={200}
              max={20000}
              step={10}
              suffix="mm"
              onChange={setVachW}
            />
          </div>
        ) : null}
      </div>

      {match ? (
        <p className="text-[12px] text-muted-foreground">
          Khớp rule: <span className="font-medium text-brand-950">{match.opening.name}</span>
        </p>
      ) : (
        <Alert tone="warning" title="Chưa có công thức cho cấu hình này">
          Kiểu các ô hiện tại chưa khớp rule nào. Bấm đổi kiểu mở, thêm/bớt ô hoặc tắt dải fix để
          tìm cấu hình đã có công thức.
        </Alert>
      )}

      <Button
        disabled={!match || !sizesValid}
        onClick={() =>
          match && onApply({ opening: match.opening, params: match.params, width, height })
        }
      >
        <Calculator className="size-4" />
        Tính BOM với cấu hình này
      </Button>
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          aria-label={`Giảm ${label}`}
        >
          <Minus className="size-3.5" />
        </Button>
        <span className="w-9 text-center text-sm font-semibold tabular-nums">{value}</span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          aria-label={`Tăng ${label}`}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

const FRAME = 50;
const DIVIDER = 50;
const LINE = "#1f2937";
const GLASS_STROKE = "#8fa8c4";
const GLASS_FILL = "#eef4fb";
const GLASS_FILL_FIX = "#e2e9f2";

type DrawCell = {
  key: string;
  kind: QuickCellKind;
  sourceIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hingeLeft: boolean;
};

function QuickCanvas({
  width,
  height,
  topFix,
  hFix,
  nOFix,
  cells,
  vachW,
  swingDoor,
  onCellClick,
}: {
  width: number;
  height: number;
  topFix: boolean;
  hFix: number;
  nOFix: number;
  cells: QuickCellKind[];
  vachW: number;
  swingDoor: boolean;
  onCellClick: (index: number) => void;
}) {
  const W = clampSize(width, 2000);
  const H = clampSize(height, 2400);
  const innerX = FRAME;
  const innerW = W - 2 * FRAME;
  const { lead, trail, middle } = splitEdgeCells(cells);

  const maxFix = H - FRAME - 500;
  const fixTop =
    topFix && maxFix >= FRAME + 250
      ? Math.min(Math.max(clampSize(hFix, 500), FRAME + 250), maxFix)
      : null;
  const doorTop = fixTop ?? FRAME;
  // Cửa đi mở quay không có thanh khung dưới — cánh hạ gần sàn (khe chân ~10 mm)
  const cellBottom = swingDoor ? H - 12 : H - FRAME;
  const doorH = cellBottom - doorTop;

  const edgeCount = lead + trail;
  const vach =
    edgeCount > 0
      ? Math.min(clampSize(vachW, 500), Math.max(220, (innerW - 600) / edgeCount))
      : 0;
  const midCellW = middle.length > 0 ? Math.max(0, (innerW - edgeCount * vach) / middle.length) : 0;

  const cellsDrawn: DrawCell[] = [];
  for (let i = 0; i < lead; i++) {
    cellsDrawn.push({
      key: `l${i}`,
      kind: "fix",
      sourceIndex: i,
      x: innerX + i * vach,
      y: doorTop,
      w: vach,
      h: doorH,
      hingeLeft: false,
    });
  }
  for (let i = 0; i < middle.length; i++) {
    const cx = innerX + lead * vach + i * midCellW;
    cellsDrawn.push({
      key: `m${i}`,
      kind: middle[i].kind,
      sourceIndex: middle[i].index,
      x: cx,
      y: doorTop,
      w: midCellW,
      h: doorH,
      hingeLeft: cx + midCellW / 2 < W / 2,
    });
  }
  for (let i = 0; i < trail; i++) {
    cellsDrawn.push({
      key: `r${i}`,
      kind: "fix",
      sourceIndex: cells.length - trail + i,
      x: innerX + innerW - (trail - i) * vach,
      y: doorTop,
      w: vach,
      h: doorH,
      hingeLeft: false,
    });
  }

  const bandBarW = nOFix > 1 ? 50 : 0;
  const bandCellW = nOFix > 0 ? (innerW - (nOFix - 1) * bandBarW) / nOFix : 0;

  const fs = Math.max(30, Math.min(56, W / 24));
  const fsCell = Math.max(24, Math.min(42, W / 44));
  const dimY = H + 90;
  const dimX = W + 90;
  const padL = fixTop !== null ? 190 : 80;
  const padR = 190;
  const padT = 50;
  const padB = 190;

  return (
    <svg
      viewBox={`${-padL} ${-padT} ${W + padL + padR} ${H + padT + padB}`}
      className="h-auto w-full rounded-xl border border-border bg-white"
      style={{ maxHeight: "48vh" }}
      role="img"
      aria-label="Sơ đồ chia ô — bấm vào ô để đổi kiểu mở"
    >
      <defs>
        <marker
          id="qc-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="60"
          markerHeight="60"
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={LINE} />
        </marker>
      </defs>

      {swingDoor ? (
        <g stroke={LINE} strokeWidth={18} strokeLinecap="square">
          <line x1={0} y1={0} x2={W} y2={0} />
          <line x1={0} y1={0} x2={0} y2={H} />
          <line x1={W} y1={0} x2={W} y2={H} />
        </g>
      ) : (
        <rect x={0} y={0} width={W} height={H} fill="#ffffff" stroke={LINE} strokeWidth={18} />
      )}

      {fixTop !== null
        ? Array.from({ length: nOFix }, (_, i) => (
            <rect
              key={`band-${i}`}
              x={innerX + i * (bandCellW + bandBarW)}
              y={FRAME}
              width={Math.max(0, bandCellW)}
              height={Math.max(0, fixTop - FRAME - DIVIDER / 2)}
              fill={GLASS_FILL_FIX}
              stroke={LINE}
              strokeWidth={14}
            />
          ))
        : null}
      {fixTop !== null ? (
        <rect
          x={FRAME}
          y={doorTop - DIVIDER / 2}
          width={W - 2 * FRAME}
          height={DIVIDER}
          fill="#d8e0ea"
          stroke={LINE}
          strokeWidth={8}
        />
      ) : null}

      {cellsDrawn.map((cell) => {
        const inset = cell.kind === "fix" ? 26 : cell.kind === "truot" ? 35 : 45;
        const gx = cell.x + inset;
        const gy = cell.y + inset;
        const gw = Math.max(0, cell.w - 2 * inset);
        const gh = Math.max(0, cell.h - 2 * inset);
        return (
          <g
            key={cell.key}
            role="button"
            className="cursor-pointer"
            onClick={() => onCellClick(cell.sourceIndex)}
          >
            <title>{`${KIND_LABEL[cell.kind]} — bấm để đổi kiểu mở`}</title>
            <rect
              x={cell.x}
              y={cell.y}
              width={cell.w}
              height={cell.h}
              fill="#ffffff"
              stroke={LINE}
              strokeWidth={16}
            />
            <rect
              x={gx}
              y={gy}
              width={gw}
              height={gh}
              fill={cell.kind === "fix" ? GLASS_FILL_FIX : GLASS_FILL}
              stroke={GLASS_STROKE}
              strokeWidth={6}
            />
            {cell.kind === "quay" && gw > 120 && gh > 120 ? (
              <line
                x1={cell.hingeLeft ? gx : gx + gw}
                y1={gy + gh}
                x2={cell.hingeLeft ? gx + gw : gx}
                y2={gy}
                stroke={LINE}
                strokeWidth={12}
                markerEnd="url(#qc-arrow)"
              />
            ) : null}
            {cell.kind === "truot" && gw > 260 && gh > 120 ? (
              <line
                x1={cell.hingeLeft ? gx + gw / 2 - 110 : gx + gw / 2 + 110}
                y1={gy + gh / 2}
                x2={cell.hingeLeft ? gx + gw / 2 + 110 : gx + gw / 2 - 110}
                y2={gy + gh / 2}
                stroke={LINE}
                strokeWidth={12}
                markerEnd="url(#qc-arrow)"
              />
            ) : null}
            {cell.w > 260 ? (
              <text
                x={cell.x + cell.w / 2}
                y={cell.y + cell.h - 34}
                textAnchor="middle"
                fontSize={fsCell}
                fill={LINE}
              >
                {formatNumber(Math.round(cell.w))}
              </text>
            ) : null}
          </g>
        );
      })}

      <g stroke={LINE} strokeWidth={5}>
        <line x1={0} y1={H} x2={0} y2={dimY + 30} />
        <line x1={W} y1={H} x2={W} y2={dimY + 30} />
        <line
          x1={0}
          y1={dimY}
          x2={W}
          y2={dimY}
          markerStart="url(#qc-arrow)"
          markerEnd="url(#qc-arrow)"
        />
      </g>
      <text x={W / 2} y={dimY - 26} textAnchor="middle" fontSize={fs} fill={LINE} fontWeight={600}>
        {formatNumber(W)}
      </text>

      <g stroke={LINE} strokeWidth={5}>
        <line x1={W} y1={0} x2={dimX + 30} y2={0} />
        <line x1={W} y1={H} x2={dimX + 30} y2={H} />
        <line
          x1={dimX}
          y1={0}
          x2={dimX}
          y2={H}
          markerStart="url(#qc-arrow)"
          markerEnd="url(#qc-arrow)"
        />
      </g>
      <text
        x={dimX + 34}
        y={H / 2}
        textAnchor="middle"
        fontSize={fs}
        fill={LINE}
        fontWeight={600}
        transform={`rotate(90 ${dimX + 34} ${H / 2})`}
      >
        {formatNumber(H)}
      </text>

      {fixTop !== null ? (
        <>
          <g stroke={LINE} strokeWidth={5}>
            <line x1={0} y1={0} x2={-120} y2={0} />
            <line x1={0} y1={doorTop} x2={-120} y2={doorTop} />
            <line
              x1={-90}
              y1={0}
              x2={-90}
              y2={doorTop}
              markerStart="url(#qc-arrow)"
              markerEnd="url(#qc-arrow)"
            />
          </g>
          <text
            x={-122}
            y={doorTop / 2}
            textAnchor="middle"
            fontSize={fs}
            fill={LINE}
            fontWeight={600}
            transform={`rotate(-90 -122 ${doorTop / 2})`}
          >
            {formatNumber(Math.round(fixTop))}
          </text>
        </>
      ) : null}
    </svg>
  );
}
