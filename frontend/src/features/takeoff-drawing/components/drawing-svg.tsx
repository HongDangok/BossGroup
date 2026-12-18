"use client";

import { memo, useMemo } from "react";
import type { DrawingScene, SceneEntity } from "../types";

export const DrawingSvg = memo(function DrawingSvg({
  scene,
  layers,
  selectedId,
  view,
}: {
  scene: DrawingScene;
  layers: Array<{ name: string; color: string; visible: boolean }>;
  selectedId: string | null;
  view: { scale: number; tx: number; ty: number };
}) {
  const layerMap = useMemo(() => new Map(layers.map((l) => [l.name, l])), [layers]);

  const transform = `translate(${view.tx},${view.ty}) scale(${view.scale},${-view.scale})`;

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label="Bản vẽ kỹ thuật"
    >
      <g transform={transform}>
        {scene.entities.map((entity) => {
          if (entity.kind === "text" || entity.kind === "mtext") {
            const layer = layerMap.get(entity.layer);
            if (!layer || !layer.visible) return null;
            return (
              <TextEntity key={entity.id} entity={entity} color={layer.color} selected={entity.id === selectedId} />
            );
          }
          if (entity.kind === "dimension") {
            const layer = layerMap.get(entity.layer);
            if (!layer || !layer.visible) return null;
            return (
              <DimensionEntity
                key={entity.id}
                entity={entity}
                color={layer.color}
                selected={entity.id === selectedId}
                viewScale={view.scale}
              />
            );
          }
          return (
            <GeometryEntity
              key={entity.id}
              entity={entity}
              layer={layerMap.get(entity.layer)}
              selected={entity.id === selectedId}
              viewScale={view.scale}
            />
          );
        })}
      </g>
    </svg>
  );
});

function GeometryEntity({
  entity,
  layer,
  selected,
  viewScale,
}: {
  entity: Extract<SceneEntity, { kind: "line" | "polyline" | "arc" }>;
  layer?: { name: string; color: string; visible: boolean };
  selected?: boolean;
  viewScale: number;
}) {
  if (!layer || !layer.visible) return null;
  const color = layer.color;
  // Thin, screen-adaptive stroke (~1.1px on screen): a fixed world width looks
  // fat when zoomed in and vanishes when zoomed out. Clamp in world units so
  // extreme zooms stay sane. A real DXF polyline width, when present, is
  // honoured but kept within [0.6x, 2x] of the base stroke.
  const baseStroke = Math.min(7, Math.max(0.45, 1.1 / viewScale));
  const width =
    entity.kind === "polyline" && entity.width > 0
      ? Math.min(baseStroke * 2, Math.max(baseStroke * 0.6, entity.width))
      : baseStroke;
  const strokeWidth = selected ? width * 1.5 : width;

  if (entity.kind === "line") {
    return (
      <line
        x1={entity.x1}
        y1={entity.y1}
        x2={entity.x2}
        y2={entity.y2}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        opacity={selected ? 1 : 0.92}
      />
    );
  }
  if (entity.kind === "polyline") {
    if (entity.closed) {
      return (
        <polygon
          points={entity.points.map(([x, y]) => `${x},${y}`).join(" ")}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={selected ? 1 : 0.92}
        />
      );
    }
    return (
      <polyline
        points={entity.points.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={selected ? 1 : 0.92}
      />
    );
  }
  // arc
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const sx = entity.cx + entity.r * Math.cos(rad(entity.startAngle));
  const sy = entity.cy + entity.r * Math.sin(rad(entity.startAngle));
  const ex = entity.cx + entity.r * Math.cos(rad(entity.endAngle));
  const ey = entity.cy + entity.r * Math.sin(rad(entity.endAngle));
  let sweep = entity.endAngle - entity.startAngle;
  if (sweep <= 0) sweep += 360;
  const largeArc = sweep > 180 ? 1 : 0;
  // SVG arcs inside a y-flipped group need the mirrored sweep flag
  return (
    <path
      d={`M ${sx} ${sy} A ${entity.r} ${entity.r} 0 ${largeArc} 1 ${ex} ${ey}`}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      opacity={selected ? 1 : 0.92}
    />
  );
}

function TextEntity({
  entity,
  color,
  selected,
}: {
  entity: Extract<SceneEntity, { kind: "text" | "mtext" }>;
  color: string;
  selected?: boolean;
}) {
  // Counter-flip inside the y-flipped group so text renders upright
  const lines = entity.kind === "mtext" ? entity.lines : [entity.content];
  const fontSize = entity.height;
  return (
    <g transform={`translate(${entity.x},${entity.y}) scale(1,-1)`}>
      {lines.map((line, index) => (
        <text
          key={index}
          x={0}
          y={index * fontSize * 1.25}
          fontSize={fontSize}
          fontFamily="Inter, 'Be Vietnam Pro', system-ui, sans-serif"
          fontWeight={500}
          fill={color}
          opacity={selected ? 1 : 0.85}
          textAnchor="start"
          dominantBaseline="middle"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function DimensionEntity({
  entity,
  color,
  selected,
  viewScale,
}: {
  entity: Extract<SceneEntity, { kind: "dimension" }>;
  color: string;
  selected?: boolean;
  viewScale: number;
}) {
  const dx = entity.x2 - entity.x1;
  const dy = entity.y2 - entity.y1;
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;

  const dir = { x: dx / length, y: dy / length };
  let perp = { x: -dir.y, y: dir.x };
  // Orient the perpendicular toward the CAD dimension-line point (group 10/20)
  // so extension/dimension lines are drawn on the correct side of the geometry.
  const toLine = { x: entity.lineX - entity.x1, y: entity.lineY - entity.y1 };
  if (toLine.x * perp.x + toLine.y * perp.y < 0) perp = { x: -perp.x, y: -perp.y };
  const offset = Math.abs(toLine.x * perp.x + toLine.y * perp.y);

  // Dimension-line endpoints: project the two measured points onto the line
  // through the CAD point parallel to the measured direction.
  const endA = { x: entity.x1 + perp.x * offset, y: entity.y1 + perp.y * offset };
  const endB = { x: entity.x2 + perp.x * offset, y: entity.y2 + perp.y * offset };

  // Screen-adaptive sizes: CAD text/stroke units vanish when the whole sheet is
  // fitted on screen (~0.08 px/mm), so grow them as the user zooms out.
  const fontSize = Math.min(260, Math.max(52, 13 / viewScale));
  // Thin dimension lines too (~1px on screen), same adaptive approach.
  const lineWidth = Math.min(7, Math.max(0.4, 1.05 / viewScale));
  const tick = Math.min(42, Math.max(14, fontSize * 0.45));
  const overshoot = Math.max(20, fontSize * 0.45);

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  // clamp label angle so text never upside down
  const labelAngle = angle > 90 || angle < -90 ? angle + 180 : angle;
  const labelText = entity.label ?? String(Math.round(entity.value));
  // Tiny dimensions (e.g. 2 mm detail) cannot host their label on the line:
  // push the label outside the dimension line, as CAD does.
  const textWidth = labelText.length * fontSize * 0.62;
  const labelLift = length < textWidth ? fontSize * 1.15 : 0;
  const midX = (endA.x + endB.x) / 2 + perp.x * labelLift;
  const midY = (endA.y + endB.y) / 2 + perp.y * labelLift;

  const strokeWidth = selected ? lineWidth * 1.5 : lineWidth;
  const ends: Array<{ measured: { x: number; y: number }; end: { x: number; y: number } }> = [
    { measured: { x: entity.x1, y: entity.y1 }, end: endA },
    { measured: { x: entity.x2, y: entity.y2 }, end: endB },
  ];

  return (
    <g opacity={selected ? 1 : 0.95}>
      {/* extension lines: measured point -> dimension line (+ overshoot) */}
      {ends.map(({ measured, end }, i) => (
        <line
          key={`ext-${i}`}
          x1={measured.x}
          y1={measured.y}
          x2={end.x + perp.x * overshoot}
          y2={end.y + perp.y * overshoot}
          stroke={color}
          strokeWidth={strokeWidth * 0.7}
          strokeLinecap="round"
          opacity={0.75}
        />
      ))}
      {/* dimension line */}
      <line x1={endA.x} y1={endA.y} x2={endB.x} y2={endB.y} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      {/* end ticks */}
      {ends.map(({ end }, i) => (
        <line
          key={`tick-${i}`}
          x1={end.x - perp.x * tick}
          y1={end.y - perp.y * tick}
          x2={end.x + perp.x * tick}
          y2={end.y + perp.y * tick}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ))}
      {/* label: CAD value (group 42) or CAD text override (group 1) */}
      <g transform={`translate(${midX},${midY}) rotate(${labelAngle}) scale(1,-1)`}>
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontWeight={700}
          fill={color}
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={fontSize * 0.14}
          paintOrder="stroke"
        >
          {labelText}
        </text>
      </g>
    </g>
  );
}
