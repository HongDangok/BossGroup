export type SceneLine = {
  id: string;
  kind: "line";
  layer: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

export type ScenePolyline = {
  id: string;
  kind: "polyline";
  layer: string;
  points: [number, number][];
  closed: boolean;
  width: number;
};

export type SceneArc = {
  id: string;
  kind: "arc";
  layer: string;
  cx: number;
  cy: number;
  r: number;
  startAngle: number;
  endAngle: number;
};

export type SceneText = {
  id: string;
  kind: "text";
  layer: string;
  x: number;
  y: number;
  height: number;
  angle: number;
  content: string;
};

export type SceneMtext = {
  id: string;
  kind: "mtext";
  layer: string;
  x: number;
  y: number;
  height: number;
  content: string;
  width: number;
  lines: string[];
};

export type SceneDimension = {
  id: string;
  kind: "dimension";
  layer: string;
  /** Đoạn đo thật: 2 điểm gốc đường gióng (DXF defpoint 3/4 — group 13/14). */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 1 điểm nằm trên đường kích thước (DXF defpoint 1 — group 10/20). */
  lineX: number;
  lineY: number;
  /** Giá trị đo của CAD (group 42) — nguồn sự thật cho nhãn, không suy từ hình học. */
  value: number;
  /** Text ghi đè của CAD (group 1), null khi CAD tự sinh số. */
  label: string | null;
  style: string | null;
  rotation: string;
};

export type SceneEntity =
  | SceneLine
  | ScenePolyline
  | SceneArc
  | SceneText
  | SceneMtext
  | SceneDimension;

export type SceneLayer = {
  name: string;
  label: string;
  color: string;
  visible: boolean;
  entityCount: number;
};

export type SceneMeta = {
  source: string;
  dxfExtension: string;
  generatedAt: string;
  entityCount: number;
  layerCount: number;
  bbox: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
  counts: Record<string, number>;
};

export type DrawingScene = {
  meta: SceneMeta;
  layers: SceneLayer[];
  entities: SceneEntity[];
};

export type BomRow = {
  stt: number | null;
  name: string;
  code: string;
  doorCode: string;
  angle: string;
  length: number | string | null;
  qty: number | null;
  note: string;
};

export type BomSheet = {
  sheet: string;
  source: string;
  rows: BomRow[];
  meta: { sheetCount: number; sheets: string[]; rowCount: number };
};
