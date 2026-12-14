import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Crown, Gem } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import type { ReactNode } from "react";

export function ProMark({ className }: { className?: string } = {}) {
  return <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border border-[#c8dfd3] bg-[#e8f3ed] px-2 py-0.5 text-[0.6875rem] font-semibold text-[#235042]", className)}><Gem className="size-3" aria-hidden="true" /><span>Pro</span></span>;
}

export function GoProLink({ children = "Go Pro", className }: { children?: ReactNode; className?: string }) {
  return <Link href="/planner/settings?tab=go-pro" className={cn(buttonVariants({ variant: "upgrade", size: "sm" }), "min-h-9 whitespace-nowrap", className)}><Crown className="size-4" aria-hidden="true" />{children}</Link>;
}
