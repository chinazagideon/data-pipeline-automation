import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e5e7eb] bg-[#f8f9fa] px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ffffff] border border-[#e5e7eb] text-[#6b7280]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-4 font-display text-[17px] text-[#111111]">{title}</h3>
      <p className="mt-1.5 max-w-md text-[14px] text-[#6b7280]">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
