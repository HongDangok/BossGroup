import { QuotationListView } from "@/features/quotation/components/quotation-list-view";

export default function QuotationsPage() {
  return (
    <QuotationListView
      basePath="/quotations"
      newTakeoffHref="/takeoff/new"
      eyebrow="Kinh doanh"
      title="Báo giá"
      description="Danh sách báo giá đã phát hành, kèm BOM snapshot tại thời điểm lập."
    />
  );
}
