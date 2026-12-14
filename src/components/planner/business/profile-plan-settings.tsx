"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ArrowRight, Globe2, MapPin } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { updatePlannerProfile, usePlannerProfile } from "@/lib/planner-business";
import { currencies } from "@/lib/planner-budget";
import { profileCoverage, type ProfileCurrency } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { EventTimeZonePicker } from "../event-date-time-fields";
import { businessPanel } from "./business-ui";

export function PlannerRegionalSettings() {
  const profile = usePlannerProfile();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [currency, setCurrency] = useState<ProfileCurrency>();
  const [timeZone, setTimeZone] = useState<string>();
  const selectedZone = timeZone ?? profile.timeZone ?? "Africa/Lagos";
  const selectedCurrency = currency ?? profile.defaultCurrency ?? "NGN";

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setError("");
    const country = String(new FormData(event.currentTarget).get("country") ?? "").trim();
    if (!country) {
      setError("Enter your country.");
      return;
    }
    try {
      updatePlannerProfile(current => ({ ...current, country, timeZone: selectedZone, defaultCurrency: selectedCurrency }));
      setTimeZone(undefined);
      setCurrency(undefined);
      setStatus("Regional settings saved.");
    } catch {
      setError("Settings couldn’t be saved. Try again.");
    }
  }

  return <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
    <section className={cn(businessPanel, "p-5 sm:p-6")} aria-labelledby="settings-region">
      <Globe2 className="size-6 text-brand-primary" aria-hidden="true" />
      <h2 id="settings-region" className="mt-3 text-lg font-semibold">Regional defaults</h2>
      <p className="mt-1 text-sm leading-6 text-text-secondary">Set your country and the defaults used for new events and invoices.</p>
      <form className="mt-5 space-y-4" onSubmit={save} onChange={() => { setStatus(""); setError(""); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Country" name="country" required maxLength={100} key={profile.country} defaultValue={profile.country ?? "Nigeria"} autoComplete="country-name" />
          <Select label="Default currency" value={selectedCurrency} onValueChange={value => { setCurrency(value as ProfileCurrency); setStatus(""); }} options={currencies.map(entry => ({ label: entry.label, value: entry.code }))} />
          <EventTimeZonePicker id="settings-time-zone" value={selectedZone} onChange={value => { setTimeZone(value); setStatus(""); }} />
        </div>
        <p className="text-xs leading-5 text-text-secondary">Changes apply to new work. Existing events and invoices keep their settings.</p>
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" size="sm">Save settings</Button>{status && <p role="status" className="text-sm text-brand-primary">{status}</p>}</div>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
      </form>
    </section>
    <section className={cn(businessPanel, "min-w-0 p-5 sm:p-6")} aria-labelledby="settings-coverage">
      <MapPin className="size-6 text-brand-primary" aria-hidden="true" />
      <h2 id="settings-coverage" className="mt-3 text-lg font-semibold">Location & availability</h2>
      <dl className="mt-4 space-y-4 text-sm">
        <div><dt className="text-xs text-text-secondary">Primary city</dt><dd className="mt-1 break-words font-semibold">{profile.location || "Add a primary city"}</dd></div>
        <div><dt className="text-xs text-text-secondary">Travel and service areas</dt><dd className="mt-1 break-words">{profileCoverage(profile) || "Add the cities you serve"}</dd></div>
      </dl>
      <div className="mt-5 flex flex-col items-start gap-3 text-sm font-semibold text-brand-primary">
        <Link href="/planner/profile?tab=business-info#profile-location" className="inline-flex items-center gap-2 hover:underline">Edit location & coverage <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
        <Link href="/planner/profile?tab=booking" className={buttonVariants({ variant: "outline", size: "sm" })}>Manage booking availability</Link>
      </div>
    </section>
  </div>;
}
