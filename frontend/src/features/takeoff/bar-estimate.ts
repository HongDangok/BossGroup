/** Cây nhôm 6000mm: thực dụng 5970mm, mỗi lần cắt cộng bù 10mm, đoạn dư > 10mm là tái sử dụng được. */
import { formatNumber } from "@/lib/format";

export const BAR_NOMINAL_MM = 6000;
export const BAR_USABLE_MM = 5970;
/** Bù hao tính cho mỗi đoạn đã cắt (1 thanh = chiều dài + 10mm). */
export const CUT_LOSS_MM = 10;
export const REMNANT_MIN_MM = 10;

/**
 * Ví dụ (BWD-X3202S: 8×1862,5 + 8×972,5): 5 cây → 4 cây
 * 4 cây × (2×1862,5 + 2×972,5 + 4×10mm bù) = 5.710mm ≤ 5.970mm mỗi cây
 * Dư 260mm/cây × 4 = 1.040mm tái sử dụng; tối ưu thật vì 22.920mm ÷ 5.970 = 3,84 ⇒ tối thiểu 4 cây.
 */

/** Kế hoạch cắt một cây: các đoạn cắt theo thứ tự, tổng đã dùng và phần dư cuối cây. */
export type BarCut = {
  pieces: number[];
  used: number;
  remnant: number;
};

export type BarPlan = {
  /** Từng cây sau khi ghép tối ưu (First Fit Decreasing theo từng mã profile). */
  cuts: BarCut[];
  /** Số thanh dài hơn cây 6000 — không cắt được, cần cây dài hơn. */
  oversized: number;
};

/**
 * Ghép các thanh (cùng một mã profile) lên cây 6000mm: sắp giảm dần rồi xếp First Fit,
 * mỗi đoạn đã cắt cộng bù CUT_LOSS_MM; phần dư cuối cây = BAR_USABLE_MM - tổng đã dùng.
 */
export function optimizeBars(items: { lengthMm: number; qty: number }[]): BarPlan {
  const pieces: number[] = [];
  let oversized = 0;
  for (const item of items) {
    if (!item.lengthMm || item.lengthMm <= 0 || item.qty <= 0) continue;
    for (let i = 0; i < item.qty; i++) {
      if (item.lengthMm > BAR_USABLE_MM) {
        oversized += 1;
        continue;
      }
      pieces.push(item.lengthMm);
    }
  }
  pieces.sort((a, b) => b - a);

  const bars: { pieces: number[]; used: number }[] = [];
  for (const piece of pieces) {
    let placed = false;
    for (const bar of bars) {
      if (bar.used + piece + CUT_LOSS_MM <= BAR_USABLE_MM) {
        bar.used += piece + CUT_LOSS_MM;
        bar.pieces.push(piece);
        placed = true;
        break;
      }
    }
    if (!placed) bars.push({ pieces: [piece], used: piece + CUT_LOSS_MM });
  }

  const cuts: BarCut[] = bars.map((bar) => ({
    pieces: bar.pieces,
    used: bar.used,
    remnant: BAR_USABLE_MM - bar.used,
  }));
  return { cuts, oversized };
}

/** Liệt kê từng đoạn theo chiều dài kế hoạch (đã cộng bù hao): "1.872,5 + 1.872,5 + 982,5". */
export function formatPieces(pieces: number[]): string {
  return pieces.map((piece) => formatNumber(piece + CUT_LOSS_MM, 1)).join(" + ");
}
