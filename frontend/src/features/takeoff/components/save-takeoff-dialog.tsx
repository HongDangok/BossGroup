"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ClipboardCheck, Loader2 } from "lucide-react";
import type { TakeoffLineInput } from "@/features/takeoff/types";
import { useCreateTakeoff } from "@/features/takeoff/hooks";
import { ApiError } from "@/lib/api/problem";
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

const schema = z.object({
  title: z.string().trim().min(1, "Nhập tên bản bóc tách").max(250, "Tối đa 250 ký tự"),
  note: z.string().max(1000, "Ghi chú tối đa 1000 ký tự").optional(),
});

type FormValues = z.infer<typeof schema>;

export function SaveTakeoffDialog({
  open,
  onOpenChange,
  lines,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: TakeoffLineInput[];
}) {
  const router = useRouter();
  const mutation = useCreateTakeoff();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", note: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: `Bóc tách ${new Date().toLocaleDateString("vi-VN")}`,
        note: "",
      });
    }
  }, [open, reset]);

  async function onSubmit(values: FormValues) {
    try {
      const created = await mutation.mutateAsync({
        title: values.title.trim(),
        note: values.note?.trim() || undefined,
        lines,
      });
      toast.success(`Đã lưu bản bóc tách ${created.code}`);
      onOpenChange(false);
      router.push(`/takeoffs/${created.id}`);
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Không thể lưu bản bóc tách");
    }
  }

  const pending = isSubmitting || mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="size-5 text-brand-700" />
            Lưu bản bóc tách
          </DialogTitle>
          <DialogDescription>
            {lines.length} dòng sản phẩm sẽ được lưu kèm BOM snapshot để tra cứu và chuyển thành
            báo giá sau.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="takeoff-title">Tên bản bóc tách *</Label>
            <Input
              id="takeoff-title"
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
            />
            {errors.title ? <p className="text-xs text-red-600">{errors.title.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="takeoff-note">Ghi chú</Label>
            <Textarea
              id="takeoff-note"
              rows={3}
              placeholder="Công trình, người phụ trách, yêu cầu kỹ thuật…"
              {...register("note")}
            />
            {errors.note ? <p className="text-xs text-red-600">{errors.note.message}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Huỷ
            </Button>
            <Button type="submit" disabled={pending || lines.length === 0}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ClipboardCheck className="size-4" />}
              {pending ? "Đang lưu…" : "Lưu bóc tách"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
