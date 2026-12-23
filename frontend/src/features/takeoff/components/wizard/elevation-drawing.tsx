"use client";

import { useMemo } from "react";
import type { OpeningType } from "@/features/catalog/types";
import { formatNumber } from "@/lib/format";

const FRAME = 50;
const OVERLAP = 60;
const DIVIDER = 50;
const LINE = "#1f2937";
const GLASS_STROKE = "#8fa8c4";
const GLASS_FILL = "#eef4fb";
const DIM_OFF = 110;

type Symbol =
  | { type: "turn"; hinge: "left" | "right" }
  | { type: "slide"; dir: 1 | -1; back?: boolean }
  | { type: "fixed" };

type Panel = {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  glassInset: number;
  symbol: Symbol;
};

type Layout = {
  W: number;
  H: number;
  panels: Panel[];
  fixBand: number;
  doorY: number;
  fixValue: number | null;
  swingDoor: boolean;
};

function clampSize(value: number | undefined, fallback: number) {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(20000, Math.max(200, Math.round(value)));
}

function computeLayout(
  opening: OpeningType,
  params: Record<string, number> | undefined,
  width: number,
  height: number,
): Layout {
  const p = params ?? {};
  const W = clampSize(width, 2000);
  const H = clampSize(height, 2400);
  const innerX = FRAME;
  const innerY = FRAME;
  const innerW = W - 2 * FRAME;
  const innerH = H - 2 * FRAME;

  const slug = opening.code;
  const isXT = slug.includes("xep-truot");
  const isSlide = !isXT && slug.includes("mo-truot");
  const isTurn = !isXT && !isSlide && slug.includes("mo-quay");
  // Cửa đi mở quay: khung bao chỉ có 2 đứng + ngang trên, không có thanh dưới
  const swingDoor = opening.categoryCode === "cua-di" && isTurn;

  const fixRaw = p.h_fix ?? (p.co_fix === 1 ? p.f_fix : undefined);
  const fixValue = fixRaw !== undefined && Number.isFinite(fixRaw) ? fixRaw : null;
  const fixBand =
    fixValue !== null && fixValue > FRAME + 300 && fixValue < H - FRAME - 400
      ? fixValue - FRAME
      : 0;

  const doorY = innerY + fixBand;
  const doorH = swingDoor ? H - 12 - doorY : innerH - fixBand;
  const panels: Panel[] = [];

  if (fixBand > 0) {
    const nCells = Math.max(1, Math.round(p.n_o_fix ?? 1));
    const barW = nCells > 1 ? Math.min(60, Math.max(24, p.do_giua_fix ?? 33)) : 0;
    const cellW = (innerW - (nCells - 1) * barW) / nCells;
    for (let i = 0; i < nCells; i++) {
      panels.push({
        key: `fix-${i}`,
        x: innerX + i * (cellW + barW),
        y: innerY,
        w: cellW,
        h: fixBand - DIVIDER / 2,
        glassInset: Math.min(40, p.lep_kinh_fix ?? 30),
        symbol: { type: "fixed" },
      });
    }
  }

  // n_vach là tổng số ô vách chia đều 2 bên (rule X55-CD-MQ2: 2 ô = 1 ô/bên)
  const nVach = Math.max(0, Math.round(p.n_vach ?? 0));
  const vachW = Math.max(0, p.vach_w ?? 0);
  let leftW = 0;
  let rightW = 0;
  if (nVach > 0 && vachW > 0 && nVach * vachW <= innerW - 600) {
    const leftCount = Math.ceil(nVach / 2);
    const rightCount = nVach - leftCount;
    leftW = leftCount * vachW;
    rightW = rightCount * vachW;
    for (let i = 0; i < leftCount; i++) {
      panels.push({
        key: `vach-l-${i}`,
        x: innerX + i * vachW,
        y: doorY,
        w: vachW,
        h: doorH,
        glassInset: Math.min(40, p.mat_dung_vach ?? 28),
        symbol: { type: "fixed" },
      });
    }
    for (let i = 0; i < rightCount; i++) {
      panels.push({
        key: `vach-r-${i}`,
        x: innerX + innerW - (i + 1) * vachW,
        y: doorY,
        w: vachW,
        h: doorH,
        glassInset: Math.min(40, p.mat_dung_vach ?? 28),
        symbol: { type: "fixed" },
      });
    }
  }

  const midX = innerX + leftW;
  const midW = innerW - leftW - rightW;

  if (isTurn) {
    const n = Math.max(1, Math.round(p.n_canh ?? (slug.includes("1-canh") ? 1 : 2)));
    const gap = Math.min(12, midW / (4 * n));
    const sashW = (midW - (n - 1) * gap) / n;
    for (let i = 0; i < n; i++) {
      panels.push({
        key: `canh-${i}`,
        x: midX + i * (sashW + gap),
        y: doorY,
        w: sashW,
        h: doorH,
        glassInset: Math.min(64, p.d_kinh_canh ?? 30),
        symbol: { type: "turn", hinge: i + 0.5 < n / 2 ? "left" : "right" },
      });
    }
  } else if (isSlide) {
    const pw = (midW + OVERLAP) / 2;
    const inset = Math.min(48, (p.d_kinh_ngang ?? 60) / 2);
    panels.push({
      key: "tr-0",
      x: midX,
      y: doorY,
      w: pw,
      h: doorH,
      glassInset: inset,
      symbol: { type: "slide", dir: 1 },
    });
    panels.push({
      key: "tr-1",
      x: midX + midW - pw,
      y: doorY,
      w: pw,
      h: doorH,
      glassInset: inset,
      symbol: { type: "slide", dir: -1 },
    });
  } else if (isXT) {
    const pw = (midW + 3 * OVERLAP) / 4;
    for (let i = 0; i < 4; i++) {
      panels.push({
        key: `xt-${i}`,
        x: midX + i * (pw - OVERLAP),
        y: doorY,
        w: pw,
        h: doorH,
        glassInset: 28,
        symbol: { type: "slide", dir: i % 2 === 0 ? 1 : -1, back: i % 2 === 1 },
      });
    }
  } else {
    panels.push({
      key: "fixed-all",
      x: midX,
      y: doorY,
      w: midW,
      h: doorH,
      glassInset: 28,
      symbol: { type: "fixed" },
    });
  }

  return { W, H, panels, fixBand, doorY, fixValue, swingDoor };
}

function PanelShape({ panel }: { panel: Panel }) {
  const back = panel.symbol.type === "slide" && panel.symbol.back;
  const dash = back ? "44 26" : undefined;
  const g = panel.glassInset;
  const gx = panel.x + g;
  const gy = panel.y + g;
  const gw = panel.w - 2 * g;
  const gh = panel.h - 2 * g;

  return (
    <g>
      <rect
        x={panel.x}
        y={panel.y}
        width={panel.w}
        height={panel.h}
        fill="#ffffff"
        stroke={LINE}
        strokeWidth={16}
        strokeDasharray={dash}
      />
      <rect
        x={gx}
        y={gy}
        width={gw}
        height={gh}
        fill={GLASS_FILL}
        stroke={GLASS_STROKE}
        strokeWidth={6}
        strokeDasharray={back ? "30 18" : undefined}
      />
      {panel.symbol.type === "turn" && gw > 120 && gh > 120 ? (
        <line
          x1={panel.symbol.hinge === "left" ? gx : gx + gw}
          y1={gy + gh}
          x2={panel.symbol.hinge === "left" ? gx + gw : gx}
          y2={gy}
          stroke={LINE}
          strokeWidth={12}
          markerEnd="url(#ed-arrow)"
        />
      ) : null}
      {panel.symbol.type === "slide" && gw > 260 && gh > 120 ? (
        <line
          x1={panel.symbol.dir === 1 ? gx + gw / 2 - 110 : gx + gw / 2 + 110}
          y1={gy + gh / 2}
          x2={panel.symbol.dir === 1 ? gx + gw / 2 + 110 : gx + gw / 2 - 110}
          y2={gy + gh / 2}
          stroke={LINE}
          strokeWidth={12}
          markerEnd="url(#ed-arrow)"
        />
      ) : null}
    </g>
  );
}

export function ElevationDrawing({
  opening,
  params,
  width,
  height,
}: {
  opening: OpeningType;
  params?: Record<string, number>;
  width: number;
  height: number;
}) {
  const layout = useMemo(
    () => computeLayout(opening, params, width, height),
    [opening, params, width, height],
  );
  const { W, H, panels, fixBand, doorY, fixValue, swingDoor } = layout;

  const backPanels = panels.filter((p) => p.symbol.type === "slide" && p.symbol.back);
  const frontPanels = panels.filter((p) => !(p.symbol.type === "slide" && p.symbol.back));

  const padL = fixBand > 0 ? 250 : 70;
  const padR = 250;
  const padT = 60;
  const padB = 240;
  const fontSize = Math.max(36, Math.min(64, Math.min(W, H) / 16));
  const dimY = H + DIM_OFF;
  const dimX = W + DIM_OFF;

  return (
    <svg
      viewBox={`${-padL} ${-padT} ${W + padL + padR} ${H + padT + padB}`}
      className="h-auto w-full"
      style={{ maxHeight: "56vh" }}
      role="img"
      aria-label={`Mặt đứng ${opening.name} ${formatNumber(W)} × ${formatNumber(H)} mm`}
    >
      <defs>
        <marker
          id="ed-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="80"
          markerHeight="80"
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

      {fixBand > 0 ? (
        <rect
          x={FRAME}
          y={doorY - DIVIDER / 2}
          width={W - 2 * FRAME}
          height={DIVIDER}
          fill="#d8e0ea"
          stroke={LINE}
          strokeWidth={8}
        />
      ) : null}

      {backPanels.map((panel) => (
        <PanelShape key={panel.key} panel={panel} />
      ))}
      {frontPanels.map((panel) => (
        <PanelShape key={panel.key} panel={panel} />
      ))}

      {/* Kích thước rộng W */}
      <g stroke={LINE} strokeWidth={6}>
        <line x1={0} y1={H} x2={0} y2={dimY + 40} />
        <line x1={W} y1={H} x2={W} y2={dimY + 40} />
        <line x1={0} y1={dimY} x2={W} y2={dimY} markerStart="url(#ed-arrow)" markerEnd="url(#ed-arrow)" />
      </g>
      <text x={W / 2} y={dimY - 32} textAnchor="middle" fontSize={fontSize} fill={LINE} fontWeight={600}>
        {formatNumber(W)}
      </text>

      {/* Kích thước cao H */}
      <g stroke={LINE} strokeWidth={6}>
        <line x1={W} y1={0} x2={dimX + 40} y2={0} />
        <line x1={W} y1={H} x2={dimX + 40} y2={H} />
        <line x1={dimX} y1={0} x2={dimX} y2={H} markerStart="url(#ed-arrow)" markerEnd="url(#ed-arrow)" />
      </g>
      <text
        x={dimX + 42}
        y={H / 2}
        textAnchor="middle"
        fontSize={fontSize}
        fill={LINE}
        fontWeight={600}
        transform={`rotate(90 ${dimX + 42} ${H / 2})`}
      >
        {formatNumber(H)}
      </text>

      {/* Kích thước vùng fix */}
      {fixBand > 0 && fixValue !== null ? (
        <>
          <g stroke={LINE} strokeWidth={6}>
            <line x1={0} y1={0} x2={-DIM_OFF - 40} y2={0} />
            <line x1={0} y1={doorY} x2={-DIM_OFF - 40} y2={doorY} />
            <line
              x1={-DIM_OFF}
              y1={0}
              x2={-DIM_OFF}
              y2={doorY}
              markerStart="url(#ed-arrow)"
              markerEnd="url(#ed-arrow)"
            />
          </g>
          <text
            x={-DIM_OFF - 44}
            y={doorY / 2}
            textAnchor="middle"
            fontSize={fontSize}
            fill={LINE}
            fontWeight={600}
            transform={`rotate(-90 ${-DIM_OFF - 44} ${doorY / 2})`}
          >
            {formatNumber(fixValue)}
          </text>
        </>
      ) : null}
    </svg>
  );
}
