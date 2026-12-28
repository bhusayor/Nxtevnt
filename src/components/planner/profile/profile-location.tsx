"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Globe2, X } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { PlannerProfile } from "@/lib/planner-profile-types";
import { ProfileSection, ProfileTextField, type ProfileUpdate } from "./profile-fields";

type LocationFields = Pick<PlannerProfile, "location" | "travel" | "serviceCities">;

export function ProfileLocation({ profile, update, editing = false, actions }: { profile: PlannerProfile; update: ProfileUpdate; editing?: boolean; actions?: ReactNode }) {
  const [newCity, setNewCity] = useState("");
  const [changes, setChanges] = useState<Partial<LocationFields>>({});
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const current = { ...profile, ...changes };
  const cities = current.serviceCities ?? [];
  const cityName = newCity.trim();
  const alreadyAdded = cities.some(entry => entry.toLowerCase() === cityName.toLowerCase());

  function patch(fields: Partial<LocationFields>) {
    setMessage(undefined);
    if (editing) update(fields);
    else setChanges(previous => ({ ...previous, ...fields }));
  }
  function addCity() {
    if (!cityName || alreadyAdded) return;
    patch({ serviceCities: [...cities, cityName] });
    setNewCity("");
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (editing || !Object.keys(changes).length) return;
    const patchToSave = { ...changes };
    if (patchToSave.location !== undefined) patchToSave.location = patchToSave.location.trim();
    if (update(patchToSave)) { setChanges({}); setMessage({ text: "Location saved." }); }
    else setMessage({ text: "Location couldn’t be saved. Try again.", error: true });
  }

  return <div id="profile-location" className="scroll-mt-5"><ProfileSection title="Location" description={[current.location, current.travel && "Willing to travel"].filter(Boolean).join(" · ") || undefined} icon={Globe2}>
    <form className="space-y-5" onSubmit={save}>
      <ProfileTextField label="Primary city" value={current.location} maxLength={150} placeholder="City, country" onSave={location => patch({ location })} />
      <div className="rounded-xl border border-border-subtle bg-background-subtle p-3"><Switch label="Willing to travel" description="Show clients you work outside your primary city." checked={current.travel ?? false} onCheckedChange={travel => patch({ travel })} /></div>
      <div>
        <p className="mb-2 text-sm font-medium">Additional cities you serve</p>
        {cities.length > 0 && <ul className="mb-3 flex flex-wrap gap-2">{cities.map(name => <li key={name} className="inline-flex items-center gap-1 rounded-full bg-[#eaf2eb] pl-3 text-sm text-brand-primary">{name}<button type="button" aria-label={`Remove ${name}`} onClick={() => patch({ serviceCities: cities.filter(city => city !== name) })} className="rounded-full p-2 hover:bg-brand-primary/10"><X className="size-3" aria-hidden="true" /></button></li>)}</ul>}
        {!current.serviceCities && profile.coverage && <p className="mb-2 text-sm text-text-secondary">Current coverage · {profile.coverage}</p>}
        <div className="flex items-center gap-2"><div className="min-w-0 flex-1"><Input aria-label="Additional city" placeholder="City, country" value={newCity} maxLength={100} onChange={e => setNewCity(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCity(); } }} /></div><Button className="h-10" size="sm" type="button" variant="outline" disabled={!cityName || alreadyAdded} onClick={addCity}>Add</Button></div>
        {alreadyAdded && <p className="mt-1 text-sm text-text-secondary">This city is already on your list.</p>}
      </div>
      <p className="text-sm text-text-secondary">Edit your country, time zone and default currency in <Link href="/planner/settings?tab=location" className="font-semibold text-brand-primary underline">Settings</Link>.</p>
      {actions}
      {!editing && <div className="flex flex-wrap items-center gap-3"><Button type="submit" size="sm" disabled={!Object.keys(changes).length}>Save location</Button>{message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-sm text-error" : "text-sm text-text-secondary"}>{message.text}</p>}</div>}
    </form>
  </ProfileSection></div>;
}
