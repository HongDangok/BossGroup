/**
 * Parses a DWG-family DXF (ENTITIES section) and emits a JSON scene
 * consumed by the technical drawing viewer (frontend/src/features/takeoff-drawing).
 *
 * Usage: node frontend/scripts/convert-dxf-to-scene.mjs <dxf-file> [out-json]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const [, , dxfPath, outPathArg] = process.argv;
if (!dxfPath) {
  console.error("Usage: node convert-dxf-to-scene.mjs <dxf-file> [out-json]");
  process.exit(1);
}
const outPath =
  outPathArg ??
  resolve(import.meta.dirname, "..", "src", "features", "takeoff-drawing", "sample", "drawing.json");

const rawText = readFileSync(resolve(dxfPath), "utf8");
const NL = "\n";
const text = rawText.replace(/\r\n/g, NL).replace(/\r/g, NL);

const entitiesMatch = text.match(/\nSECTION\n\s*2\nENTITIES\n([\s\S]*?)\nENDSEC/);
if (!entitiesMatch) {
  console.error("ENTITIES section not found");
  process.exit(1);
}
const rawLines = entitiesMatch[1].split(/\r?\n/);

const ENTITY_START = new Set([
  "LINE", "LWPOLYLINE", "POLYLINE", "ARC", "CIRCLE", "ELLIPSE", "SPLINE",
  "TEXT", "MTEXT", "DIMENSION", "HATCH", "SOLID", "POINT", "RAY", "XLINE",
  "3DFACE", "REGION", "MLINE", "INSERT", "ATTDEF", "ATTRIB", "VERTEX",
  "LAYER", "INSERT_OR_BLOCK",
]);

const entities = [];
let i = 0;
const n = rawLines.length;
while (i < n) {
  const line = rawLines[i].trim();
  if (line !== "0") { i++; continue; }
  if (i + 1 >= n) break;
  const type = rawLines[i + 1].trim();
  if (!ENTITY_START.has(type)) { i++; continue; }
  const pairs = [];
  let j = i + 2;
  while (j < n) {
    const s = rawLines[j].trim();
    if (s === "0" && j + 1 < n && ENTITY_START.has(rawLines[j + 1].trim())) break;
    if (/^-?\d+$/.test(s) && j + 1 < n) {
      pairs.push([Number(s), rawLines[j + 1].trim()]);
      j += 2;
      continue;
    }
    j++;
  }
  entities.push({ type, pairs });
  i = j;
}

function stripMtext(content) {
  if (!content) return "";
  let s = content.trim();
  if (s.startsWith("{")) {
    const semi = s.indexOf(";");
    if (semi !== -1) s = s.slice(semi + 1);
    if (s.endsWith("}")) s = s.slice(0, -1);
  }
  return s.replace(/\\P/g, NL).replace(/\{[^}]*\}/g, "").trim();
}

const num = (v, d = 0) => {
  const f = Number(v);
  return Number.isFinite(f) ? f : d;
};

const scene = {
  meta: {
    source: resolve(dxfPath).split(/[\\/]/).pop(),
    dxfExtension: ".dxf",
    generatedAt: new Date().toISOString(),
    entityCount: entities.length,
  },
  layers: [],
  entities: [],
};

let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
const grow = (x, y) => {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  minX = Math.min(minX, x); maxX = Math.max(maxX, x);
  minY = Math.min(minY, y); maxY = Math.max(maxY, y);
};

const layerNames = new Map();

for (const ent of entities) {
  const p = Object.fromEntries(ent.pairs.map(([k, v]) => [k, v]));
  const layerName = p[8] ?? "0";
  layerNames.set(layerName, (layerNames.get(layerName) ?? 0) + 1);

  switch (ent.type) {
    case "LINE": {
      const line = {
        id: "l" + scene.entities.length,
        kind: "line",
        layer: layerName,
        x1: num(p[10]), y1: num(p[20]),
        x2: num(p[11]), y2: num(p[21]),
      };
      scene.entities.push(line);
      grow(line.x1, line.y1); grow(line.x2, line.y2);
      break;
    }
    case "LWPOLYLINE": {
      const count = num(p[90]);
      const pts = [];
      for (let k = 0; k < ent.pairs.length - 1; k++) {
        if (ent.pairs[k][0] === 10 && ent.pairs[k + 1][0] === 20) {
          pts.push([num(ent.pairs[k][1]), num(ent.pairs[k + 1][1])]);
          k++;
        }
      }
      if (pts.length === 0) break;
      const poly = {
        id: "p" + scene.entities.length,
        kind: "polyline",
        layer: layerName,
        points: pts.slice(0, count || pts.length),
        closed: (num(p[70]) & 1) === 1,
        width: num(p[43]),
      };
      scene.entities.push(poly);
      for (const [x, y] of poly.points) grow(x, y);
      break;
    }
    case "ARC": {
      const arc = {
        id: "a" + scene.entities.length,
        kind: "arc",
        layer: layerName,
        cx: num(p[10]), cy: num(p[20]),
        r: num(p[40]),
        startAngle: num(p[50]), endAngle: num(p[51]),
      };
      scene.entities.push(arc);
      grow(arc.cx - arc.r, arc.cy - arc.r); grow(arc.cx + arc.r, arc.cy + arc.r);
      break;
    }
    case "TEXT": {
      const content = (p[1] ?? "").trim();
      if (!content) break;
      const textEntity = {
        id: "t" + scene.entities.length,
        kind: "text",
        layer: layerName,
        x: num(p[10]), y: num(p[20]),
        height: num(p[40], 60),
        angle: num(p[50]),
        content,
      };
      scene.entities.push(textEntity);
      grow(textEntity.x, textEntity.y);
      break;
    }
    case "MTEXT": {
      const content = stripMtext(p[1] ?? "");
      if (!content) break;
      const mtext = {
        id: "m" + scene.entities.length,
        kind: "mtext",
        layer: layerName,
        x: num(p[10]), y: num(p[20]),
        height: num(p[40], 55),
        content,
        width: num(p[41]),
        lines: content.split(NL).filter(Boolean),
      };
      scene.entities.push(mtext);
      grow(mtext.x, mtext.y);
      break;
    }
    case "DIMENSION": {
      // DXF DIMENSION points: 13/23 = definition point 3, 14/24 = definition point 4
      // (the two measured points on the extension lines; their distance is the
      // measured value in group 42). 10/20 = definition point 1, a point ON the
      // dimension line — using 10/11 as the measured segment draws only half of
      // the dimension line. Group 11/21 is the dimension-line midpoint.
      // Group 1 = text override, group 3 = dimension style name, group 50 =
      // dimension-line angle (present on vertical/aligned dims in this file).
      const hasMeasured = p[13] !== undefined && p[14] !== undefined;
      const x1 = hasMeasured ? num(p[13]) : num(p[10]);
      const y1 = hasMeasured ? num(p[23]) : num(p[20]);
      const x2 = hasMeasured ? num(p[14]) : num(p[11]);
      const y2 = hasMeasured ? num(p[24]) : num(p[21]);
      const angleDeg = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);
      const absAngle = Math.abs(((angleDeg + 180) % 360) - 180);
      const rotation =
        absAngle < 1 || absAngle > 179 ? "horizontal" : Math.abs(absAngle - 90) < 1 ? "vertical" : "aligned";
      const dim = {
        id: "d" + scene.entities.length,
        kind: "dimension",
        layer: layerName,
        x1,
        y1,
        x2,
        y2,
        lineX: num(p[10], x1),
        lineY: num(p[20], y1),
        value: num(p[42]),
        label: p[1] ?? null,
        style: p[3] ?? null,
        rotation,
      };
      scene.entities.push(dim);
      grow(dim.x1, dim.y1); grow(dim.x2, dim.y2); grow(dim.lineX, dim.lineY);
      break;
    }
    default:
      break;
  }
}

const LAYER_META = [
  { name: "nét nhôm", label: "Nét nhôm", color: "#b45309" },
  { name: "0", label: "Cấu trúc chung", color: "#334155" },
  { name: "02_net thay", label: "Nét thay", color: "#0369a1" },
  { name: "07_Dim", label: "Kích thước", color: "#c2410c" },
  { name: "DIM DETAIL", label: "Chi tiết kích thước", color: "#a16207" },
  { name: "08_Text", label: "Chữ/chú thích", color: "#0f172a" },
  { name: "Tpl_Bound", label: "Khung bao", color: "#64748b" },
];

const layers = LAYER_META.filter((l) => layerNames.has(l.name)).map((l) => ({
  name: l.name,
  label: l.label,
  color: l.color,
  visible: true,
  entityCount: layerNames.get(l.name) ?? 0,
}));

for (const name of layerNames.keys()) {
  if (!layers.some((l) => l.name === name)) {
    layers.push({ name, label: name, color: "#475569", visible: true, entityCount: layerNames.get(name) });
  }
}

const width = maxX - minX;
const height = maxY - minY;
scene.layers = layers;
scene.meta.bbox = { minX, minY, maxX, maxY, width, height };
scene.meta.layerCount = layers.length;
scene.meta.counts = {
  line: scene.entities.filter((e) => e.kind === "line").length,
  polyline: scene.entities.filter((e) => e.kind === "polyline").length,
  arc: scene.entities.filter((e) => e.kind === "arc").length,
  text: scene.entities.filter((e) => e.kind === "text").length,
  mtext: scene.entities.filter((e) => e.kind === "mtext").length,
  dimension: scene.entities.filter((e) => e.kind === "dimension").length,
};

const kindOrder = { line: 1, polyline: 2, arc: 3, dimension: 4, text: 5, mtext: 6 };
scene.entities.sort((a, b) => (kindOrder[a.kind] ?? 9) - (kindOrder[b.kind] ?? 9));

mkdirSync(dirname(resolve(outPath)), { recursive: true });
writeFileSync(resolve(outPath), JSON.stringify(scene, null, 1), "utf8");
console.log("Scene written: " + outPath);
console.log("entities: " + scene.entities.length + " " + JSON.stringify(scene.meta.counts));
console.log("bbox: x[" + minX.toFixed(0) + "," + maxX.toFixed(0) + "] y[" + minY.toFixed(0) + "," + maxY.toFixed(0) + "] " + width.toFixed(0) + "x" + height.toFixed(0) + "mm");
