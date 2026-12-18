import { ComingSoon } from "@/components/shared/coming-soon";

export default function ReportsPage() {
  return (
    <ComingSoon
      eyebrow="Phân tích"
      title="Báo cáo"
      description="Doanh thu, lợi nhuận theo đơn, hiệu quả đại lý và hao hụt vật tư."
      phase="R4"
      bullets={[
        "Doanh thu và lợi nhuận gộp theo kỳ, hệ nhôm, đại lý",
        "Tỷ lệ báo giá → đơn hàng, giá trị trung bình",
        "Hao hụt nhôm/kính theo xưởng",
      ]}
    />
  );
}
