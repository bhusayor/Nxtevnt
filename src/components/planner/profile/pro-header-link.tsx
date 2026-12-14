"use client";

import Link from "next/link";
import { useBusinessViewer } from "@/lib/planner-business-workspace";
import { usePlannerProExpiry } from "@/lib/planner-credits";
import { GoProLink, ProMark } from "./pro-mark";

export function PlannerProHeaderLink() {
  const expiry = usePlannerProExpiry();
  const owner = useBusinessViewer() === "owner";
  if (expiry) {
    const mark = <ProMark className="min-h-9 px-2.5 text-xs max-[359px]:[&>span]:sr-only sm:min-h-10 sm:px-3" />;
    return owner ? <Link href="/planner/settings?tab=go-pro" aria-label="Pro plan settings" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary">{mark}</Link> : mark;
  }
  return owner ? <GoProLink className="h-9 shrink-0 gap-1 rounded-full px-2.5 sm:h-10 sm:px-3 min-[380px]:gap-1.5"><span className="sr-only min-[380px]:not-sr-only">Go Pro</span></GoProLink> : null;
}
