import { ComingSoon } from "@/components/shared/coming-soon";

export default function InventoryPage() {
  return (
    <ComingSoon
      eyebrow="Kho"
      title="Tồn kho"
      description="Quản lý tồn nhôm, kính, phụ kiện theo chi nhánh và định mức tối thiểu."
      phase="R3"
      bullets={[
        "Nhập/xuất/chuyển kho theo mã profile, kính, phụ kiện",
        "Định mức tồn tối thiểu và cảnh báo đặt hàng",
        "Đối chiếu tồn cuối kỳ",
      ]}
    />
  );
}
