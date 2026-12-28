import { Star, UserRound } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";

export function TemplateOriginBadge({ custom = false }: { custom?: boolean }) {
  const Icon = custom ? UserRound : Star;
  return <span className={cn("inline-flex min-h-6 shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold", custom ? "border-[#cce4da] bg-[#edf7f1] text-[#256049]" : "border-[#e0d8ff] bg-[#f3efff] text-[#6e48ad]")}><Icon aria-hidden="true" className="size-3.5" />{custom ? "Your template" : "System"}</span>;
}
