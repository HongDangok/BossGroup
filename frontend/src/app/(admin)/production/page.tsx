import { ComingSoon } from "@/components/shared/coming-soon";

export default function ProductionPage() {
  return (
    <ComingSoon
      eyebrow="Sản xuất"
      title="Kế hoạch sản xuất"
      description="Lệnh sản xuất, tiến độ công đoạn và kiểm tra chất lượng theo đơn hàng."
      phase="R3"
      bullets={[
        "Lệnh sản xuất theo đơn, phân công tổ/nhóm",
        "Theo dõi công đoạn cắt, lắp, kính, đóng gói",
        "Checklist QC và ảnh nghiệm thu",
      ]}
    />
  );
}
