"use client";

import { Select } from "@/components/ui/select";

export function AttentionDateFilter({ preset, onPreset }: { preset: string; onPreset: (value: string) => void }) {
  return <div className="w-1/2 min-w-0 max-w-40 shrink-0 sm:w-40"><Select ariaLabel="Filter attention by date" value={preset} onValueChange={onPreset} options={[{ value: "all", label: "All dates" }, { value: "today", label: "Today" }, { value: "week", label: "Next 7 days" }, { value: "month", label: "This month" }, { value: "custom", label: "Custom dates" }]} className="h-10 w-full min-w-0 overflow-hidden text-sm" /></div>;
}
