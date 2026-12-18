"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { FileText, Loader2, ReceiptText } from "lucide-react";
import type { TakeoffLineInput } from "@/features/takeoff/types";
import { useCreateQuotation } from "@/features/quotation/hooks";
import { ApiError } from "@/lib/api/problem";
import { formatVnd, toDateInput } from "@/lib/format";
import { Alert } from "@/components/shared/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const quotationSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, "Nhập tên khách hàng")
    .max(250, "Tên khách hàng tối đa 250 ký tự"),
  customerPhone: z.string().trim().max(50, "Số điện thoại tối đa 50 ký tự").optional(),
  customerAddress: z.string().trim().max(500, "Địa chỉ tối đa 500 ký tự").optional(),
  discountPercent: z.number().min(0, "Chiết khấu ≥ 0").max(100, "Chiết khấu ≤ 100"),
  vatPercent: z.number().min(0, "VAT ≥ 0").max(20, "VAT ≤ 20"),
  validUntil: z.string().optional(),
  notes: z.string().max(2000, "Ghi chú tối đa 2000 ký tự").optional(),
});

type QuotationValues = z.infer<typeof quotationSchema>;

function defaultValidUntil(): string {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return toDateInput(date);
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-600">{message}</p>;
}

export function QuotationDialog({
  open,
  onOpenChange,
  lines,
  subtotal,
  redirectBase = "/quotations",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: TakeoffLineInput[];
  subtotal: number;
  redirectBase?: string;
}) {
  const router = useRouter();
  const mutation = useCreateQuotation();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<QuotationValues>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerAddress: "",
      discountPercent: 0,
      vatPercent: 8,
      validUntil: defaultValidUntil(),
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        customerName: "",
        customerPhone: "",
        customerAddress: "",
        discountPercent: 0,
        vatPercent: 8,
        validUntil: defaultValidUntil(),
        notes: "",
      });
    }
  }, [open, reset]);

  const discountPercent = watch("discountPercent");
  const vatPercent = watch("vatPercent");
  const safeDiscount = Number.isFinite(discountPercent) ? Math.min(Math.max(discountPercent, 0), 100) : 0;
  const safeVat = Number.isFinite(vatPercent) ? Math.min(Math.max(vatPercent, 0), 20) : 0;
  const discountAmount = (subtotal * safeDiscount) / 100;
  const afterDiscount = subtotal - discountAmount;
  const vatAmount = (afterDiscount * safeVat) / 100;
  const total = Math.round((afterDiscount + vatAmount) / 1000) * 1000;

  async function onSubmit(values: QuotationValues) {
    try {
      const created = await mutation.mutateAsync({
        customerName: values.customerName.trim(),
        customerPhone: values.customerPhone?.trim() || undefined,
        customerAddress: values.customerAddress?.trim() || undefined,
        discountPercent: values.discountPercent,
        vatRate: values.vatPercent / 100,
        validUntil: values.validUntil || undefined,
        notes: values.notes?.trim() || undefined,
        lines,
      });
      toast.success(`Đã tạo báo giá ${created.code}`);
      onOpenChange(false);
      router.push(`${redirectBase}/${created.id}`);
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.fields) {
          for (const [field, message] of Object.entries(caught.fields)) {
            if (field in quotationSchema.shape) {
              setError(field as keyof QuotationValues, { message });
            }
          }
        }
        toast.error(caught.message);
      } else {
        toast.error("Không thể tạo báo giá. Vui lòng thử lại.");
      }
    }
  }

  const pending = isSubmitting || mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="size-5 text-brand-700" />
            Tạo báo giá
          </DialogTitle>
          <DialogDescription>
            {lines.length} dòng sản phẩm · tạm tính {formatVnd(subtotal)}. Báo giá lưu snapshot BOM
            và giá tại thời điểm lập.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="customerName">Tên khách hàng *</Label>
              <Input
                id="customerName"
                placeholder="Công ty / anh chị…"
                aria-invalid={Boolean(errors.customerName)}
                {...register("customerName")}
              />
              <FieldError message={errors.customerName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="customerPhone">Số điện thoại</Label>
              <Input id="customerPhone" placeholder="09xx xxx xxx" {...register("customerPhone")} />
              <FieldError message={errors.customerPhone?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="validUntil">Hiệu lực đến</Label>
              <Input id="validUntil" type="date" {...register("validUntil")} />
              <FieldError message={errors.validUntil?.message} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="customerAddress">Địa chỉ</Label>
              <Input id="customerAddress" placeholder="Địa chỉ công trình / văn phòng" {...register("customerAddress")} />
              <FieldError message={errors.customerAddress?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="discountPercent">Chiết khấu (%)</Label>
              <Input
                id="discountPercent"
                type="number"
                step="0.5"
                min={0}
                max={100}
                {...register("discountPercent", { valueAsNumber: true })}
              />
              <FieldError message={errors.discountPercent?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vatPercent">VAT (%)</Label>
              <Input
                id="vatPercent"
                type="number"
                step="1"
                min={0}
                max={20}
                {...register("vatPercent", { valueAsNumber: true })}
              />
              <FieldError message={errors.vatPercent?.message} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="notes">Ghi chú</Label>
              <Textarea
                id="notes"
                rows={2}
                placeholder="Điều kiện giao hàng, thanh toán, phụ phí…"
                {...register("notes")}
              />
              <FieldError message={errors.notes?.message} />
            </div>
          </div>

          {subtotal === 0 ? (
            <Alert tone="warning" title="Chưa có giá trong bảng giá hiệu lực">
              Báo giá sẽ bằng 0đ. Cần nhập giá profile/kính/phụ kiện vào bảng giá trước khi gửi
              khách.
            </Alert>
          ) : null}

          <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Tạm tính</span>
              <span className="font-medium tabular-nums">{formatVnd(subtotal)}</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">Chiết khấu ({safeDiscount}%)</span>
              <span className="font-medium tabular-nums text-red-600">−{formatVnd(discountAmount)}</span>
            </div>
            <div className="flex justify-between py-0.5">
              <span className="text-muted-foreground">VAT ({safeVat}%)</span>
              <span className="font-medium tabular-nums">{formatVnd(vatAmount)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
              <span className="font-semibold">Tổng cộng</span>
              <span className="text-lg font-semibold tabular-nums text-brand-950">
                {formatVnd(total)}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Huỷ
            </Button>
            <Button type="submit" disabled={pending || lines.length === 0}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
              {pending ? "Đang tạo…" : "Tạo báo giá"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
