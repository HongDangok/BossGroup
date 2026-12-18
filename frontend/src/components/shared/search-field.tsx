"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function SearchField({
  value,
  onChange,
  placeholder = "Tìm kiếm…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="pl-9"
        aria-label={placeholder}
      />
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalElements,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-border/70 px-5 py-3 text-xs text-muted-foreground sm:flex-row",
        className,
      )}
    >
      <span>
        Trang <strong className="text-foreground">{page + 1}</strong> / {Math.max(totalPages, 1)} ·{" "}
        {totalElements.toLocaleString("vi-VN")} dòng
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(page - 1, 0))}
          disabled={page <= 0}
          className="focus-ring rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
        >
          Trước
        </button>
        <button
          type="button"
          onClick={() => onChange(Math.min(page + 1, Math.max(totalPages - 1, 0)))}
          disabled={page >= totalPages - 1}
          className="focus-ring rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
        >
          Sau
        </button>
      </div>
    </div>
  );
}
