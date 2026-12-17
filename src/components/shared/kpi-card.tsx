import { cn } from "@/lib/utils";

export interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "success" | "warning" | "error";
  className?: string;
}

const toneDot: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "",
  success: "bg-[#10b981]",
  warning: "bg-[#f59e0b]",
  error: "bg-[#ef4444]",
};

export function KpiCard({
  label,
  value,
  sublabel,
  tone = "default",
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[#6b7280]">{label}</span>
        {tone !== "default" ? (
          <span
            className={cn("h-2 w-2 shrink-0 rounded-full", toneDot[tone])}
            aria-hidden="true"
          />
        ) : null}
      </div>
      <div className="mt-2.5">
        <p className="font-display tabular-nums text-[26px] leading-tight text-[#111111]">
          {value}
        </p>
        {sublabel ? (
          <p className="mt-1 text-[12px] text-[#898989]">{sublabel}</p>
        ) : null}
      </div>
    </div>
  );
}
