import { ComingSoon } from "@/components/shared/coming-soon";

export default function CuttingPage() {
  return (
    <ComingSoon
      eyebrow="Sản xuất"
      title="Tối ưu cắt nhôm"
      description="Từ BOM đã duyệt, tối ưu cắt thanh theo chiều dài cây (5.970 mm) và góc cắt, giảm hao hụt."
      phase="R2"
      bullets={[
        "Gom thanh theo profile và chiều dài, xếp cây tối ưu theo góc cắt",
        "Báo cáo hao hụt trên từng cây và tổng đơn",
        "Xuất phiếu cắt cho xưởng kèm mã cây, mã thanh",
      ]}
    />
  );
}
