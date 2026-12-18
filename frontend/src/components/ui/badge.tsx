import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-brand-950 text-white",
        secondary: "border-transparent bg-muted text-muted-foreground",
        outline: "border-border bg-transparent text-foreground/80",
        info: "border-brand-100 bg-brand-50 text-brand-700",
        success: "border-emerald-100 bg-emerald-50 text-emerald-700",
        warning: "border-gold-300/60 bg-gold-100 text-gold-700",
        destructive: "border-red-100 bg-red-50 text-red-700",
        gold: "border-gold-400/40 bg-gold-100 text-gold-700",
        muted: "border-transparent bg-muted/70 text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
