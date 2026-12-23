/**
 * Ảnh minh họa cho từng kiểu mở cửa (bước "Chọn kiểu mở" trong bóc tách mới).
 * Ảnh nằm trong `frontend/public/openings/`. Kiểu mở nào chưa có ảnh sẽ hiển thị khung trống.
 *
 * Ưu tiên khớp theo `ruleCode` (chính xác từng rule), sau đó theo `categoryCode/code`
 * để rule mới cùng loại mở vẫn dùng được ảnh chung.
 */
const RULE_IMAGES: Record<string, string> = {
  "X55-CD-MQ1": "/openings/mo-quay-1-canh.png",
  "X55-CD-MQ2": "/openings/mo-quay-2-canh.png",
  "X55-CD-MT2": "/openings/mo-truot-2-canh.png",
  "X55-CD-XT": "/openings/xep-truot.png",
  "X55-CS-MQ2": "/openings/cua-so-mo-quay-2-canh.png",
  "X55-CS-MQ2-FIX": "/openings/cua-so-mo-quay-2-canh-co-fix.png",
  "X55-CS-MT2": "/openings/cua-so-mo-truot-2-canh.png",
  "X93-CD-MT2": "/openings/x93-mo-truot-2-canh.png",
};

const CODE_IMAGES: Record<string, string> = {
  "cua-di/mo-quay-1-canh": "/openings/mo-quay-1-canh.png",
  "cua-di/mo-quay-2-canh": "/openings/mo-quay-2-canh.png",
  "cua-di/mo-truot-2-canh": "/openings/mo-truot-2-canh.png",
  "cua-di/xep-truot": "/openings/xep-truot.png",
  "cua-so/mo-quay-2-canh": "/openings/cua-so-mo-quay-2-canh.png",
  "cua-so/mo-quay-2-canh-co-fix": "/openings/cua-so-mo-quay-2-canh-co-fix.png",
  "cua-so/mo-truot-2-canh": "/openings/cua-so-mo-truot-2-canh.png",
};

export function openingImage(opening: {
  categoryCode: string;
  code: string;
  ruleCode?: string | null;
}): string | null {
  if (opening.ruleCode && RULE_IMAGES[opening.ruleCode]) {
    return RULE_IMAGES[opening.ruleCode];
  }
  return CODE_IMAGES[`${opening.categoryCode}/${opening.code}`] ?? null;
}
