import { BedDouble, Building2, Camera, ClipboardList, Folder, Music2, Palette, Printer, ShieldCheck, Shirt, Truck, UtensilsCrossed } from "@/components/ui/icons";

import { cn } from "@/lib/utils/cn";

export function BudgetGroupIcon({ name, className }: { name: string; className?: string }) {
  const lower = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const Icon = lower.includes("venue") ? Building2 : /cater|food|drink|cake/.test(lower) ? UtensilsCrossed : /decor|floral|light/.test(lower) ? Palette : /music|entertain|\bdjs?\b/.test(lower) ? Music2 : /photo|video/.test(lower) ? Camera : lower.includes("attire") || lower.includes("beauty") ? Shirt : lower.includes("logistics") || lower.includes("transport") ? Truck : lower.includes("stationery") || lower.includes("printing") ? Printer : lower.includes("security") ? ShieldCheck : lower.includes("accommodation") ? BedDouble : lower.includes("planning") ? ClipboardList : Folder;
  return <Icon aria-hidden="true" className={cn("size-4", className)} weight="bold" />;
}

function groupTone(name: string) {
  const lower = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/cater|food|drink|cake/.test(lower)) return "bg-[#faecec] text-[#9a6365]";
  if (lower.includes("venue")) return "bg-[#fcf0e5] text-[#9d7047]";
  if (/music|entertain|\bdjs?\b/.test(lower)) return "bg-[#f3eff9] text-[#78608e]";
  if (/photo|video/.test(lower)) return "bg-[#eaf1fa] text-[#547cb3]";
  if (/decor|floral|light/.test(lower)) return "bg-[#f3edf7] text-[#9b6ba8]";
  return "bg-[#eaf4ef] text-[#517a63]";
}

export function BudgetGroupBadge({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg", groupTone(name), className)}>
    <BudgetGroupIcon name={name} />
  </span>;
}

export function budgetGroupColor(name:string) { const value=name.toLowerCase();return /cater|food|drink|cake/.test(value)?"#b6516c":/photo|video/.test(value)?"#547cb3":/decor|décor|floral|light/.test(value)?"#9b6ba8":/venue|rental/.test(value)?"#b78432":/music|entertain|dj/.test(value)?"#7360b2":/transport|logistic/.test(value)?"#438c96":"#4a8b6b"; }
