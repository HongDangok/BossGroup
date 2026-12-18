import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";

export function ComingSoon({
  eyebrow,
  title,
  description,
  phase,
  bullets,
}: {
  eyebrow: string;
  title: string;
  description: string;
  phase: string;
  bullets: string[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <div className="surface relative overflow-hidden p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-gold-100/60 blur-2xl" />
        <div className="relative max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-[11px] font-semibold text-gold-700">
            <Sparkles className="size-3.5" />
            Lộ trình {phase}
          </span>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          <ul className="space-y-2 text-[13px] text-foreground/80">
            {bullets.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-400" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted-foreground">
            Lõi bóc tách, bảng giá và báo giá (R1) đã sẵn sàng — các phân hệ dưới đây sẽ bổ sung khi
            backend mở API tương ứng.
          </p>
        </div>
      </div>
    </div>
  );
}
