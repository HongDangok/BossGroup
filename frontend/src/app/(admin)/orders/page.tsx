import { ComingSoon } from "@/components/shared/coming-soon";

export default function OrdersPage() {
  return (
    <ComingSoon
      eyebrow="Kinh doanh"
      title="Đơn hàng"
      description="Chuyển báo giá đã xác nhận thành đơn hàng, theo dõi thanh toán và tiến độ giao lắp."
      phase="R3"
      bullets={[
        "Chuyển báo giá → đơn hàng với snapshot BOM và giá",
        "Theo dõi trạng thái: xác nhận, sản xuất, giao, lắp, quyết toán",
        "Công nợ theo đại lý và khách lẻ",
      ]}
    />
  );
}
