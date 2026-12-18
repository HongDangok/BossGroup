import { PageHeader } from "@/components/shared/page-header";
import { SystemsGrid } from "@/features/catalog/components/systems-grid";

export default function CatalogSystemsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Danh mục"
        title="Hệ nhôm"
        description="Thương hiệu, hệ nhôm và độ dày kính đang kinh doanh. Chọn một hệ để xem kiểu mở, thanh nhôm và rule BOM."
      />
      <SystemsGrid detailBase="/catalog/systems" />
    </div>
  );
}
