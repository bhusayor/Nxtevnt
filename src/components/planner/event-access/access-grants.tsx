"use client";

import { Select } from "@/components/ui/select";
import { accessLevelNames, accessValues, eventAreaAvailable, getAreaAccess, guestAreas, planningAreas, type AreaAccess, type EventArea } from "@/lib/event-access";
import type { PlannerEvent } from "@/lib/planner-events";

export function AccessGrants({ event, actor, value, onChange }: {
  event: PlannerEvent; actor: "client" | "planner"; value: AreaAccess; onChange: (value: AreaAccess) => void;
}) {
  return <div className="space-y-4">
    {[{ name: "Guest areas", areas: guestAreas }, { name: "Planning areas", areas: planningAreas }].map(group => <fieldset key={group.name}>
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-secondary">{group.name}</legend>
      <div className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-white">
        {group.areas.filter(([area]) => eventAreaAvailable(event, area)).map(([area, label]) => {
          const ceiling = getAreaAccess(event, actor, area);
          return <div key={area} className="grid grid-cols-[1fr_minmax(125px,38%)] items-center gap-3 px-3 py-2.5">
            <span className="text-sm font-medium">{label}</span>
            <Select ariaLabel={`${label} access`} value={value[area] ?? "none"} disabled={ceiling === "none"} onValueChange={level => onChange({ ...value, [area]: level })}
              options={accessValues.slice(0, accessValues.indexOf(ceiling) + 1).map(level => ({ value: level, label: accessLevelNames[level] }))} />
          </div>;
        })}
      </div>
    </fieldset>)}
    <p className="text-xs leading-5 text-text-secondary">A concierge with no Guests access sees only the people who contact them through their assigned room or travel area.</p>
  </div>;
}

export function QuickAccessPicks({ event, actor, onPick }: { event: PlannerEvent; actor: "planner" | "client"; onPick: (value: AreaAccess) => void }) {
  const presets: { label: string; areas: EventArea[] }[] = [
    { label: "Accommodation & travel", areas: ["accommodation", "visa-travel"] },
    { label: "Guest management", areas: ["guests"] },
    { label: "Aso ebi", areas: ["aso-ebi"] },
  ];
  return <div className="space-y-2"><p className="text-xs font-medium text-text-secondary">Quick picks</p><div className="flex flex-wrap gap-2">
    {presets.filter(preset => preset.areas.some(area => getAreaAccess(event, actor, area) !== "none")).map(preset => <button type="button" key={preset.label} className="rounded-full border border-[#d9e5db] bg-[#f2f7f3] px-3 py-1.5 text-xs font-semibold text-brand-primary hover:bg-[#e6f0e8]" onClick={() => onPick(Object.fromEntries(preset.areas.map(area => [area, getAreaAccess(event, actor, area)])))}>{preset.label}</button>)}
  </div></div>;
}
