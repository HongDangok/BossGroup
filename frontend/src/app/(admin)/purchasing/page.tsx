import { ComingSoon } from "@/components/shared/coming-soon";

export default function PurchasingPage() {
  return (
    <ComingSoon
      eyebrow="Kho"
      title="Mua hàng"
      description="Đề xuất mua, đơn mua và giá nhập theo nhà cung cấp."
      phase="R3"
      bullets={[
        "Đề xuất mua từ cảnh báo tồn kho và nhu cầu đơn hàng",
        "Đơn mua theo nhà cung cấp, giá nhập gần nhất",
        "Theo dõi giao hàng và công nợ nhà cung cấp",
      ]}
    />
  );
}
