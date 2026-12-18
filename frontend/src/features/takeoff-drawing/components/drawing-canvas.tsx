"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Line, Text, Circle, Group, Rect } from "react-konva";
import {
  Hand,
  Layers,
  Maximize2,
  MousePointer2,
  RotateCcw,
  Ruler,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { DrawingScene, SceneEntity } from "../types";
import { DrawingSvg } from "./drawing-svg";
import { cn } from "@/lib/utils";

type Tool = "pan" | "select" | "measure";
type View = { scale: number; tx: number; ty: number };
type Point = { x: number; y: number };
type StagePointerEvent = {
  evt: { clientX: number; clientY: number; deltaY?: number; preventDefault: () => void };
  canceled?: boolean;
};

const MIN_SCALE = 0.004;
const MAX_SCALE = 4;

const GRID_BACKGROUND = [
  "linear-gradient(to right, rgba(15,23,42,0.05) 1px, transparent 1px)",
  "linear-gradient(to bottom, rgba(15,23,42,0.05) 1px, transparent 1px)",
  "linear-gradient(to right, rgba(15,23,42,0.1) 1px, transparent 1px)",
  "linear-gradient(to bottom, rgba(15,23,42,0.1) 1px, transparent 1px)",
].join(",");
const GRID_SIZE = "24px 24px, 24px 24px, 120px 120px, 120px 120px";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function DrawingCanvas({ scene }: { scene: DrawingScene }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ scale: 0.1, tx: 0, ty: 0 });
  const [tool, setTool] = useState<Tool>("pan");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [measure, setMeasure] = useState<{ a: Point; b: Point | null } | null>(null);
  const [cursorMm, setCursorMm] = useState<Point | null>(null);
  const [layers, setLayers] = useState(() =>
    scene.layers.map((layer) => ({ ...layer, visible: true })),
  );
  const [layersOpen, setLayersOpen] = useState(true);
  const fittedRef = useRef(false);
  const panRef = useRef<{ startX: number; startY: number; tx: number; ty: number } | null>(null);
  const measureRef = useRef(false);

  // clear measure when leaving measure mode
  useEffect(() => {
    if (tool !== "measure") setMeasure(null);
  }, [tool]);

  const entities = scene.entities;
  const layerMap = useMemo(() => new Map(layers.map((layer) => [layer.name, layer])), [layers]);

  const px = useCallback((x: number) => view.tx + x * view.scale, [view]);
  const py = useCallback((y: number) => view.ty - y * view.scale, [view]);
  const mmFromPx = useCallback(
    (sx: number, sy: number): Point => ({
      x: (sx - view.tx) / view.scale,
      y: (view.ty - sy) / view.scale,
    }),
    [view],
  );

  const fit = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const { width: cw, height: ch } = el.getBoundingClientRect();
    if (cw === 0 || ch === 0) return;
    const { width, height, minX, maxY } = scene.meta.bbox;
    const padding = 24;
    const scale = Math.min(
      (cw - padding * 2) / width,
      (ch - padding * 2) / height,
    );
    const tx = (cw - width * scale) / 2 - minX * scale;
    const ty = (ch - height * scale) / 2 + maxY * scale;
    setView({ scale, tx, ty });
  }, [scene.meta.bbox]);

  // observe container size and fit once
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      setSize({ w: width, h: height });
      if (!fittedRef.current && width > 0 && height > 0) {
        fittedRef.current = true;
        const { width: bw, height: bh, minX, maxY } = scene.meta.bbox;
        const padding = 24;
        const scale = Math.min((width - padding * 2) / bw, (height - padding * 2) / bh);
        const tx = (width - bw * scale) / 2 - minX * scale;
        const ty = (height - bh * scale) / 2 + maxY * scale;
        setView({ scale, tx, ty });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [scene.meta.bbox]);

  // selected entity summary
  const selected = useMemo(
    () => entities.find((entity) => entity.id === selectedId) ?? null,
    [entities, selectedId],
  );

  // ---------- pointer logic ----------

  const localPoint = (e: StagePointerEvent): Point => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: e.evt.clientX - rect.left, y: e.evt.clientY - rect.top };
  };

  const onStagePointerDown = (e: StagePointerEvent) => {
    const { x, y } = localPoint(e);
    if (tool === "pan") {
      panRef.current = { startX: x, startY: y, tx: view.tx, ty: view.ty };
      return;
    }
    if (tool === "measure") {
      measureRef.current = true;
      const mm = mmFromPx(x, y);
      setMeasure({ a: mm, b: mm });
      return;
    }
  };

  const onStagePointerMove = (e: StagePointerEvent) => {
    const { x, y } = localPoint(e);
    setCursorMm(mmFromPx(x, y));
    if (tool === "pan" && panRef.current) {
      const start = panRef.current;
      setView({
        scale: view.scale,
        tx: start.tx + (x - start.startX),
        ty: start.ty + (y - start.startY),
      });
      return;
    }
    if (tool === "measure" && measureRef.current) {
      const mm = mmFromPx(x, y);
      setMeasure((current) =>
        current ? { a: current.a, b: mm } : current,
      );
    }
  };

  const onStagePointerUp = () => {
    panRef.current = null;
    measureRef.current = false;
  };

  const onWheel = (e: StagePointerEvent) => {
    e.evt.preventDefault();
    const rect = wrapperRef.current?.getBoundingClientRect();
    const mx = rect ? e.evt.clientX - rect.left : 0;
    const my = rect ? e.evt.clientY - rect.top : 0;
    const { scale, tx, ty } = view;
    const factor = Math.exp(-(e.evt.deltaY ?? 0) * 0.0015);
    const next = clamp(scale * factor, MIN_SCALE, MAX_SCALE);
    if (next === scale) return;
    const cadX = (mx - tx) / scale;
    const cadY = (ty - my) / scale;
    setView({ scale: next, tx: mx - cadX * next, ty: my + cadY * next });
  };

  const zoomBy = (factor: number) => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const { scale, tx, ty } = view;
    const next = clamp(scale * factor, MIN_SCALE, MAX_SCALE);
    const cadX = (cx - tx) / scale;
    const cadY = (ty - cy) / scale;
    setView({ scale: next, tx: cx - cadX * next, ty: cy + cadY * next });
  };

  let measureLabel = "";
  if (measure && measure.a && measure.b) {
    const d = Math.hypot(measure.b.x - measure.a.x, measure.b.y - measure.a.y);
    measureLabel = `${Math.round(d)} mm`;
  }

  // ---------- hit areas ----------
  const hitAreas = useMemo(() => {
    const out: Array<{ id: string; kind: string; points: Array<[number, number]> }> = [];
    for (const entity of entities) {
      if (entity.kind !== "line" && entity.kind !== "polyline" && entity.kind !== "arc") continue;
      const layer = layerMap.get(entity.layer);
      if (!layer || !layer.visible) continue;
      if (entity.kind === "line") {
        out.push({
          id: entity.id,
          kind: "segment",
          points: [
            [entity.x1, entity.y1],
            [entity.x2, entity.y2],
          ],
        });
      } else if (entity.kind === "polyline") {
        out.push({ id: entity.id, kind: "polyline", points: entity.points });
      } else {
        const rad = (deg: number) => (deg * Math.PI) / 180;
        out.push({
          id: entity.id,
          kind: "segment",
          points: [
            [entity.cx + entity.r * Math.cos(rad(entity.startAngle)), entity.cy + entity.r * Math.sin(rad(entity.startAngle))],
            [entity.cx + entity.r * Math.cos(rad(entity.endAngle)), entity.cy + entity.r * Math.sin(rad(entity.endAngle))],
          ],
        });
      }
    }
    return out;
  }, [entities, layerMap]);

  const cursor =
    tool === "pan" ? (panRef.current ? "grabbing" : "grab") : tool === "measure" ? "crosshair" : "default";

  return (
    <div className="relative flex flex-col">
      {/* toolbar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card p-1 shadow-soft">
          <ToolbarButton
            active={tool === "pan"}
            onClick={() => setTool("pan")}
            icon={Hand}
            label="Kéo để di chuyển"
            title="Di chuyển (P)"
          />
          <ToolbarButton
            active={tool === "select"}
            onClick={() => setTool("select")}
            icon={MousePointer2}
            label="Chọn phần tử"
            title="Chọn (S)"
          />
          <ToolbarButton
            active={tool === "measure"}
            onClick={() => setTool("measure")}
            icon={Ruler}
            label="Đo khoảng cách"
            title="Đo khoảng cách (M)"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card p-1 shadow-soft">
          <ToolbarButton onClick={() => zoomBy(1.3)} icon={ZoomIn} label="Phóng to" title="Phóng to" />
          <ToolbarButton onClick={() => zoomBy(1 / 1.3)} icon={ZoomOut} label="Thu nhỏ" title="Thu nhỏ" />
          <ToolbarButton onClick={fit} icon={Maximize2} label="Vừa khung" title="Vừa khung (F)" />
          <ToolbarButton onClick={() => { setSelectedId(null); setMeasure(null); }} icon={RotateCcw} label="Đặt lại" title="Đặt lại chọn & đo" />
        </div>
        <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
          {Math.round(view.scale * 100) / 100} px/mm
        </span>
      </div>

      {/* drawing area */}
      <div
        ref={wrapperRef}
        className="relative h-[68vh] min-h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift"
        style={{ touchAction: "none", cursor, backgroundImage: GRID_BACKGROUND, backgroundSize: GRID_SIZE }}
      >
        <DrawingSvg scene={scene} layers={layers} selectedId={selectedId} view={view} />

        <Stage
          width={size.w || 1}
          height={size.h || 1}
          className="absolute inset-0"
          onWheel={onWheel}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={onStagePointerUp}
          onPointerCancel={onStagePointerUp}
          onPointerLeave={() => {
            onStagePointerUp();
            setCursorMm(null);
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(null);
          }}
        >
          <Layer>
            {tool === "select"
              ? hitAreas.map((area) => (
                  <Line
                    key={area.id}
                    points={area.points.flatMap(([x, y]) => [px(x), py(y)])}
                    stroke="transparent"
                    strokeWidth={18}
                    hitStrokeWidth={20}
                    onClick={(e) => {
                      e.cancelBubble = true;
                      setSelectedId((id) => (id === area.id ? null : area.id));
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true;
                      setSelectedId((id) => (id === area.id ? null : area.id));
                    }}
                  />
                ))
              : null}

            {/* selection highlight */}
            {selected && (selected.kind === "line" || selected.kind === "polyline" || selected.kind === "arc") ? (
              <SelectionHighlight
                entity={selected}
                px={px}
                py={py}
                layerColor={layerMap.get(selected.layer)?.color ?? "#f6c453"}
              />
            ) : null}

            {/* measure rubber band */}
            {measure && measure.a && measure.b ? (
              <MeasureBand
                a={{ x: px(measure.a.x), y: py(measure.a.y) }}
                b={{ x: px(measure.b.x), y: py(measure.b.y) }}
                label={measureLabel}
              />
            ) : null}
          </Layer>
        </Stage>

        {/* layers panel */}
        <div className="absolute right-3 top-3 z-10 w-56 max-w-[calc(100%-1.5rem)] rounded-xl border border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <button
            type="button"
            onClick={() => setLayersOpen((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-700"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="size-3.5 text-brand-600" />
              Lớp bản vẽ
            </span>
            <span className="text-[9px] text-slate-400">{layers.filter((l) => l.visible).length}/{layers.length}</span>
          </button>
          {layersOpen ? (
            <ul className="max-h-56 overflow-y-auto border-t border-slate-100 p-1.5">
              {layers.map((layer) => (
                <li key={layer.name}>
                  <button
                    type="button"
                    onClick={() =>
                      setLayers((current) =>
                        current.map((item) =>
                          item.name === layer.name ? { ...item, visible: !item.visible } : item,
                        ),
                      )
                    }
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] hover:bg-slate-100",
                      layer.visible ? "text-slate-700" : "text-slate-400",
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-slate-300"
                      style={{ backgroundColor: layer.visible ? layer.color : "transparent" }}
                    />
                    <span className="flex-1 truncate">{layer.label}</span>
                    <span className="text-[10px] tabular-nums text-slate-500">{layer.entityCount}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* status bar */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] text-slate-600 backdrop-blur">
          {cursorMm ? (
            <span className="font-mono tabular-nums">
              X {Math.round(cursorMm.x)} · Y {Math.round(cursorMm.y)} mm
            </span>
          ) : (
            <span className="text-slate-400">Di chuột lên bản vẽ</span>
          )}
          {selected ? (
            <>
              <span className="h-3 w-px bg-slate-300" />
              <span className="inline-flex items-center gap-1 text-amber-700">
                Đã chọn: {selected.kind === "text" || selected.kind === "mtext" ? "chữ" : "phần tử"}{" "}
                <span className="font-mono text-slate-800">{selected.id}</span>
              </span>
              <span className="pointer-events-auto inline-flex">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-300"
                  title="Bỏ chọn"
                >
                  <X className="size-3" />
                </button>
              </span>
            </>
          ) : null}
        </div>

        {/* hint */}
        {tool === "measure" ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-amber-500/50 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-amber-700 backdrop-blur">
            Kéo để đo · bấm vào nền để đặt lại
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SelectionHighlight({
  entity,
  px,
  py,
  layerColor,
}: {
  entity: Extract<SceneEntity, { kind: "line" | "polyline" | "arc" }>;
  px: (x: number) => number;
  py: (y: number) => number;
  layerColor: string;
}) {
  const common = {
    stroke: layerColor,
    strokeWidth: 5,
    lineCap: "round" as const,
    lineJoin: "round" as const,
    opacity: 0.75,
    shadowColor: layerColor,
    shadowBlur: 6,
    shadowOpacity: 0.5,
  };
  if (entity.kind === "line") {
    return (
      <Line
        points={[px(entity.x1), py(entity.y1), px(entity.x2), py(entity.y2)]}
        {...common}
      />
    );
  }
  if (entity.kind === "polyline") {
    return <Line points={entity.points.flatMap(([x, y]) => [px(x), py(y)])} {...common} />;
  }
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const sx = entity.cx + entity.r * Math.cos(rad(entity.startAngle));
  const sy = entity.cy + entity.r * Math.sin(rad(entity.startAngle));
  const ex = entity.cx + entity.r * Math.cos(rad(entity.endAngle));
  const ey = entity.cy + entity.r * Math.sin(rad(entity.endAngle));
  return <Line points={[px(sx), py(sy), px(ex), py(ey)]} {...common} />;
}

function MeasureBand({
  a,
  b,
  label,
}: {
  a: { x: number; y: number };
  b: { x: number; y: number };
  label: string;
}) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  return (
    <Group>
      <Circle x={a.x} y={a.y} radius={4} fill="#b45309" stroke="#ffffff" strokeWidth={1.5} />
      <Circle x={b.x} y={b.y} radius={4} fill="#b45309" stroke="#ffffff" strokeWidth={1.5} />
      <Line
        points={[a.x, a.y, b.x, b.y]}
        stroke="#b45309"
        strokeWidth={2.5}
        dash={[8, 6]}
      />
      <Group x={mx} y={my}>
        <Rect
          x={-34}
          y={-14}
          width={68}
          height={28}
          cornerRadius={7}
          fill="#ffffff"
          stroke="#b45309"
          strokeWidth={1.5}
        />
        <Text
          text={label}
          x={0}
          y={-7}
          fontSize={13}
          fontFamily="JetBrains Mono, monospace"
          fontStyle="bold"
          fill="#b45309"
          align="center"
          width={68}
        />
      </Group>
    </Group>
  );
}

function ToolbarButton({
  active = false,
  onClick,
  icon: Icon,
  label,
  title,
}: {
  active?: boolean;
  onClick: () => void;
  icon: typeof Hand;
  label: string;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors",
        active ? "bg-brand-700 text-white shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
