import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium leading-none transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#f5f5f5] text-[#111111]",
        outline: "border border-[#e5e7eb] bg-[#ffffff] text-[#374151]",
        success: "bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]",
        warning: "bg-[#fffbeb] text-[#92400e] border border-[#fde68a]",
        error: "bg-[#fef2f2] text-[#991b1b] border border-[#fecaca]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
