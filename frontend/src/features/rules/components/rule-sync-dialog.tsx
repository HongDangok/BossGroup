"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, RefreshCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useSyncRules } from "@/features/rules/hooks";
import type { RuleSyncReport } from "@/features/rules/types";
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
import { ApiError } from "@/lib/api/problem";

export function RuleSyncDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const mutation = useSyncRules();
  const [report, setReport] = useState<RuleSyncReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      startedRef.current = false;
      setReport(null);
      setError(null);
      return;
    }
    if (startedRef.current) return;
    startedRef.current = true;
    void run(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function run(dryRun: boolean) {
    setError(null);
    try {
      const result = await mutation.mutateAsync(dryRun);
      if (dryRun) {
        setReport(result);
      } else {
        toast.success(
          `Đã đồng bộ: ${result.created.length} tạo mới, ${result.updated.length} cập nhật`,
        );
        onOpenChange(false);
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Đồng bộ thất bại. Vui lòng thử lại.");
    }
  }

  const pending = mutation.isPending;
  const totalChanges = report ? report.created.length + report.updated.length : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-brand-700" />
            Đồng bộ rule YAML
          </DialogTitle>
          <DialogDescription>
            Rule YAML là nguồn chuẩn. Đồng bộ sẽ cập nhật danh mục và bảng giá trị BOM; rule không
            đổi hash được giữ nguyên.
          </DialogDescription>
        </DialogHeader>

        {pending && !report ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin text-brand-500" />
            Đang quét rule…
          </div>
        ) : null}

        {error ? <Alert tone="danger" title="Đồng bộ thất bại">{error}</Alert> : null}

        {report ? (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="Rule đã quét" value={report.rulesScanned} />
              <Stat label="Tạo mới" value={report.created.length} tone="text-emerald-600" />
              <Stat label="Cập nhật" value={report.updated.length} tone="text-brand-700" />
            </div>

            <Alert tone="info" title={report.dryRun ? "Mô phỏng — chưa ghi dữ liệu" : "Đã áp dụng"}>
              {totalChanges === 0
                ? "Không có thay đổi nào cần đồng bộ."
                : `${totalChanges} thay đổi sẽ được ghi vào danh mục và rule đã duyệt.`}
            </Alert>

            <div className="grid gap-2 sm:grid-cols-2">
              <ChangeList title="Tạo mới" items={report.created} />
              <ChangeList title="Cập nhật" items={report.updated} />
            </div>
            {report.skipped.length > 0 ? (
              <ChangeList title={`Bỏ qua (${report.skipped.length})`} items={report.skipped} muted />
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Đóng
          </Button>
          <Button
            variant="outline"
            onClick={() => run(true)}
            disabled={pending}
          >
            <RefreshCcw className="size-4" />
            Quét lại
          </Button>
          <Button onClick={() => run(false)} disabled={pending || !report || totalChanges === 0}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
            Áp dụng đồng bộ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-muted/20 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`text-lg font-semibold tabular-nums ${tone ?? "text-brand-950"}`}>{value}</p>
    </div>
  );
}

function ChangeList({
  title,
  items,
  muted = false,
}: {
  title: string;
  items: string[];
  muted?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-card">
      <p className="border-b border-border/70 px-3 py-2 text-[11px] font-semibold text-muted-foreground">
        {title}
      </p>
      <ul className={`max-h-32 space-y-1 overflow-y-auto p-2 font-mono text-[10.5px] scrollbar-thin ${muted ? "text-muted-foreground" : "text-foreground/80"}`}>
        {items.slice(0, 50).map((item) => (
          <li key={item} className="truncate">
            {item}
          </li>
        ))}
        {items.length > 50 ? <li className="text-muted-foreground">… {items.length - 50} mục khác</li> : null}
      </ul>
    </div>
  );
}
