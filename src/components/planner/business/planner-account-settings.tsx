"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRight, CalendarPlus, Check, Circle, Crown, MapPin, Microphone, ShieldCheck, UserRound, Users, Wallet } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { updatePlannerProfile, usePlannerProfile, usePlannerVerified } from "@/lib/planner-business";
import { creditAmount, useCreditBalance } from "@/lib/planner-credits";
import { setPlannerOwnerName, usePlannerOwnerName } from "@/lib/planner-team";
import { useVerificationCheckpoint, useVerificationProgress } from "@/lib/planner-verification";
import { cn } from "@/lib/utils/cn";
import { BusinessBadge, businessPanel } from "./business-ui";
import type { PlannerProfile } from "@/lib/planner-profile-types";
import { recordingRegions } from "@/lib/planner-preferences";
import { PlannerRegionalSettings } from "./profile-plan-settings";
import { NotificationsCard } from "./nimi-reach-settings";
import { SettingsAutosaveField, SettingsCardHeading, SettingsSaveStatus } from "./settings-autosave-field";

const accountLinks = [
  { Icon: Users, title: "Team & permissions", detail: "Manage staff, roles and access to your workspace.", href: "/planner/team" },
  { Icon: MapPin, title: "Location & availability", detail: "Where you work and when you are free, on your Profile.", href: "/planner/profile?tab=business-info#profile-location" },
];

export function AccountSettings() {
  const profile = usePlannerProfile();
  const ownerName = usePlannerOwnerName();
  const [firstName, ...lastParts] = ownerName.split(/\s+/);
  const lastName = lastParts.join(" ");
  const [regionStatus, setRegionStatus] = useState<{ saved?: boolean; error?: string }>({});
  const saveProfile = (patch: Partial<PlannerProfile>) => updatePlannerProfile(current => ({ ...current, ...patch }));
  const nameError = (value: string) => !value || value.length > 70 ? "Enter a name of up to 70 characters." : undefined;
  return <div className="space-y-5">
    <div><h2 className="text-xl font-semibold">Account</h2><p className="mt-1 text-sm text-text-secondary">Who runs this account and how it works for you.</p></div>
    <section className={cn(businessPanel, "p-5 sm:p-6")} aria-label="Your details">
      <SettingsCardHeading icon={<UserRound className="size-5" aria-hidden="true" />} title="Your details" description="Who runs this account and how we reach you. Changes save as you leave each field." />
      <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
        <SettingsAutosaveField label="First name" value={firstName} autoComplete="given-name" maxLength={70} validate={nameError} onSave={value => setPlannerOwnerName(`${value} ${lastName}`)} />
        <SettingsAutosaveField label="Last name" value={lastName} autoComplete="family-name" maxLength={70} validate={nameError} onSave={value => setPlannerOwnerName(`${firstName} ${value}`)} />
        <SettingsAutosaveField label="Business name" value={profile.brand} autoComplete="organization" maxLength={100} validate={value => !value ? "Enter your business name." : undefined} onSave={brand => saveProfile({ brand })} />
        <SettingsAutosaveField label="Business email" value={profile.email} type="email" autoComplete="email" maxLength={160} validate={value => value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "Enter a valid email address." : undefined} onSave={email => saveProfile({ email })} />
        <div className="sm:col-span-2"><SettingsAutosaveField label="Phone / WhatsApp" value={profile.phone} type="tel" autoComplete="tel" placeholder="e.g. +234 803 123 4567" maxLength={25} validate={value => value && (!/^\+?[\d\s().-]+$/.test(value) || value.replace(/\D/g, "").length < 7 || value.replace(/\D/g, "").length > 15) ? "Enter a phone number with its country code." : undefined} onSave={phone => saveProfile({ phone })} /><p className="mb-5 text-sm text-text-tertiary">Your business name, email and phone are also shown on your Profile.</p></div>
      </div>
      <div id="settings-region" className="scroll-mt-6 border-t border-border-subtle pt-5"><PlannerRegionalSettings embedded /></div>
    </section>
    <section className={cn(businessPanel, "p-5 sm:p-6")} aria-label="Recording & notes">
      <SettingsCardHeading icon={<Microphone className="size-5" aria-hidden="true" />} title="Recording & notes" />
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-lg"><p className="text-sm font-medium">Recording region</p><p className="mt-1 text-sm text-text-secondary">Helps recognise local speech when you dictate a note.</p></div><div className="w-full sm:w-64"><Select ariaLabel="Recording region" value={profile.recordingRegion ?? "Nigeria"} options={recordingRegions.map(entry => ({ value: entry.value, label: entry.value }))} onValueChange={recordingRegion => { try { saveProfile({ recordingRegion }); setRegionStatus({ saved: true }); } catch { setRegionStatus({ error: "Couldn’t save the recording region. Try again." }); } }} /><SettingsSaveStatus {...regionStatus} /></div></div>
      <div className="mt-4 border-t border-border-subtle pt-4"><p className="text-sm font-medium">Notes</p><p className="mt-2 text-sm leading-6 text-text-secondary">Audio is transcribed into text and isn’t kept in NXTEVNT. Notes linked to a lead, event or client stay with it. Keep loose notes for up to 12 months.</p></div>
    </section>
    <NotificationsCard />
    <div className={cn(businessPanel, "divide-y divide-border-subtle overflow-hidden")}>
      {accountLinks.map(({ Icon, title, detail, href }) => <Link key={href} href={href} className="flex min-w-0 items-center gap-3 p-4 hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary sm:p-5"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background-subtle text-brand-primary"><Icon className="size-5" aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-sm text-text-secondary">{detail}</span></span><ArrowRight className="size-4 shrink-0 text-text-secondary" aria-hidden="true" /></Link>)}
    </div>
  </div>;
}

export function PayAsYouPlan() {
  const balance = useCreditBalance();
  return <section className={cn(businessPanel, "overflow-hidden")} aria-labelledby="pay-as-you-plan">
    <div className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,18rem)]">
      <div>
        <BusinessBadge>Pay as you plan</BusinessBadge>
        <h2 id="pay-as-you-plan" className="mt-3 text-2xl font-semibold tracking-tight">One workspace, flexible events</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">Leads are free to add. Use credits when you create an event or convert a prospect, and choose Premium event by event.</p>
        <Link href="/planner/settings?tab=wallet&view=history" className={cn(buttonVariants({ size: "sm" }), "mt-5")}>View credits &amp; usage <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
      <div className="rounded-xl bg-[#eef5ef] p-4 sm:p-5">
        <Wallet className="size-5 text-brand-primary" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-text-secondary">Available in your wallet</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-primary">{creditAmount(balance)}</p>
        <Link href="/planner/settings?tab=wallet&view=buy" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline">Buy credits <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </div>
    <dl className="grid gap-px border-t border-border-subtle bg-border-subtle md:grid-cols-3">
      {[
        { Icon: CalendarPlus, name: "Standard event", detail: "1 credit to create or convert." },
        { Icon: Crown, name: "Premium event", detail: "2 credits to create or convert. Upgrading a Standard event uses 1 more." },
        { Icon: Wallet, name: "Guest messages", detail: "Email is free. WhatsApp and SMS each use 0.01 credit per delivery." },
      ].map(({ Icon, name, detail }) => <div key={name} className="bg-white p-5 sm:px-7">
        <dt className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-brand-primary" aria-hidden="true" />{name}</dt>
        <dd className="mt-1.5 text-sm leading-6 text-text-secondary">{detail}</dd>
      </div>)}
    </dl>
  </section>;
}

export function VerificationSettings() {
  const verified = usePlannerVerified();
  const steps = useVerificationProgress(verified);
  const checkpoint = useVerificationCheckpoint();
  const saved = Boolean(checkpoint.updatedAt);
  return <section className={cn(businessPanel, "p-5 sm:p-7")} aria-labelledby="verification-settings">
    <div className="flex flex-wrap items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-secondary text-brand-primary"><ShieldCheck className="size-6" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <BusinessBadge tone={verified ? "green" : saved ? "gold" : "neutral"}>{verified ? "Verified" : saved ? "In progress" : "Not started"}</BusinessBadge>
        <h2 id="verification-settings" className="mt-2 text-xl font-semibold">Planner verification</h2>
        <p className="mt-1.5 text-sm leading-6 text-text-secondary">{verified ? "Your verification badge can appear on your planner profile." : "Confirm your contact details, identity and business information to apply for verification."}</p>
      </div>
    </div>
    <p className="mt-5 text-sm text-text-secondary">{steps.filter(step => step.done).length} of 4 steps complete</p>
    <ol aria-label="Verification steps" className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{steps.map(step => <li key={step.label} className="flex items-center gap-2 rounded-xl border border-border-subtle bg-[#f7f7f7] p-3 text-sm">{step.done ? <Check aria-hidden="true" className="size-5 shrink-0 rounded-full bg-[#2c9062] p-0.5 text-white" /> : <Circle aria-hidden="true" className="size-5 shrink-0 text-text-tertiary" />}{step.label}<span className="sr-only">{step.done ? "complete" : "incomplete"}</span></li>)}</ol>
    <Link href="/planner/verification?from=settings" className={cn(buttonVariants({ size: "sm" }), "mt-5")}>{verified ? "View verification" : saved ? "Continue verification" : "Start verification"}<ArrowRight className="size-4" aria-hidden="true" /></Link>
  </section>;
}
