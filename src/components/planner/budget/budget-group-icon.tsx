import { BedDouble, Building2, Camera, ClipboardList, Folder, Music2, Palette, Printer, ShieldCheck, Shirt, Truck, UtensilsCrossed } from "@/components/ui/icons";

import { cn } from "@/lib/utils/cn";

export function BudgetGroupIcon({ name, className }: { name: string; className?: string }) {
  const lower = name.toLowerCase();
  const Icon = lower.includes("venue") ? Building2 : lower.includes("cater") ? UtensilsCrossed : lower.includes("decor") ? Palette : lower.includes("music") || lower.includes("entertain") ? Music2 : lower.includes("photo") ? Camera : lower.includes("attire") || lower.includes("beauty") ? Shirt : lower.includes("logistics") || lower.includes("transport") ? Truck : lower.includes("stationery") || lower.includes("printing") ? Printer : lower.includes("security") ? ShieldCheck : lower.includes("accommodation") ? BedDouble : lower.includes("planning") ? ClipboardList : Folder;
  return <Icon aria-hidden="true" className={cn("size-4", className)} weight="bold" />;
}

function groupTone(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("cater")) return "bg-[#faecec] text-[#9a6365]";
  if (lower.includes("venue")) return "bg-[#fcf0e5] text-[#9d7047]";
  if (lower.includes("music") || lower.includes("entertain")) return "bg-[#f3eff9] text-[#78608e]";
  if (lower.includes("photo")) return "bg-[#f9edf3] text-[#986b82]";
  return "bg-[#eaf4ef] text-[#517a63]";
}

export function BudgetGroupBadge({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg", groupTone(name), className)}>
    <BudgetGroupIcon name={name} />
  </span>;
}
