"use client";

import { useState } from "react";
import { Check, ChevronDown } from "@/components/ui/icons";
import { SearchInput } from "@/components/ui/search-input";
import { quoteGroupForService } from "@/lib/quote-budget-item";
import { vendorServiceCatalog } from "@/lib/vendor-services";
import { BudgetGroupIcon } from "./budget-group-icon";

const popular = ["Photography", "Catering", "Venue", "Decor", "Florals", "DJ", "Lighting", "Security"];

export function QuoteServicePicker({ service, onSelect }: { service: string; onSelect: (value: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState("");
  const [all, setAll] = useState(false);
  const query = search.trim().toLowerCase();
  const groups = query || all ? vendorServiceCatalog.map(group => ({
    ...group, services: group.services.filter(option => `${option} ${group.label}`.toLowerCase().includes(query)),
  })).filter(group => group.services.length) : [{ label: "Common services", services: popular }];

  if (service && !editing) return <div className="min-w-0">
    <p className="mb-2 text-sm font-medium">Service</p>
    <button type="button" aria-label={`Change service, currently ${service}`} onClick={() => setEditing(true)} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-border-default bg-white px-3 text-left text-sm hover:border-brand-primary/50 focus-visible:outline-2 focus-visible:outline-brand-primary">
      <BudgetGroupIcon name={quoteGroupForService(service)} className="shrink-0 text-brand-primary" />
      <span className="min-w-0 flex-1 break-words">{service}</span>
      <ChevronDown className="size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
    </button>
  </div>;

  return <fieldset className="min-w-0 space-y-3">
    <legend className="mb-2 text-sm font-medium">Service <span aria-hidden="true" className="text-error">*</span></legend>
    <SearchInput aria-label="Search services" className="h-11 text-base sm:text-sm" placeholder="Search services" value={search}
      onChange={e => setSearch(e.target.value)} onClear={() => setSearch("")} />
    <div className="space-y-3">
      {groups.map(group => <div key={group.label}>
        <p className="mb-1.5 text-xs font-medium text-text-secondary">{group.label}</p>
        <div className="flex flex-wrap gap-1.5">
          {group.services.map(option => <button key={option} type="button" aria-pressed={service === option} onClick={() => {
            onSelect(option);
            setEditing(false);
            setSearch("");
            setAll(false);
          }} className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-lg border border-border-subtle bg-white px-2.5 text-left text-xs font-medium hover:border-brand-primary/50 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-brand-primary aria-pressed:border-brand-primary/40 aria-pressed:bg-[#eaf3ed]">
            <BudgetGroupIcon name={quoteGroupForService(option)} className="size-3.5 shrink-0 text-brand-primary" />
            <span>{option}</span>{option === service && <Check className="size-3.5 shrink-0 text-brand-primary" aria-hidden="true" />}
          </button>)}
        </div>
      </div>)}
      {!groups.length && <p className="text-sm text-text-secondary" role="status">No services match your search.</p>}
    </div>
    {!query && <button type="button" className="text-xs font-semibold text-brand-primary underline-offset-4 hover:underline" onClick={() => setAll(!all)}>{all ? "Show common services" : "Browse all services"}</button>}
  </fieldset>;
}
