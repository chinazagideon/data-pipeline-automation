import { Calendar, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/dates";
import { formatSyncTimestamp } from "@/lib/format";

interface ReferenceDateBadgeProps {
  referenceDate: string;
  lastSyncedAt: string | null;
  runStatus: string | null;
}

export function ReferenceDateBadge({
  referenceDate,
  lastSyncedAt,
  runStatus,
}: ReferenceDateBadgeProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6b7280]">
      <Badge variant="outline" className="gap-1.5">
        <Clock className="h-3.5 w-3.5 text-[#6b7280]" />
        <span>
          {lastSyncedAt
            ? `Last synced ${formatSyncTimestamp(lastSyncedAt)}`
            : "Not yet computed"}
        </span>
      </Badge>
      {runStatus === "running" ? (
        <Badge variant="warning">Sync in progress</Badge>
      ) : null}
    </div>
  );
}
