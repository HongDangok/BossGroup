import { DrawingTab } from "@/features/takeoff-drawing/components/drawing-tab";

export const metadata = { title: "Bản vẽ kỹ thuật — BOSSGroup" };

// Mặc định trống — bản vẽ được nạp bằng nút "Nạp bản vẽ" (file .dxf đọc trực tiếp
// trên browser, file .dwg gửi backend chuyển bằng LibreDWG dwg2dxf).
export default function DrawingPage() {
  return <DrawingTab />;
}
