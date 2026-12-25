"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { ArrowRight, Building2, CalendarPlus, Check, Circle, Crown, FolderOpen, ShieldCheck, UserRound, Users, Wallet } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { usePlannerProfile, usePlannerVerified } from "@/lib/planner-business";
import { creditAmount, useCreditBalance } from "@/lib/planner-credits";
import { setPlannerOwnerName, usePlannerOwnerName } from "@/lib/planner-team";
import { useVerificationCheckpoint, useVerificationProgress } from "@/lib/planner-verification";
import { cn } from "@/lib/utils/cn";
import { BusinessBadge, businessPanel } from "./business-ui";

const accountLinks = [
  { Icon: Users, title: "Team & permissions", detail: "Manage staff, roles and access to your workspace.", href: "/planner/team" },
  { Icon: FolderOpen, title: "Reusable templates", detail: "Open your event, budget, questionnaire, milestone, agenda and Control room templates.", href: "/planner/templates" },
];

export function AccountSettings() {
  const profile = usePlannerProfile();
  const ownerName = usePlannerOwnerName();
  const [change, setChange] = useState<{ text: string; error: boolean }>();
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "");
    try {
      setPlannerOwnerName(name);
      setChange({ text: "Display name saved.", error: false });
    } catch (problem) {
      setChange({ text: problem instanceof Error ? problem.message : "Couldn’t save your name. Try again.", error: true });
    }
  }

  return <div className="grid gap-5 md:grid-cols-2">
    <section className={cn(businessPanel, "p-5 sm:p-6")} aria-labelledby="account-details">
      <UserRound className="size-6 text-brand-primary" aria-hidden="true" />
      <h2 id="account-details" className="mt-3 text-lg font-semibold">Your account</h2>
      <p className="mt-1 text-sm leading-6 text-text-secondary">Your team sees this name in the workspace and on task assignments.</p>
      <form key={ownerName} className="mt-5 space-y-3" onSubmit={save}>
        <Input label="Display name" name="name" defaultValue={ownerName} maxLength={80} autoComplete="name" required onChange={() => setChange(undefined)} />
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" size="sm">Save display name</Button><BusinessBadge tone="green">Business owner</BusinessBadge></div>
      </form>
      {change && <p role={change.error ? "alert" : "status"} className={cn("mt-3 text-sm", change.error ? "text-error" : "text-brand-primary")}>{change.text}</p>}
    </section>

    <section className={cn(businessPanel, "min-w-0 p-5 sm:p-6")} aria-labelledby="business-profile-settings">
      <Building2 className="size-6 text-brand-primary" aria-hidden="true" />
      <h2 id="business-profile-settings" className="mt-3 text-lg font-semibold">Business profile</h2>
      <p className="mt-1 text-sm leading-6 text-text-secondary">Edit the business name and contact details clients see.</p>
      <dl className="mt-5 space-y-3 text-sm">
        <div><dt className="text-sm text-text-secondary">Business name</dt><dd className="mt-1 font-semibold">{profile.brand}</dd></div>
        <div><dt className="text-sm text-text-secondary">Business email</dt><dd className="mt-1 break-words">{profile.email || "Add a business email"}</dd></div>
      </dl>
      <Link href="/planner/profile?tab=business-info" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}>Open business info <ArrowRight className="size-4" aria-hidden="true" /></Link>
    </section>

    {accountLinks.map(({ Icon, title, detail, href }) => <Link key={href} href={href} className={cn(businessPanel, "flex min-w-0 items-center gap-3 p-4 hover:border-brand-primary/40 hover:bg-[#f8faf7] focus-visible:outline-2 focus-visible:outline-brand-primary sm:p-5")}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-secondary text-brand-primary"><Icon className="size-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-sm text-text-secondary">{detail}</span></span>
      <ArrowRight className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />
    </Link>)}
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
    <ol aria-label="Verification steps" className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{steps.map(step => <li key={step.label} className="flex items-center gap-2 rounded-xl border border-border-subtle bg-[#f9faf8] p-3 text-sm">{step.done ? <Check aria-hidden="true" className="size-5 shrink-0 rounded-full bg-[#2c9062] p-0.5 text-white" /> : <Circle aria-hidden="true" className="size-5 shrink-0 text-text-tertiary" />}{step.label}<span className="sr-only">{step.done ? "complete" : "incomplete"}</span></li>)}</ol>
    <Link href="/planner/verification?from=settings" className={cn(buttonVariants({ size: "sm" }), "mt-5")}>{verified ? "View verification" : saved ? "Continue verification" : "Start verification"}<ArrowRight className="size-4" aria-hidden="true" /></Link>
  </section>;
}
