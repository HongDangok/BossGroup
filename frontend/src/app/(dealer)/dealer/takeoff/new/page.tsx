import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { LoadingPanel } from "@/components/shared/feedback";
import { TakeoffWizard } from "@/features/takeoff/components/takeoff-wizard";

export default function DealerNewTakeoffPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Đại lý"
        title="Bóc tách & báo giá"
        description="Tạo bóc tách nhanh theo hệ nhôm, sau đó xuất báo giá gửi khách hàng."
      />
      <Suspense fallback={<LoadingPanel label="Đang chuẩn bị trình bóc tách…" />}>
        <TakeoffWizard mode="dealer" />
      </Suspense>
    </div>
  );
}
