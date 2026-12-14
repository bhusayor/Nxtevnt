"use client";

import { useId, useState } from "react";
import { Check } from "@/components/ui/icons";
import { SearchInput } from "@/components/ui/search-input";
import { formatBudgetMoney, isBooked, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { cn } from "@/lib/utils/cn";
import { BudgetGroupBadge } from "./budget-group-icon";

export function QuoteBudgetItemPicker({ items, groups, value, onSelect }: {
  items: BudgetItem[];
  groups: BudgetGroup[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const id = useId();
  const [search, setSearch] = useState("");
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const names = new Map(groups.map(group => [group.id, group.name]));
  const matches = items.filter(item => {
    const searchable = [item.name, names.get(item.groupId), item.vendor, item.quoteService].join(" ").toLowerCase();
    return item.status !== "cancelled" && words.every(word => searchable.includes(word));
  });
  const sections = [
    { title: "Still to book", items: matches.filter(item => !isBooked(item)) },
    { title: "Booked", items: matches.filter(isBooked) },
  ];
  const selected = items.find(item => item.id === value);

  return <fieldset className="min-w-0 overflow-hidden rounded-xl border border-border-subtle bg-white">
    <legend className="sr-only">Select budget item</legend>
    <div className="border-b border-border-subtle p-2">
      <SearchInput aria-label="Search budget items" aria-controls={id} placeholder="Search budget items or groups" className="h-11 text-base sm:text-sm" value={search} onChange={event => setSearch(event.target.value)} onClear={() => setSearch("")} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />
    </div>
    <div id={id} role="region" aria-label="Budget item results" tabIndex={0} className="max-h-56 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-primary">
      {sections.map(section => {
        const byGroup = new Map<string, BudgetItem[]>();
        for (const item of section.items) {
          const groupItems = byGroup.get(item.groupId) ?? [];
          groupItems.push(item);
          byGroup.set(item.groupId, groupItems);
        }
        if (!byGroup.size) return null;
        return <div key={section.title} className="space-y-2 p-2">
          <p className="px-1 text-xs font-semibold text-text-secondary">{section.title}</p>
          {[...byGroup].map(([groupId, groupItems]) => {
            const name = names.get(groupId) ?? "Other budget items";
            return <div key={groupId} className="rounded-lg border border-border-subtle">
              <h4 className="flex items-center gap-2 rounded-t-lg bg-background-subtle px-2.5 py-2 text-xs font-semibold">
                <BudgetGroupBadge name={name} className="size-6 rounded-md [&>svg]:size-3.5" />{name}
              </h4>
              {groupItems.toSorted((a, b) => a.name.localeCompare(b.name)).map(item => <label key={item.id} className="relative block cursor-pointer">
                <input type="radio" name={id} value={item.id} checked={value === item.id} onChange={() => onSelect(item.id)} className="peer sr-only" />
                <span className={cn("flex min-h-12 items-center gap-2 border-t border-border-subtle px-3 py-2 peer-focus-visible:outline-2 peer-focus-visible:outline-inset peer-focus-visible:outline-brand-primary", value === item.id ? "bg-[#eef5ec]" : "hover:bg-background-subtle")}>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium">{item.name}</span>
                    <span className="mt-0.5 block text-xs text-text-secondary">{item.budgeted > 0 ? `Budget ${formatBudgetMoney(item.budgeted, item.currency)}` : "No budget set"}</span>
                  </span>
                  {value === item.id && <Check className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />}
                </span>
              </label>)}
            </div>;
          })}
        </div>;
      })}
      {!matches.length && <p className="px-3 py-5 text-center text-xs text-text-secondary">No matching budget items.</p>}
    </div>
    {selected && !matches.includes(selected) && <p className="border-t border-border-subtle px-3 py-2 text-xs text-text-secondary">Selected item · {selected.name}</p>}
  </fieldset>;
}
