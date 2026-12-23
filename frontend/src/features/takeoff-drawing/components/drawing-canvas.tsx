"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Line, Text, Circle, Group, Rect, Ellipse, Image as KonvaImage, Transformer } from "react-konva";
import type Konva from "konva";
import {
  Circle as CircleIcon,
  Eraser,
  Hand,
  ImagePlus,
  Layers,
  Maximize2,
  MousePointer2,
  Pencil,
  RotateCcw,
  Ruler,
  Slash,
  Square,
  Trash2,
  Type as TypeIcon,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { DrawingScene, SceneEntity } from "../types";
import { DrawingSvg } from "./drawing-svg";
import { cn } from "@/lib/utils";

type Tool = "pan" | "select" | "measure" | "pen" | "eraser" | "text" | "line" | "rect" | "ellipse";
type View = { scale: number; tx: number; ty: number };
type Point = { x: number; y: number };
type Stroke = { id: string; pts: Point[] }; // toạ độ CAD (mm) — nét vẽ bám theo bản vẽ khi pan/zoom
// Hình vẽ chèn (chữ / nét / chữ nhật / tròn) — toạ độ CAD mm; w,h > 0 (line cho phép âm = chiều tuỳ ý)
type Shape =
  | { id: string; kind: "line"; x: number; y: number; w: number; h: number }
  | { id: string; kind: "rect"; x: number; y: number; w: number; h: number }
  | { id: string; kind: "ellipse"; x: number; y: number; w: number; h: number }
  | { id: string; kind: "text"; x: number; y: number; w: number; h: number; text: string; size: number };
type CanvasImage = {
  id: string;
  el: HTMLImageElement;
  x: number; // mép trái (CAD, mm)
  y: number; // mép trên (CAD, mm — trục y CAD hướng lên)
  wMm: number;
  hMm: number;
};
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

function distToSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Điểm (CAD mm) có nằm trên hình vẽ không — dùng để xoay vòng chọn khi các hình chồng nhau. */
function shapeContainsPoint(s: Shape, p: Point, scale: number) {
  if (s.kind === "rect") {
    return p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h;
  }
  if (s.kind === "ellipse") {
    const rx = s.w / 2 || 1;
    const ry = s.h / 2 || 1;
    const dx = (p.x - (s.x + s.w / 2)) / rx;
    const dy = (p.y - (s.y + s.h / 2)) / ry;
    return dx * dx + dy * dy <= 1;
  }
  if (s.kind === "line") {
    return distToSegment(p, { x: s.x, y: s.y }, { x: s.x + s.w, y: s.y + s.h }) <= 10 / scale;
  }
  const w = s.text.length * s.size * 0.62;
  return p.x >= s.x && p.x <= s.x + w && p.y >= s.y - s.size * 0.75 && p.y <= s.y + s.size * 0.75;
}

export default function DrawingCanvas({ scene }: { scene: DrawingScene }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ scale: 0.1, tx: 0, ty: 0 });
  const [tool, setTool] = useState<Tool>("pan");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [measure, setMeasure] = useState<{ a: Point; b: Point | null } | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [cursorMm, setCursorMm] = useState<Point | null>(null);
  const [layers, setLayers] = useState(() =>
    scene.layers.map((layer) => ({ ...layer, visible: true })),
  );
  const [layersOpen, setLayersOpen] = useState(true);
  const [images, setImages] = useState<CanvasImage[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const imageNodeRefs = useRef(new Map<string, Konva.Image>());
  const fittedRef = useRef(false);
  const panRef = useRef<{ startX: number; startY: number; tx: number; ty: number } | null>(null);
  const measureRef = useRef(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [pending, setPending] = useState<Stroke | null>(null);
  const pendingRef = useRef<Stroke | null>(null);
  const drawRef = useRef(false);
  const eraseRef = useRef(false);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [draft, setDraft] = useState<Shape | null>(null);
  const draftRef = useRef<Shape | null>(null);
  const shapeNodeRefs = useRef(new Map<string, Konva.Node>());
  // ô nhập chữ đặt ngay trên bản vẽ (prompt bị chặn trong một số môi trường)
  const [textDraft, setTextDraft] = useState<{ sx: number; sy: number; mm: Point; value: string } | null>(null);
  const textDraftRef = useRef<{ sx: number; sy: number; mm: Point; value: string } | null>(null);

  // clear measure when leaving measure mode; clear draft when leaving shape tools
  useEffect(() => {
    if (tool !== "measure") setMeasure(null);
    if (tool !== "line" && tool !== "rect" && tool !== "ellipse") {
      setDraft(null);
      draftRef.current = null;
    }
    if (tool !== "text") {
      textDraftRef.current = null;
      setTextDraft(null);
    }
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

  // observe container size (cho Konva Stage)
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // scene mới -> cho phép fit lại (chỉ fit khi đã đo được khung, không fit lại khi resize)
  useEffect(() => {
    setLayers(scene.layers.map((layer) => ({ ...layer, visible: true })));
    fittedRef.current = false;
  }, [scene]);

  // fit vào khung một lần cho mỗi scene
  useEffect(() => {
    if (fittedRef.current) return;
    const el = wrapperRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (width === 0 || height === 0) return;
    let { width: bw, height: bh, minX, maxY } = scene.meta.bbox;
    if (bw <= 0 || bh <= 0) { bw = 1000; bh = 1000; minX = 0; maxY = 1000; }
    const padding = 24;
    const scale = Math.min((width - padding * 2) / bw, (height - padding * 2) / bh);
    const tx = (width - bw * scale) / 2 - minX * scale;
    const ty = (height - bh * scale) / 2 + maxY * scale;
    setView({ scale, tx, ty });
    fittedRef.current = true;
  }, [scene, size]);

  // selected entity summary
  const selected = useMemo(
    () => entities.find((entity) => entity.id === selectedId) ?? null,
    [entities, selectedId],
  );
  const selectedImage = useMemo(
    () => images.find((img) => img.id === selectedId) ?? null,
    [images, selectedId],
  );
  const selectedShape = useMemo(
    () => shapes.find((s) => s.id === selectedId) ?? null,
    [shapes, selectedId],
  );

  // bỏ chọn khi hình/ảnh đang chọn bị xóa (tẩy / Delete) — id CAD luôn khớp `selected`
  useEffect(() => {
    if (!selectedId) return;
    if (selected || selectedShape || selectedImage) return;
    setSelectedId(null);
  }, [selected, selectedShape, selectedImage, selectedId]);

  // gắn/bỏ Transformer vào ảnh hoặc hình vẽ đang chọn (chỉ ở chế độ chọn)
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    let node: Konva.Node | null = null;
    if (tool === "select") {
      if (selectedImage) node = imageNodeRefs.current.get(selectedImage.id) ?? null;
      else if (selectedShape) node = shapeNodeRefs.current.get(selectedShape.id) ?? null;
    }
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [tool, selectedImage, selectedShape, shapes, view]);

  // ---------- chèn ảnh ----------

  const onPickImages = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    const cw = rect?.width ?? 800;
    const ch = rect?.height ?? 600;
    for (const file of Array.from(files)) {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        // đặt giữa khung nhìn, cạnh dài ~320px
        const fitPx = 320 / Math.max(img.width, img.height);
        const scale = Math.max(view.scale, 1e-6);
        const wMm = (img.width * fitPx) / scale;
        const hMm = (img.height * fitPx) / scale;
        const cx = (cw / 2 - view.tx) / scale;
        const cy = (view.ty - ch / 2) / scale;
        const id = `anh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setImages((cur) => [...cur, { id, el: img, x: cx - wMm / 2, y: cy - hMm / 2, wMm, hMm }]);
        setSelectedId(id);
      };
      img.src = url;
    }
  };

  // xoá ảnh/hình vẽ đang chọn bằng phím Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selectedImage && !selectedShape) return;
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (selectedImage) setImages((cur) => cur.filter((img) => img.id !== selectedImage.id));
      if (selectedShape) setShapes((cur) => cur.filter((s) => s.id !== selectedShape.id));
      setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedImage, selectedShape]);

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
      setMeasuring(true);
      const mm = mmFromPx(x, y);
      setMeasure({ a: mm, b: mm });
      return;
    }
    if (tool === "pen") {
      drawRef.current = true;
      const mm = mmFromPx(x, y);
      const stroke: Stroke = { id: `net-${Date.now()}`, pts: [mm] };
      pendingRef.current = stroke;
      setPending(stroke);
      return;
    }
    if (tool === "eraser") {
      eraseRef.current = true;
      eraseAt(mmFromPx(x, y));
      return;
    }
    if (tool === "text") {
      // ô nhập mở ở pointerup (xem onStagePointerUp) — mở ở pointerdown sẽ bị
      // hành vi mặc định của trình duyệt làm mất focus ngay lập tức
      return;
    }
    if (tool === "line" || tool === "rect" || tool === "ellipse") {
      const mm = mmFromPx(x, y);
      const start: Shape =
        tool === "line"
          ? { id: `net-${Date.now()}`, kind: "line", x: mm.x, y: mm.y, w: 0, h: 0 }
          : { id: `hinh-${Date.now()}`, kind: tool, x: mm.x, y: mm.y, w: 0, h: 0 };
      draftRef.current = start;
      setDraft(start);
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
      return;
    }
    if (tool === "pen" && drawRef.current) {
      const mm = mmFromPx(x, y);
      const current = pendingRef.current;
      if (!current) return;
      // chỉ thêm điểm khi cách điểm trước > 2px màn hình để nét mượt không phình dữ liệu
      const last = current.pts[current.pts.length - 1];
      const sx = (mm.x - last.x) * view.scale;
      const sy = (mm.y - last.y) * view.scale;
      if (Math.hypot(sx, sy) < 2) return;
      const next: Stroke = { ...current, pts: [...current.pts, mm] };
      pendingRef.current = next;
      setPending(next);
      return;
    }
    if (tool === "eraser" && eraseRef.current) {
      eraseAt(mmFromPx(x, y));
      return;
    }
    if ((tool === "line" || tool === "rect" || tool === "ellipse") && draftRef.current) {
      const mm = mmFromPx(x, y);
      const cur = draftRef.current;
      const next: Shape =
        cur.kind === "line"
          ? { ...cur, w: mm.x - cur.x, h: mm.y - cur.y }
          : { ...cur, w: Math.abs(mm.x - cur.x), h: Math.abs(mm.y - cur.y) };
      draftRef.current = next;
      setDraft(next);
    }
  };

  const onStagePointerUp = (e?: StagePointerEvent) => {
    panRef.current = null;
    measureRef.current = false;
    setMeasuring(false);
    drawRef.current = false;
    eraseRef.current = false;
    // đọc nét đang vẽ từ ref (không gọi setState lồng trong updater — StrictMode
    // chạy updater 2 lần sẽ thêm trùng nét)
    const finished = pendingRef.current;
    pendingRef.current = null;
    if (finished && finished.pts.length >= 2) {
      setStrokes((prev) => [...prev, finished]);
    }
    setPending(null);
    // commit hình vừa kéo (bỏ qua hình quá nhỏ — click nhầm)
    const drawn = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (drawn) {
      if (drawn.kind === "line") {
        if (Math.hypot(drawn.w, drawn.h) * view.scale >= 4) {
          setShapes((prev) => [...prev, drawn]);
        }
      } else if (drawn.w * view.scale >= 4 && drawn.h * view.scale >= 4) {
        setShapes((prev) => [...prev, drawn]);
      }
      return;
    }
    // công cụ chữ: mở ô nhập SAU khi click hoàn tất (pointerup) — nếu mở ở
    // pointerdown thì hành vi mặc định của trình duyệt (hủy focus khi mousedown)
    // làm ô nhập tự đóng ngay lập tức
    if (tool === "text" && e) {
      const { x, y } = localPoint(e);
      const draft = { sx: x, sy: y, mm: mmFromPx(x, y), value: "" };
      textDraftRef.current = draft;
      setTextDraft(draft);
    }
  };

  /** Xoá nét vẽ + hình vẽ (chữ/nét/chữ nhật/tròn) đi qua điểm — tẩy: bấm hoặc vuốt qua. */
  const eraseAt = (mm: Point) => {
    const r = Math.max(6 / view.scale, 1.5);
    setStrokes((prev) =>
      prev.filter((stroke) => {
        for (let i = 0; i < stroke.pts.length - 1; i++) {
          if (distToSegment(mm, stroke.pts[i], stroke.pts[i + 1]) <= r) return false;
        }
        return true;
      }),
    );
    setShapes((prev) =>
      prev.filter((s) => {
        if (s.kind === "line") {
          return distToSegment(mm, { x: s.x, y: s.y }, { x: s.x + s.w, y: s.y + s.h }) > r;
        }
        return !shapeContainsPoint(s, mm, view.scale);
      }),
    );
  };

  /**
   * Bấm chọn hình: nếu tại điểm bấm có nhiều hình chồng nhau thì lần bấm sau
   * chuyển chọn xuống hình bên dưới (xoay vòng) — để chọn được hình nhỏ nằm trong hình lớn.
   */
  const handleShapeClick = (
    s: Shape,
    e: { cancelBubble: boolean; evt: MouseEvent | TouchEvent },
  ) => {
    e.cancelBubble = true;
    const rect = wrapperRef.current?.getBoundingClientRect();
    const src = e.evt instanceof MouseEvent ? e.evt : e.evt.changedTouches[0];
    if (!rect || !src) return;
    const mm = mmFromPx(src.clientX - rect.left, src.clientY - rect.top);
    const stack = shapes.filter((o) => shapeContainsPoint(o, mm, view.scale));
    if (selectedId === s.id && stack.length > 1) {
      const idx = stack.findIndex((o) => o.id === s.id);
      setSelectedId(stack[(idx - 1 + stack.length) % stack.length].id);
      return;
    }
    setSelectedId(selectedId === s.id ? null : s.id);
  };

  const commitText = () => {
    const t = textDraftRef.current;
    if (!t) return;
    textDraftRef.current = null;
    setTextDraft(null);
    const content = t.value.trim();
    if (!content) return;
    setShapes((prev) => [
      ...prev,
      { id: `chu-${Date.now()}`, kind: "text", x: t.mm.x, y: t.mm.y, w: 0, h: 0, text: content, size: 60 },
    ]);
  };

  // ---------- hình vẽ: kéo chuyển (drag) & kéo dãn (Transformer) ----------

  const updateShape = (id: string, next: Shape) =>
    setShapes((prev) => prev.map((s) => (s.id === id ? next : s)));

  // sau drag/transform: đọc lại toạ độ mm từ node (px) — đảo ngược px()/py()
  const applyShapeNode = (old: Shape, node: Konva.Node, transformed: boolean) => {
    const { scale, tx, ty } = view;
    const sx = transformed ? node.scaleX() : 1;
    const sy = transformed ? node.scaleY() : 1;
    node.scale({ x: 1, y: 1 });
    if (old.kind === "text") {
      const size = clamp(old.size * Math.max(Math.abs(sx), Math.abs(sy)), 8, 400);
      updateShape(old.id, {
        ...old,
        x: (node.x() - tx) / scale,
        y: (ty - node.y()) / scale,
        size,
      });
      return;
    }
    if (old.kind === "line") {
      // node gốc = điểm đầu; điểm cuối lệch (w*scaleX, -h*scaleY) — cho phép âm
      updateShape(old.id, {
        ...old,
        x: (node.x() - tx) / scale,
        y: (ty - node.y()) / scale,
        w: old.w * sx,
        h: old.h * sy,
      });
      return;
    }
    if (old.kind === "ellipse") {
      const rw = Math.abs((old.w / 2) * sx);
      const rh = Math.abs((old.h / 2) * sy);
      const cx = node.x();
      const cy = node.y();
      updateShape(old.id, {
        ...old,
        x: (cx - tx) / scale - rw,
        y: (ty - cy) / scale - rh,
        w: rw * 2,
        h: rh * 2,
      });
      return;
    }
    // rect: normalize khi kéo anchor qua mặt đối diện (scale âm)
    const leftPx = sx >= 0 ? node.x() : node.x() + old.w * sx;
    const topPx = sy >= 0 ? node.y() : node.y() + old.h * sy;
    const w = Math.abs(old.w * sx);
    const h = Math.abs(old.h * sy);
    updateShape(old.id, {
      ...old,
      x: (leftPx - tx) / scale,
      y: (ty - topPx) / scale - h,
      w,
      h,
    });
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

  let measureValue: number | null = null;
  if (measure && measure.a && measure.b) {
    measureValue = Math.hypot(measure.b.x - measure.a.x, measure.b.y - measure.a.y);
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
    tool === "pan"
      ? panRef.current ? "grabbing" : "grab"
      : tool === "measure" || tool === "pen" || tool === "eraser"
        ? "crosshair"
        : "default";

  const selection = selectedImage
    ? { kind: "ảnh", id: selectedImage.id }
    : selectedShape
      ? { kind: "hình vẽ", id: selectedShape.id }
      : selected
        ? {
            kind: selected.kind === "text" || selected.kind === "mtext" ? "chữ" : "phần tử",
            id: selected.id,
          }
        : null;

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
          <ToolbarButton
            active={tool === "pen"}
            onClick={() => setTool("pen")}
            icon={Pencil}
            label="Bút vẽ"
            title="Bút vẽ — kéo để vẽ chú thích lên bản vẽ"
          />
          <ToolbarButton
            active={tool === "eraser"}
            onClick={() => setTool("eraser")}
            icon={Eraser}
            label="Tẩy"
            title="Tẩy — bấm hoặc vuốt qua nét vẽ để xóa"
          />
          <ToolbarButton
            active={tool === "text"}
            onClick={() => setTool("text")}
            icon={TypeIcon}
            label="Nhập chữ"
            title="Nhập chữ — bấm vào bản vẽ để chèn chữ"
          />
          <ToolbarButton
            active={tool === "line"}
            onClick={() => setTool("line")}
            icon={Slash}
            label="Nét thẳng"
            title="Nét thẳng — kéo để vẽ"
          />
          <ToolbarButton
            active={tool === "rect"}
            onClick={() => setTool("rect")}
            icon={Square}
            label="Chữ nhật"
            title="Chữ nhật / hình vuông — kéo để vẽ"
          />
          <ToolbarButton
            active={tool === "ellipse"}
            onClick={() => setTool("ellipse")}
            icon={CircleIcon}
            label="Hình tròn"
            title="Hình tròn / elip — kéo để vẽ"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card p-1 shadow-soft">
          <ToolbarButton onClick={() => zoomBy(1.3)} icon={ZoomIn} label="Phóng to" title="Phóng to" />
          <ToolbarButton onClick={() => zoomBy(1 / 1.3)} icon={ZoomOut} label="Thu nhỏ" title="Thu nhỏ" />
          <ToolbarButton onClick={fit} icon={Maximize2} label="Vừa khung" title="Vừa khung (F)" />
          <ToolbarButton onClick={() => { setSelectedId(null); setMeasure(null); }} icon={RotateCcw} label="Đặt lại" title="Đặt lại chọn & đo" />
          <ToolbarButton
            onClick={() => setStrokes([])}
            icon={Trash2}
            label="Xóa hết nét vẽ"
            title="Xóa hết nét vẽ"
            disabled={strokes.length === 0}
          />
          <ToolbarButton onClick={() => fileRef.current?.click()} icon={ImagePlus} label="Thêm ảnh" title="Thêm ảnh vào bản vẽ" />
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            onPickImages(e.target.files);
            e.target.value = "";
          }}
        />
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
          onPointerCancel={() => onStagePointerUp()}
          onPointerLeave={() => {
            onStagePointerUp();
            setCursorMm(null);
          }}
          onClick={() => {
            if (tool === "select") setSelectedId(null);
          }}
        >
          <Layer>
            {/* ảnh chèn vào bản vẽ */}
            {images.map((img) => (
              <KonvaImage
                key={img.id}
                image={img.el}
                x={px(img.x)}
                y={py(img.y + img.hMm)}
                width={img.wMm * view.scale}
                height={img.hMm * view.scale}
                draggable={tool === "select"}
                listening={tool === "select"}
                ref={(node) => {
                  if (node) imageNodeRefs.current.set(img.id, node);
                  else imageNodeRefs.current.delete(img.id);
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                  setSelectedId((id) => (id === img.id ? null : img.id));
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  setSelectedId((id) => (id === img.id ? null : img.id));
                }}
                onDragEnd={(e) => {
                  const node = e.target;
                  const nx = (node.x() - view.tx) / view.scale;
                  const nyTop = (view.ty - node.y()) / view.scale - img.hMm;
                  setImages((cur) =>
                    cur.map((it) => (it.id === img.id ? { ...it, x: nx, y: nyTop } : it)),
                  );
                }}
                onTransformEnd={(e) => {
                  const node = e.target;
                  const sx = node.scaleX();
                  const sy = node.scaleY();
                  node.scale({ x: 1, y: 1 });
                  const wMm = img.wMm * sx;
                  const hMm = img.hMm * sy;
                  const nx = (node.x() - view.tx) / view.scale;
                  const nyTop = (view.ty - node.y()) / view.scale - hMm;
                  setImages((cur) =>
                    cur.map((it) => (it.id === img.id ? { ...it, x: nx, y: nyTop, wMm, hMm } : it)),
                  );
                }}
              />
            ))}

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
            {selectedImage ? (
              <Rect
                x={px(selectedImage.x)}
                y={py(selectedImage.y + selectedImage.hMm)}
                width={selectedImage.wMm * view.scale}
                height={selectedImage.hMm * view.scale}
                stroke="#f6c453"
                strokeWidth={2}
                dash={[6, 4]}
                listening={false}
              />
            ) : null}

            {/* hình vẽ chèn: chữ / nét thẳng / chữ nhật / tròn — bấm chọn, kéo dãn ngang dọc */}
            {[...shapes, ...(draft ? [draft] : [])].map((s) => {
              const isDraft = draft?.id === s.id;
              const editable = tool === "select" && !isDraft;
              const sw = Math.min(5, Math.max(1.25, 2.25 / view.scale));
              const common = {
                key: s.id,
                opacity: isDraft ? 0.65 : 0.95,
                draggable: editable,
                // khi đã chọn một hình: chỉ hình đó nhận bấm/kéo — hình khác chồng lên
                // không chặn khung neo và thao tác kéo dãn của hình đang chọn
                listening: editable && (!selectedShape || selectedShape.id === s.id),
                onClick: (e: { cancelBubble: boolean; evt: MouseEvent | TouchEvent }) =>
                  handleShapeClick(s, e),
                onTap: (e: { cancelBubble: boolean; evt: MouseEvent | TouchEvent }) =>
                  handleShapeClick(s, e),
                onDragEnd: (e: { target: Konva.Node }) => applyShapeNode(s, e.target, false),
                onTransformEnd: (e: { target: Konva.Node }) => applyShapeNode(s, e.target, true),
                ref: (node: Konva.Node | null) => {
                  if (node && !isDraft) shapeNodeRefs.current.set(s.id, node);
                  else shapeNodeRefs.current.delete(s.id);
                },
              };
              if (s.kind === "line") {
                return (
                  <Line
                    {...common}
                    x={px(s.x)}
                    y={py(s.y)}
                    points={[0, 0, s.w * view.scale, -s.h * view.scale]}
                    stroke="#000000"
                    strokeWidth={sw}
                    hitStrokeWidth={Math.max(14, sw * 4)}
                    lineCap="round"
                  />
                );
              }
              if (s.kind === "rect") {
                return (
                  <Rect
                    {...common}
                    x={px(s.x)}
                    y={py(s.y + s.h)}
                    width={s.w * view.scale}
                    height={s.h * view.scale}
                    stroke="#000000"
                    strokeWidth={sw}
                    // fill trong suốt để vùng hit phủ cả mặt hình (Konva chỉ hit theo
                    // nét viền khi không có fill)
                    fill="transparent"
                  />
                );
              }
              if (s.kind === "ellipse") {
                return (
                  <Ellipse
                    {...common}
                    x={px(s.x + s.w / 2)}
                    y={py(s.y + s.h / 2)}
                    radiusX={(s.w / 2) * view.scale}
                    radiusY={(s.h / 2) * view.scale}
                    stroke="#000000"
                    strokeWidth={sw}
                    fill="transparent"
                  />
                );
              }
              return (
                <Text
                  {...common}
                  x={px(s.x)}
                  y={py(s.y)}
                  text={s.text}
                  fontSize={clamp(s.size * view.scale, 8, 80)}
                  fill="#000000"
                  fontStyle="bold"
                />
              );
            })}

            {/* khung neo kéo dãn — vẽ trên cùng để không bị hình khác che */}
            <Transformer
              ref={trRef}
              rotateEnabled={false}
              keepRatio={false}
              anchorSize={9}
              anchorCornerRadius={2}
              anchorFill="#ffffff"
              anchorStroke="#b45309"
              anchorStrokeWidth={1.5}
              borderStroke="#b45309"
              borderStrokeWidth={1.25}
              borderDash={[4, 3]}
              listening={tool === "select"}
              boundBoxFunc={(oldBox, newBox) =>
                newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
              }
            />

            {/* nét vẽ tay (bút vẽ) — luôn nằm trên bản vẽ CAD */}
            {[...strokes, ...(pending ? [pending] : [])].map((stroke) => (
              <Line
                key={stroke.id}
                points={stroke.pts.flatMap((p) => [px(p.x), py(p.y)])}
                stroke="#000000"
                strokeWidth={Math.min(5, Math.max(1.25, 2.25 / view.scale))}
                tension={0.45}
                lineCap="round"
                lineJoin="round"
                listening={false}
                opacity={0.9}
              />
            ))}

            {/* measure rubber band — ô thông số chỉ hiện sau khi thả chuột */}
            {measure && measure.a && measure.b ? (
              <MeasureBand
                a={{ x: px(measure.a.x), y: py(measure.a.y) }}
                b={{ x: px(measure.b.x), y: py(measure.b.y) }}
                value={measureValue ?? 0}
                showLabel={!measuring}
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
          {selection ? (
            <>
              <span className="h-3 w-px bg-slate-300" />
              <span className="inline-flex items-center gap-1 text-amber-700">
                Đã chọn: {selection.kind}{" "}
                <span className="font-mono text-slate-800">{selection.id}</span>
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
        {tool === "pen" ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-red-400/50 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-red-700 backdrop-blur">
            Kéo để vẽ chú thích lên bản vẽ
          </div>
        ) : null}
        {tool === "eraser" ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-slate-300 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-slate-600 backdrop-blur">
            Bấm hoặc vuốt qua nét vẽ / hình để xóa
          </div>
        ) : null}
        {tool === "text" ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-red-400/50 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-red-700 backdrop-blur">
            Bấm vào bản vẽ để chèn chữ
          </div>
        ) : null}
        {tool === "line" || tool === "rect" || tool === "ellipse" ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-red-400/50 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-red-700 backdrop-blur">
            Kéo để vẽ · chuyển sang Chọn để kéo dãn ngang dọc
          </div>
        ) : null}

        {textDraft ? (
          <input
            autoFocus
            value={textDraft.value}
            onChange={(e) => {
              const next = { ...textDraft, value: e.target.value };
              textDraftRef.current = next;
              setTextDraft(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitText();
              if (e.key === "Escape") {
                textDraftRef.current = null;
                setTextDraft(null);
              }
            }}
            onBlur={commitText}
            placeholder="Nhập chữ… (Enter để chèn)"
            className="absolute z-20 rounded-lg border border-brand-400 bg-white px-2 py-1 text-[13px] font-medium text-slate-900 shadow-lift outline-none"
            style={{
              left: Math.min(textDraft.sx, Math.max(8, size.w - 235)),
              top: Math.min(textDraft.sy, Math.max(8, size.h - 44)),
              width: 220,
            }}
          />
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
  value,
  showLabel,
}: {
  a: { x: number; y: number };
  b: { x: number; y: number };
  value: number;
  showLabel: boolean;
}) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  // Số đậm + đơn vị "mm" chữ nhỏ; ô tự giãn theo số nên không bao giờ bị xuống dòng
  const num = String(Math.round(value));
  const numW = num.length * 8.4; // bề rộng ký tự mono 13px bold
  const unitW = 15;
  const w = Math.max(52, numW + unitW + 16);
  const h = 26;
  return (
    <Group>
      <Circle x={a.x} y={a.y} radius={4} fill="#b45309" stroke="#ffffff" strokeWidth={1.5} />
      <Circle x={b.x} y={b.y} radius={4} fill="#b45309" stroke="#ffffff" strokeWidth={1.5} />
      <Line
        points={[a.x, a.y, b.x, b.y]}
        stroke="#b45309"
        strokeWidth={1.75}
        dash={[8, 6]}
      />
      {showLabel ? (
        <Group x={mx} y={my}>
          <Rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            cornerRadius={6}
            fill="#ffffff"
            stroke="#b45309"
            strokeWidth={1.25}
          />
          <Text
            text={num}
            x={-w / 2 + 8}
            y={-h / 2 + 5}
            width={numW}
            fontSize={13}
            fontFamily="JetBrains Mono, monospace"
            fontStyle="bold"
            fill="#b45309"
          />
          <Text
            text="mm"
            x={-w / 2 + 8 + numW + 1}
            y={-h / 2 + 9}
            width={unitW}
            fontSize={9}
            fontFamily="JetBrains Mono, monospace"
            fill="#b45309"
          />
        </Group>
      ) : null}
    </Group>
  );
}

function ToolbarButton({
  active = false,
  disabled = false,
  onClick,
  icon: Icon,
  label,
  title,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: typeof Hand;
  label: string;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors",
        active ? "bg-brand-700 text-white shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        disabled && "pointer-events-none opacity-40",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}
