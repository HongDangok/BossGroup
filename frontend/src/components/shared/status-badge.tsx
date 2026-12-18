import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_MAP: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
  DRAFT: { label: "Nháp", variant: "secondary" },
  QUOTED: { label: "Đã báo giá", variant: "info" },
  CONFIRMED: { label: "Đã xác nhận", variant: "success" },
  IN_PRODUCTION: { label: "Đang sản xuất", variant: "warning" },
  READY: { label: "Sẵn sàng giao", variant: "info" },
  DELIVERED: { label: "Đã giao", variant: "info" },
  INSTALLED: { label: "Đã lắp đặt", variant: "success" },
  CLOSED: { label: "Đã quyết toán", variant: "muted" },
  CANCELLED: { label: "Đã huỷ", variant: "destructive" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_MAP[status] ?? { label: status, variant: "outline" as const };
  return (
    <Badge variant={meta.variant} className={cn("font-semibold", className)}>
      {meta.label}
    </Badge>
  );
}

export function ReadyBadge({ ready }: { ready: boolean }) {
  return ready ? (
    <Badge variant="success">Đủ BOM</Badge>
  ) : (
    <Badge variant="warning">Chưa có BOM</Badge>
  );
}

export function PriceBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined || value === 0) {
    return (
      <Badge variant="warning" className="font-medium">
        Chưa có giá
      </Badge>
    );
  }
  return null;
}
