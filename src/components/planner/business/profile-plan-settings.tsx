"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select";
import { updatePlannerProfile, usePlannerProfile } from "@/lib/planner-business";
import { accountCurrencies, countryOptions } from "@/lib/planner-preferences";
import type { PlannerProfile, ProfileCurrency } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { EventTimeZonePicker } from "../event-date-time-fields";
import { businessPanel } from "./business-ui";
import { SettingsSaveStatus } from "./settings-autosave-field";

type RegionalField = "country" | "timeZone" | "defaultCurrency";
export function PlannerRegionalSettings({ embedded = false }: { embedded?: boolean }) {
  const profile = usePlannerProfile();
  const [statuses, setStatuses] = useState<Partial<Record<RegionalField, { saved?: boolean; error?: string }>>>({});
  function save(field: RegionalField, value: string) {
    try {
      updatePlannerProfile(current => ({ ...current, [field]: value } as PlannerProfile));
      setStatuses(previous => ({ ...previous, [field]: { saved: true } }));
    } catch { setStatuses(previous => ({ ...previous, [field]: { error: "Couldn’t save. Please choose again." } })); }
  }
  return <div className={cn(!embedded && [businessPanel, "p-5 sm:p-6"])}>
    {!embedded && <h2 className="mb-5 text-lg font-semibold">Regional defaults</h2>}
    <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
      <div><Select label="Country" value={profile.country ?? "Nigeria"} options={countryOptions(profile.country)} onValueChange={value => save("country", value)} /><SettingsSaveStatus {...statuses.country} /></div>
      <div><EventTimeZonePicker id="settings-time-zone" triggerClassName="min-h-10" value={profile.timeZone ?? "Africa/Lagos"} onChange={value => save("timeZone", value)} /><SettingsSaveStatus {...statuses.timeZone} /></div>
      <div><Select label="Default currency" value={profile.defaultCurrency ?? "NGN"} options={[...accountCurrencies]} onValueChange={value => save("defaultCurrency", value as ProfileCurrency)} /><SettingsSaveStatus {...statuses.defaultCurrency} /></div>
    </div>
    <p className="text-sm leading-5 text-text-tertiary">Country, time zone and currency are used for new work. Existing events and invoices keep their settings.</p>
  </div>;
}
