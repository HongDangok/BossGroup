import drawingScene from "@/features/takeoff-drawing/sample/drawing.json";
import bomSheet from "@/features/takeoff-drawing/sample/bom.json";
import { DrawingTab } from "@/features/takeoff-drawing/components/drawing-tab";
import type { DrawingScene, BomSheet } from "@/features/takeoff-drawing/types";

export const metadata = { title: "Bản vẽ kỹ thuật — BOSSGroup" };

export default function DrawingPage() {
  return (
    <DrawingTab
      scene={drawingScene as unknown as DrawingScene}
      bom={bomSheet as unknown as BomSheet}
    />
  );
}
