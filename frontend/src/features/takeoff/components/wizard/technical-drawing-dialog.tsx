"use client";

import { DraftingCompass } from "lucide-react";
import type { OpeningType } from "@/features/catalog/types";
import { formatNumber } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ElevationDrawing } from "./elevation-drawing";

export function TechnicalDrawingDialog({
  open,
  onOpenChange,
  opening,
  params,
  width,
  height,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  opening: OpeningType;
  params?: Record<string, number>;
  width: number;
  height: number;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="inline-flex items-center gap-2">
            <DraftingCompass className="size-5 text-brand-700" />
            Bản vẽ kỹ thuật
          </DialogTitle>
          <DialogDescription>
            {opening.name} · {formatNumber(width)} × {formatNumber(height)} mm
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-xl border border-border bg-white p-3">
          <ElevationDrawing
            opening={opening}
            params={params}
            width={width}
            height={height}
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          Mặt đứng minh họa theo thông số đang nhập, đơn vị mm — không thay thế bản vẽ gia công.
        </p>
      </DialogContent>
    </Dialog>
  );
}
