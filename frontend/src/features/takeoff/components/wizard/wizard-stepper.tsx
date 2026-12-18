"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const WIZARD_STEPS = [
  { label: "Hệ nhôm", hint: "Thương hiệu & hệ" },
  { label: "Danh mục", hint: "Loại sản phẩm" },
  { label: "Kiểu mở", hint: "Quy tắc BOM" },
  { label: "Kích thước", hint: "Thông số & xem trước" },
  { label: "Xác nhận", hint: "Giỏ bóc tách" },
] as const;

export function WizardStepper({
  current,
  maxReached,
  onSelect,
}: {
  current: number;
  maxReached: number;
  onSelect: (step: number) => void;
}) {
  return (
    <ol className="grid grid-cols-5 gap-2">
      {WIZARD_STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        const reachable = index <= maxReached;
        return (
          <li key={step.label}>
            <button
              type="button"
              disabled={!reachable}
              onClick={() => reachable && onSelect(index)}
              className={cn(
                "group flex w-full flex-col items-start gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors",
                active
                  ? "border-brand-200 bg-brand-50/70"
                  : "border-border/70 bg-card hover:border-brand-200",
                !reachable && "cursor-not-allowed opacity-50",
              )}
            >
              <span className="flex w-full items-center gap-2">
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-[11px] font-semibold",
                    done
                      ? "bg-emerald-500 text-white"
                      : active
                        ? "bg-brand-950 text-white"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : index + 1}
                </span>
                <span
                  className={cn(
                    "truncate text-[12.5px] font-semibold",
                    active ? "text-brand-950" : "text-foreground/80",
                  )}
                >
                  {step.label}
                </span>
              </span>
              <span className="hidden truncate text-[10.5px] text-muted-foreground sm:block">
                {step.hint}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
