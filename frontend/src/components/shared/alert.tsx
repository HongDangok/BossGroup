import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertTone = "info" | "warning" | "danger" | "success";

const TONES: Record<AlertTone, { wrap: string; icon: typeof Info }> = {
  info: { wrap: "border-brand-100 bg-brand-50 text-brand-800", icon: Info },
  warning: { wrap: "border-gold-300/60 bg-gold-100/70 text-gold-700", icon: AlertTriangle },
  danger: { wrap: "border-red-100 bg-red-50 text-red-700", icon: ShieldAlert },
  success: { wrap: "border-emerald-100 bg-emerald-50 text-emerald-700", icon: CheckCircle2 },
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { wrap, icon: Icon } = TONES[tone];
  return (
    <div className={cn("flex gap-2.5 rounded-xl border px-3.5 py-3 text-sm", wrap, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-[13px] leading-relaxed opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}
