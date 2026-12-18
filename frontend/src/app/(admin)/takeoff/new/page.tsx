import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { LoadingPanel } from "@/components/shared/feedback";
import { TakeoffWizard } from "@/features/takeoff/components/takeoff-wizard";

export default function NewTakeoffPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bóc tách"
        title="Bóc tách mới"
        description="Chọn hệ nhôm, danh mục và kiểu mở; nhập kích thước để engine sinh BOM và báo giá theo bảng giá hiệu lực."
      />
      <Suspense fallback={<LoadingPanel label="Đang chuẩn bị trình bóc tách…" />}>
        <TakeoffWizard mode="admin" />
      </Suspense>
    </div>
  );
}
