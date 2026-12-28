"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check, Crown, Globe2, HeartHandshake, LayoutDashboard, MessageCircleReply, Star, Wallet } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { updatePlannerProfile, usePlannerProfile } from "@/lib/planner-business";
import { completeDemoPlannerProPurchase, creditAmount, singleCreditPack, tenCreditPack, plannerProOffer, useCreditBalance, usePlannerProExpiry } from "@/lib/planner-credits";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { ProMark } from "../profile/pro-mark";
import { businessPanel } from "./business-ui";

const money = (amount: number) => formatBudgetMoney(amount, plannerProOffer.currency);
const creditCount = creditAmount(plannerProOffer.count);
const creditsOnlyCost = Math.floor(plannerProOffer.count / tenCreditPack.count) * tenCreditPack.price
  + (plannerProOffer.count % tenCreditPack.count) * singleCreditPack.price;
const expiryDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

const benefits = [
  { Icon: Wallet, title: `${plannerProOffer.count} NXTEVNT credits`, detail: "Use them on events, Premium upgrades, Nimi and guest messages." },
  { Icon: Star, title: "More visibility in the directory", detail: "Boosted placement when clients browse planners, with a Pro badge on your profile." },
  { Icon: LayoutDashboard, title: "Pro profile designs", detail: "Choose Scroll or Tabbed, add a cover video and share up to 15 portfolio photos." },
  { Icon: HeartHandshake, title: "Concierge onboarding", detail: "We build your templates from your past files, with you." },
  { Icon: MessageCircleReply, title: "Priority support", detail: "Get help on a dedicated WhatsApp line." },
  { Icon: Globe2, title: "Your annual planner spotlight", detail: "A spotlight on NXTEVNT’s page once a year." },
] as const;

export function PlannerProSettings() {
  const expiry = usePlannerProExpiry();
  const balance = useCreditBalance();
  const profile = usePlannerProfile();
  const [dialog, setDialog] = useState<"checkout" | "waitlist" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function openDialog(kind: NonNullable<typeof dialog>) {
    setError("");
    setDialog(kind);
  }

  async function activate() {
    setBusy(true);
    setError("");
    try {
      const purchase = await completeDemoPlannerProPurchase();
      setNotice(`Pro is active. ${creditAmount(purchase.count)} added to your wallet.`);
      setDialog(null);
    } catch {
      setError("Pro couldn’t be activated. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function joinWaitlist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) return;
    setError("");
    try {
      updatePlannerProfile(current => ({ ...current, brandingWaitlist: current.brandingWaitlist ?? { email, joinedAt: new Date().toISOString() } }));
      setDialog(null);
      setNotice("Your interest in branded client pages is recorded in this prototype.");
    } catch {
      setError("Your interest couldn’t be saved. Try again.");
    }
  }

  return <section className="space-y-5" aria-labelledby="planner-pro-title">
    <header className="flex flex-wrap items-end justify-between gap-4 py-2">
      <div>
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary"><Crown className="size-4" aria-hidden="true" /> A year for your business</p>
        <h2 id="planner-pro-title" className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">Go Pro. Plan all year.</h2>
        <p className="mt-2 text-sm text-text-secondary">One payment includes {creditCount} and more ways to show your work.</p>
      </div>
      {expiry && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#ebdfb8] bg-[#faf5e5] px-3 py-2 text-sm text-[#69501e]"><ProMark /> Active until <time dateTime={expiry} className="font-semibold">{expiryDate.format(new Date(expiry))}</time></div>}
    </header>

    <div className={cn(businessPanel, "grid overflow-hidden lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2.2fr)]")}>
      <div className="flex flex-col gap-5 bg-linear-to-br from-[#3c6b59] to-[#173e33] p-5 text-white sm:p-6 lg:p-8">
        <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-lg font-semibold"><Crown className="size-5 text-[#f5d780]" aria-hidden="true" /> Pro</span><span className="rounded-full bg-white/10 px-2.5 py-1 text-sm font-medium text-white/90">Annual pack</span></div>
        <div><p className="text-3xl font-semibold tracking-tight text-[#f9df91] sm:text-4xl">{expiry ? "Your year of Pro" : money(plannerProOffer.price)}</p><p className="mt-1 text-sm text-white/80">{expiry ? `Active until ${expiryDate.format(new Date(expiry))}` : "For one year · Paid once"}</p></div>
        <div className="flex items-center gap-3 border-y border-white/20 py-4"><Wallet className="size-5 shrink-0 text-[#f5d780]" aria-hidden="true" /><div><p className="text-lg font-semibold">{expiry ? creditAmount(balance) : creditCount}</p><p className="text-sm text-white/80">{expiry ? "Left in your wallet" : "Added to your wallet on activation"}</p></div></div>
        <div className="mt-auto space-y-3">
          {expiry ? <Button type="button" variant="upgrade" className="w-full disabled:opacity-90" disabled leadingIcon={<Check className="size-4" aria-hidden="true" />}>Pro is active</Button> : <Button type="button" variant="upgrade" className="w-full" onClick={() => openDialog("checkout")} leadingIcon={<Crown className="size-4" aria-hidden="true" />} trailingIcon={<ArrowRight className="size-4" aria-hidden="true" />}>Go Pro</Button>}
          <p className="text-sm leading-5 text-white/85">One payment for the year. No auto-renewal, no subscription.</p>
        </div>
      </div>
      <div className="min-w-0 p-5 sm:p-6 lg:p-8">
        <h3 className="text-lg font-semibold tracking-tight">What’s included</h3>
        <ul className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {benefits.map(({ Icon, title, detail }) => <li key={title} className="flex min-w-0 items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#e9f3ed] text-brand-primary"><Icon className="size-5" aria-hidden="true" /></span>
            <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-sm leading-5 text-text-secondary">{detail}</p></div>
          </li>)}
        </ul>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle pt-4 text-sm font-semibold text-brand-primary">
          <Link href="/directory?type=planners" className="inline-flex items-center gap-1.5 hover:underline">View planner directory <ArrowRight className="size-4" aria-hidden="true" /></Link>
          {expiry && <Link href="/planner/profile?tab=page-design" className="inline-flex items-center gap-1.5 hover:underline">Set up your Pro profile <ArrowRight className="size-4" aria-hidden="true" /></Link>}
        </div>
      </div>
    </div>

    <section className="rounded-2xl border border-border-subtle bg-white px-5 py-4 sm:px-6" aria-labelledby="pro-credit-options">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="pro-credit-options" className="text-base font-semibold">Pay as you go</h3><Link href="/planner/settings?tab=wallet" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-brand-primary">View wallet <ArrowRight className="size-4" /></Link></div>
      <dl className="mt-2 grid gap-3 sm:grid-cols-3">{[
        { name:"Single credit", price:singleCreditPack.price, detail:"1 credit" },
        { name:"Ten-pack", price:tenCreditPack.price, detail:`10 credits · ${money(tenCreditPack.price/tenCreditPack.count)} each` },
        { name:"Pro annual pack", price:plannerProOffer.price, detail:`${creditCount} + Pro benefits` },
      ].map(({name,price,detail},index)=><div key={name} className={cn("rounded-xl px-4 py-3",index===2?"bg-[#f9f1da]":"bg-[#f7f8f5]")}><dt className="text-sm text-text-secondary">{name}</dt><dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{money(price)}</dd><dd className="mt-1 text-sm text-text-secondary">{detail}</dd></div>)}</dl>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-text-secondary"><span>{creditCount} alone: <strong className="font-semibold text-text-primary">{money(creditsOnlyCost)}</strong></span><span>Pro is for you. Premium is per event.</span></div>
    </section>

    <section className={cn(businessPanel,"grid overflow-hidden lg:grid-cols-[1.05fr_1fr]")} aria-labelledby="pro-brand-waitlist">
      <div className="flex flex-col items-start justify-center p-6 sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e8d9aa] bg-[#fcf6e7] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#806023]"><span className="size-1.5 rounded-full bg-[#b38a36]" />Coming soon</span>
        <h3 id="pro-brand-waitlist" className="mt-5 max-w-sm font-serif text-3xl leading-tight tracking-tight sm:text-4xl">Your brand.<br />Their first impression.</h3>
        <p className="mt-4 max-w-sm text-base leading-7 text-text-secondary">A client space with your logo, your colours and your own link.</p>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-brand-primary"><span className="inline-flex items-center gap-2"><Globe2 className="size-4" />Your branded link</span><span className="inline-flex items-center gap-2"><HeartHandshake className="size-4" />One home for your clients</span></div>
        <div className="mt-7">{profile.brandingWaitlist ? <span className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary"><Check className="size-4" />Joined waitlist</span> : <Button onClick={()=>openDialog("waitlist")} trailingIcon={<ArrowRight className="size-4" />}>Join the waitlist</Button>}</div>
      </div>
      <div className="flex items-center justify-center border-t border-border-subtle bg-[#edf3ef] p-5 sm:p-8 lg:border-l lg:border-t-0">
        <div aria-label="Sample branded client page" className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#d8e2db] bg-white shadow-[0_12px_32px_-18px_rgba(23,62,51,.35)]">
          <div className="flex min-h-10 items-center justify-between gap-2 border-b border-border-subtle px-4 text-xs text-text-secondary"><span className="flex items-center gap-2"><Globe2 className="size-3.5" />Your branded link</span><span>Preview</span></div>
          <div className="relative h-36 overflow-hidden bg-[#244e3e]"><Image src={profile.banner || "/images/design-system/event-garden-reception.png"} alt="" fill loading="eager" unoptimized sizes="400px" className="object-cover" /><div className="absolute inset-0 bg-linear-to-t from-black/50 to-transparent" /><p className="absolute bottom-4 left-5 right-5 text-base font-semibold text-white">{profile.brand}</p></div>
          <div className="p-5 text-center"><span className="mx-auto -mt-10 relative mb-3 grid size-12 place-items-center overflow-hidden rounded-xl border-4 border-white bg-[#244e3e] text-lg font-semibold text-[#f5df9c]">{profile.logo ? <Image src={profile.logo} alt="" width={48} height={48} unoptimized className="size-full object-contain" /> : profile.brand.slice(0,1)}</span><h4 className="font-serif text-2xl tracking-tight">Welcome to your event</h4><p className="mt-2 text-sm text-text-secondary">Every detail. All in one place.</p><div className="mt-5 rounded-lg border border-border-subtle bg-[#f7f8f5] p-3 text-left text-sm text-text-tertiary" aria-hidden="true">Your email address</div><div className="mt-2 rounded-lg bg-[#244e3e] px-4 py-3 text-sm font-semibold text-white" aria-hidden="true">Enter your client space</div><p className="mt-4 text-xs text-text-tertiary">Sample client experience · Coming soon</p></div>
        </div>
      </div>
    </section>
    <p className="sr-only" role="status">{notice}</p>

    {dialog === "checkout" && <ServiceDialog title="Go Pro for one year" description="Test checkout for the annual plan. No money is charged." onClose={() => { if (!busy) setDialog(null); }} footer={<div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>Cancel</Button><Button variant="upgrade" disabled={busy} onClick={activate}>{busy ? "Activating Pro…" : "Complete test payment"}</Button></div>}>
      <dl className="space-y-3 rounded-xl bg-background-subtle p-4 text-sm"><div className="flex justify-between gap-3"><dt>Annual payment</dt><dd className="font-semibold">{money(plannerProOffer.price)}</dd></div><div className="flex justify-between gap-3"><dt>Included credits</dt><dd className="font-semibold">{creditCount}</dd></div></dl>
      <p className="mt-3 text-sm text-text-secondary">One payment for the year. No auto-renewal, no subscription.</p>
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
    </ServiceDialog>}
    {dialog === "waitlist" && <ServiceDialog title="Join the branded pages waitlist" description="Preview joining the waitlist. Your interest is recorded in this prototype; no notification is sent." onClose={() => setDialog(null)} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" form="planner-pro-waitlist">Join the waitlist</Button></div>}>
      <form id="planner-pro-waitlist" onSubmit={joinWaitlist}><Input label="Email address" name="email" type="email" autoComplete="email" defaultValue={profile.email} required maxLength={254} />{error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}</form>
    </ServiceDialog>}
  </section>;
}
