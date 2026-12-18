import { PageHeader } from "@/components/shared/page-header";
import { SystemsGrid } from "@/features/catalog/components/systems-grid";

export default function DealerCatalogPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Đại lý"
        title="Danh mục sản phẩm"
        description="Hệ nhôm và độ dày kính đang được cung cấp. Chọn hệ để xem kiểu mở và thanh nhôm."
      />
      <SystemsGrid detailBase="/dealer/catalog" />
    </div>
  );
}
