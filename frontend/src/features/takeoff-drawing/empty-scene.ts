import type { DrawingScene } from "./types";

/**
 * Scene rống cho trang bản vẽ mặc định: canvas + thanh công cụ vẫn hiển thị
 * nhưng không có phần tử nào. bbox đặt 1000×1000 (khác 0) để hàm fit()
 * không chia cho 0.
 */
export const EMPTY_SCENE: DrawingScene = {
  meta: {
    source: "trống",
    dxfExtension: "",
    generatedAt: new Date(0).toISOString(),
    entityCount: 0,
    layerCount: 0,
    bbox: { minX: 0, minY: 0, maxX: 1000, maxY: 1000, width: 1000, height: 1000 },
    counts: {},
  },
  layers: [],
  entities: [],
};
