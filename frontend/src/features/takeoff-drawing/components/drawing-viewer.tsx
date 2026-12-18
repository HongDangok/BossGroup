"use client";

import dynamic from "next/dynamic";
import type { DrawingScene } from "../types";

const DrawingCanvas = dynamic(() => import("./drawing-canvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-brand-950/90 text-sm text-slate-400">
      Đang tải bản vẽ…
    </div>
  ),
});

export function DrawingViewer({ scene }: { scene: DrawingScene }) {
  return <DrawingCanvas scene={scene} />;
}
