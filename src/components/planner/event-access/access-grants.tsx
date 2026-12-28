"use client";

import { useState } from "react";
import { ClipboardList, LockSimple, UsersRound } from "@/components/ui/icons";
import { accessLevelNames, accessValues, eventAreaAvailable, getAreaAccess, guestAreas, planningAreas, type AccessLevel, type AreaAccess, type EventArea } from "@/lib/event-access";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export const accessLevelTones: Record<AccessLevel, string> = {
  none: "bg-[#eef0f2] text-[#59616d]",
  view: "bg-[#e7f0ff] text-[#315f9b]",
  full: "bg-[#e3f4eb] text-[#246446]",
};
const protectedAreas: EventArea[] = ["proposal", "notes"];

export function AccessLevelChip({ value }: { value: AccessLevel }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium", accessLevelTones[value])}>{accessLevelNames[value]}</span>;
}

function AccessChoices({ label, value, onChange, disabled, unavailable }: {
  label: string; value?: AccessLevel; onChange: (level: AccessLevel) => void; disabled?: boolean; unavailable?: (level: AccessLevel) => boolean;
}) {
  return <div role="group" aria-label={label} className="grid w-full grid-cols-3 gap-0.5 rounded-xl border border-border-subtle bg-white p-1 sm:w-[294px]">
    {accessValues.map(level => <button key={level} type="button" aria-pressed={value === level} disabled={disabled || unavailable?.(level)}
      title={unavailable?.(level) ? "You can only share access you have yourself." : undefined}
      className={cn("min-h-11 rounded-lg px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9", value === level ? accessLevelTones[level] : "text-text-secondary enabled:hover:bg-background-subtle")}
      onClick={() => onChange(level)}>{accessLevelNames[level]}</button>)}
  </div>;
}

export function AccessGrants({ event, actor, value, onChange }: {
  event: PlannerEvent; actor: "client" | "planner"; value: AreaAccess; onChange: (value: AreaAccess) => void;
}) {
  const [unlocked, setUnlocked] = useState<EventArea[]>(() => protectedAreas.filter(area => value[area] && value[area] !== "none"));
  const orderedPlanning = [...planningAreas.filter(([area]) => !protectedAreas.includes(area)), ...planningAreas.filter(([area]) => protectedAreas.includes(area)).reverse()];
  const groups = [
    { name: "Guest areas", areas: guestAreas, icon: UsersRound, band: "bg-[#efedfc]", tile: "bg-[#dedaf8] text-[#6255a4]" },
    { name: "Planning areas", areas: orderedPlanning, icon: ClipboardList, band: "bg-[#e8f5ef]", tile: "bg-[#ccebdc] text-[#27734e]" },
  ];
  return <div className="space-y-5">
    {groups.map(group => {
      const areas = group.areas.filter(([area]) => eventAreaAvailable(event, area));
      const bulkAreas = areas.filter(([area]) => !protectedAreas.includes(area));
      const bulkValue = accessValues.find(level => bulkAreas.length > 0 && bulkAreas.every(([area]) => (value[area] ?? "none") === level));
      function setAll(level: AccessLevel) {
        const next = { ...value };
        for (const [area] of bulkAreas) {
          const ceiling = getAreaAccess(event, actor, area);
          next[area] = accessValues[Math.min(accessValues.indexOf(level), accessValues.indexOf(ceiling))];
        }
        onChange(next);
      }
      return <section key={group.name} aria-label={group.name} className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
        <header className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", group.band)}>
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-text-secondary"><span className={cn("grid size-8 place-items-center rounded-lg", group.tile)}><group.icon className="size-5" aria-hidden="true" /></span>{group.name}</h3>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><span className="text-sm font-medium text-text-secondary">Set all</span><AccessChoices label={`Set all ${group.name.toLowerCase()}`} value={bulkValue} onChange={setAll} /></div>
        </header>
        <div className="divide-y divide-border-subtle px-4">
          {areas.map(([area, label]) => {
            const ceiling = getAreaAccess(event, actor, area);
            const locked = protectedAreas.includes(area) && !unlocked.includes(area);
            return <div key={area} className="grid items-center gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_294px]">
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm font-medium">{locked && <LockSimple className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />}{label}</span>
                  {locked && <button type="button" aria-label={`Change ${label} access`} className="min-h-9 shrink-0 rounded-lg px-2 text-sm font-semibold text-brand-primary hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary" onClick={() => setUnlocked(current => [...current, area])}>Change</button>}
                </div>
                {locked && <p className="mt-1 text-sm text-text-tertiary">Private until you choose to share.</p>}
                {!locked && ceiling !== "full" && <p className="mt-1 text-sm text-text-secondary">{ceiling === "none" ? "You don’t have access to share this area." : "You can share view-only access."}</p>}
              </div>
              <AccessChoices label={`${label} access`} value={value[area] ?? "none"} disabled={locked} unavailable={level => accessValues.indexOf(level) > accessValues.indexOf(ceiling)} onChange={level => onChange({ ...value, [area]: level })} />
            </div>;
          })}
        </div>
      </section>;
    })}
    <p className="text-sm leading-5 text-text-secondary">Set all skips Budget & proposals and Notes & Decisions. A concierge with no Guests access sees only people who contact them through their assigned room or travel area.</p>
  </div>;
}
