import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-400 via-brand-600 to-brand-950 ring-1 ring-white/20",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 40 40" className="size-[26px]">
        <rect
          x="6.5"
          y="8"
          width="18"
          height="24"
          rx="1.6"
          fill="none"
          stroke="white"
          strokeOpacity="0.85"
          strokeWidth="1.6"
        />
        <path d="M15.5 8v24M6.5 20.5h18" stroke="white" strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="19" y="12" width="14.5" height="20" rx="1.6" fill="#eaa62a" fillOpacity="0.92" />
        <path d="M26 12v20M19 22h14.5" stroke="#0a172e" strokeOpacity="0.5" strokeWidth="1.2" />
      </svg>
    </span>
  );
}
