import Image from "next/image";
import type { PlannerEvent } from "@/lib/planner-events";
import { formatShortEventDate } from "@/lib/planner-events";

export function AttentionEventCell({ event, name }: { event?: PlannerEvent; name: string }) {
  return <div className="flex min-w-0 items-center gap-2.5">
    {event?.image && <Image src={event.image} alt="" width={36} height={36} unoptimized className="size-9 shrink-0 rounded-lg object-cover" />}
    <div className="min-w-0"><p className="line-clamp-2 font-medium leading-5" title={name}>{name}</p>{event?.date && <p className="mt-0.5 text-sm text-text-secondary">{formatShortEventDate(event.date)}</p>}</div>
  </div>;
}

export const attentionTableClass = "w-full min-w-[780px] table-fixed text-left text-sm";
export const attentionCellClass = "px-3 py-2.5 align-middle";
export const attentionHeadClass = "border-y border-border-subtle bg-[#f8faf8] text-xs uppercase tracking-wide text-text-secondary";
