import { QuotationListView } from "@/features/quotation/components/quotation-list-view";

export default function DealerQuotationsPage() {
  return (
    <QuotationListView
      basePath="/dealer/quotations"
      newTakeoffHref="/dealer/takeoff/new"
      eyebrow="Đại lý"
      title="Báo giá của tôi"
      description="Báo giá do đại lý phát hành, kèm BOM snapshot và trạng thái xử lý."
      newLabel="Bóc tách & báo giá"
    />
  );
}
