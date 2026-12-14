"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, Check, Copy, Eye, ImageIcon, MessageSquareText, Pencil, Store } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { updatePlannerProfile, usePlannerProfile, usePlannerVerified } from "@/lib/planner-business";
import { normalizeInstagram, type PlannerProfile } from "@/lib/planner-profile-types";
import { prepareProfileForSave, profileSlug as slugify } from "@/lib/planner-profile-editing";
import { cn } from "@/lib/utils/cn";
import { ProfileTextField, ProfileImageUpload, ProfileSection, SpecialtyEditor, type ProfileUpdate } from "./profile-fields";
import { ProfileBooking } from "./profile-booking";
import { ProfilePerformance } from "./profile-performance";
import { ProfilePortfolio } from "./profile-portfolio";
import { ProfileServices } from "./profile-services";
import { ProfileStatus } from "./profile-status";
import { ProfileDetailsView } from "./profile-details-view";
import { ProfileLocation } from "./profile-location";
import { ProfileTypicalFees } from "./profile-typical-fees";
import { ProfileBookingCalendar } from "./profile-booking-calendar";
import { ProfileReviews } from "./profile-reviews";
import { ProfileDesignPanel } from "./profile-design";
import { ProMark } from "./pro-mark";
import { deleteBudgetAttachments } from "@/lib/budget-attachments";

const tabs = ["Appearance", "Business info", "Portfolio", "Services", "Booking", "Reviews"] as const;

export function ProfileEditor({ initialTab }: { initialTab?: string }) {
  const storedProfile = usePlannerProfile();
  const [draft, setDraft] = useState<PlannerProfile | null>(null);
  const profile = draft ? { ...draft, pro: storedProfile.pro } : storedProfile;
  const draftRef = useRef<PlannerProfile | null>(null);
  const baseline = useRef<PlannerProfile | null>(null);
  const session = useRef(0);
  const [renderSession, setRenderSession] = useState(0);
  const editing = draft !== null;
  const editorRef = useRef<HTMLDivElement>(null);
  const verified = usePlannerVerified();
  const [tab, setTab] = useState<typeof tabs[number]>(() => tabs.find(value => value.toLowerCase() === initialTab?.replaceAll("-", " ")) ?? "Appearance");
  const [portfolioEvent, setPortfolioEvent] = useState<string>();
  const [serviceFocus, setServiceFocus] = useState<"package" | "rate-create" | "rate-upload">();
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!editing) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editing]);
  useEffect(() => {
    if (!editing || !serviceFocus) return;
    const section = document.getElementById(serviceFocus === "package" ? "profile-packages" : "profile-rate-card");
    section?.scrollIntoView({ block: "start" });
    section?.querySelector<HTMLElement>(serviceFocus === "package" ? "input[id]" : "button")?.focus({ preventScroll: true });
  }, [editing, serviceFocus]);
  function beginEdit(section?: "package" | "rate-create" | "rate-upload") {
    setServiceFocus(section);
    session.current += 1;
    setRenderSession(session.current);
    const snapshot = { ...storedProfile };
    baseline.current = storedProfile;
    if (section === "package") snapshot.packages = [...storedProfile.packages, { id: crypto.randomUUID(), title: "", description: "", price: "", currency: storedProfile.defaultCurrency ?? "NGN", startingFrom: true }];
    if (section === "rate-create" || section === "rate-upload") snapshot.rateCard = { ...storedProfile.rateCard, mode: section === "rate-upload" ? "upload" : "create" };
    draftRef.current = snapshot; setDraft(snapshot); setError(""); setFeedback("");
  }
  function cancelEdit() {
    setServiceFocus(undefined);
    session.current += 1; baseline.current = null; draftRef.current = null; setDraft(null); setError("");
  }
  const update: ProfileUpdate = (change) => {
    if (!draftRef.current || renderSession !== session.current) return false;
    const current = draftRef.current;
    const changed = typeof change === "function" ? change(current) : { ...current, ...change };
    draftRef.current = changed; setDraft(changed); setError(""); return true;
  };
  function saveChanges() {
    if (!draftRef.current) return;
    if (editorRef.current?.querySelector('[aria-busy="true"]')) { setError("Let your upload finish before saving your profile."); return; }
    const invalid = editorRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid) { setError("Fix the highlighted fields before saving."); invalid.focus(); return; }
    const original = baseline.current;
    const result = prepareProfileForSave({ ...draftRef.current, pro: storedProfile.pro });
    const changed = Object.keys(draftRef.current).filter(key => draftRef.current?.[key as keyof PlannerProfile] !== original?.[key as keyof PlannerProfile]);
    if (!result.profile) { setError(result.error || "Check your profile details."); setTab(result.section || "Business info"); editorRef.current?.scrollIntoView({ block: "start" }); return; }
    try {
      const patch = Object.fromEntries(changed.map(key => [key, result.profile[key as keyof PlannerProfile]]));
      updatePlannerProfile(current => ({ ...current, ...patch }));
      session.current += 1; baseline.current = null; draftRef.current = null; setDraft(null); setError(""); setFeedback("Profile updated");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setFeedback(""), 3000);
    } catch { setError("Your changes couldn’t be saved. Try smaller photos or remove an unused upload, then save again."); editorRef.current?.scrollIntoView({ block: "start" }); }
  }
  const saveProfileField: ProfileUpdate = (change) => {
    try {
      let previousId: string | undefined;
      let nextId: string | undefined;
      updatePlannerProfile(current => {
        const next = typeof change === "function" ? change(current) : { ...current, ...change };
        previousId = current.backgroundVideo?.id;
        nextId = next.backgroundVideo?.id;
        return next;
      });
      if (previousId && previousId !== nextId) void deleteBudgetAttachments([previousId]).catch(() => {});
      return true;
    } catch { setError("This change couldn’t be saved. Try again."); return false; }
  };
  async function copy() { try { await navigator.clipboard.writeText(`${window.location.origin}/planners/${encodeURIComponent(storedProfile.slug)}`); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setError("Copy isn’t available here. You can select and copy the profile link."); } }
  const profileLink = <section aria-label="Your profile link" className="rounded-2xl border border-border-subtle bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative size-12 shrink-0 rounded-xl bg-[#3f6046] text-white">
          {profile.logo ? <Image src={profile.logo} alt={`${profile.brand} logo`} fill unoptimized sizes="48px" className="rounded-xl bg-white object-contain" /> : <span className="flex size-full items-center justify-center text-base font-semibold">{profile.brand.split(/\s+/).filter(word => /^[a-z]/i.test(word)).slice(0, 2).map(word => word[0]).join("") || <Building2 className="size-6" />}</span>}
          {draft && <ProfileImageUpload label="Change profile logo" iconOnly maxLength={120_000} onUpload={logo => update({ logo })} onError={setError} className="absolute -bottom-2 -right-2 size-8 rounded-full px-0" />}
        </div>
        <div className="min-w-0 flex-1">{draft ? <ProfileTextField label="Brand name" value={profile.brand} maxLength={80} onSave={brand => update({ brand })} /> : <p className="flex flex-wrap items-center gap-2 text-base font-semibold">{profile.brand}{verified && <VerificationBadge className="size-5" />}{profile.pro && <ProMark />}</p>}</div>
        <ProfileStatus verified={verified} />
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border-subtle pt-3.5">
        <div className="min-w-0 flex-[1_1_14rem]">
          {draft ? <ProfileTextField label="Public profile link" value={profile.slug} prefix="thenxtevnt.com/" placeholder="your-brand-name" maxLength={45} validate={value => slugify(value).length < 3 || slugify(value).length > 40 ? "Choose a name with 3–40 letters, numbers or hyphens." : ""} onSave={slug => update({ slug })} /> : <div><p className="text-xs font-medium text-text-tertiary">Public profile link</p><p className="mt-1 break-all text-sm font-medium">thenxtevnt.com/{profile.slug}</p><p className="mt-1 text-xs text-text-secondary">Preview link for this browser.</p></div>}
        </div>
        {!draft && <div className="flex flex-wrap gap-2">
          <Link href={`/planners/${encodeURIComponent(profile.slug)}?preview=1`} target="_blank" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#edf4e7] px-3 text-xs font-semibold text-[#456539]">View visitor page<Eye className="size-3.5" aria-hidden="true" /></Link>
          <Button type="button" size="sm" variant="outline" className="min-h-9" leadingIcon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} onClick={() => void copy()}>{copied ? "Copied" : "Copy profile link"}</Button>
        </div>}
      </div>
    </section>;
  const profileNavigation = <nav aria-label="Planner profile sections" className="flex flex-wrap gap-1 rounded-2xl border border-border-subtle bg-white p-1.5">{tabs.map((value) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => { setPortfolioEvent(undefined); setTab(value); }} className={cn("min-h-10 shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors sm:px-4", tab === value ? "bg-[#edf4e6] text-[#648347]" : "text-text-secondary hover:bg-[#f7f9f4]")}>{value}</button>)}</nav>;
  return <div ref={editorRef} key={draft ? renderSession : "view"} className="mx-auto w-full max-w-6xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><Link href="/planner" onClick={event => { if (draft && !window.confirm("Discard your unsaved profile changes?")) event.preventDefault(); }} className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-brand-primary"><ArrowLeft className="size-4" aria-hidden="true" />Back to overview</Link><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your profile</h1></div>
      <div className="flex flex-wrap items-center gap-2 pt-2"><span role="status" className="inline-flex items-center gap-1.5 text-xs text-brand-primary">{feedback && <Check className="size-3.5" />}{feedback}</span>{draft ? <><Button type="button" size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button><Button type="button" size="sm" onClick={saveChanges}>Save changes</Button></> : <Button type="button" size="sm" leadingIcon={<Pencil className="size-3.5" aria-hidden="true" />} onClick={() => beginEdit()}>Edit profile</Button>}</div>
    </header>
    <div className="flex flex-col gap-5">
      {!draft && tab === "Appearance" && <div className="order-2 sm:order-none"><ProfilePerformance /></div>}
      {profileNavigation}
    </div>
    {draft && <p className="text-sm font-semibold text-brand-primary">Editing profile</p>}
    {error && <p role="alert" className="rounded-xl border border-[#efdbd6] bg-[#fff5f1] px-4 py-3 text-xs text-error">{error}</p>}
    {draft && tab !== "Appearance" && profileLink}
    {tab === "Services" && <ProfileTypicalFees profile={profile} update={draft ? update : undefined} onEdit={() => beginEdit()} onSave={saveChanges} />}
    {!draft && (tab === "Business info" || tab === "Services" || tab === "Booking") && <>
      <ProfileDetailsView key={tab} profile={profile} tab={tab} onEdit={beginEdit} update={saveProfileField} />
    </>}
    {draft && tab === "Business info" && <div className="space-y-5"><div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"><div className="space-y-5"><ProfileSection title="About your business" description="Tell clients what you do and what makes your approach yours." icon={Store}><ProfileTextField label="About" value={profile.about} multiline maxLength={2000} placeholder="Introduce your brand and the experience you create for clients." onSave={(about) => update({ about })} /></ProfileSection><ProfileSection title="Specialties" description="The events and experiences you love to plan." icon={ImageIcon}><SpecialtyEditor values={profile.specialties} onChange={(specialties) => update({ specialties })} /></ProfileSection></div><ProfileLocation profile={profile} update={update} editing /></div><ProfileSection title="Social & contact" description="Choose how clients can reach your business." icon={MessageSquareText}><div className="grid gap-4 sm:grid-cols-2"><ProfileTextField label="Instagram" value={profile.instagram} prefix="@" placeholder="yourbrand" maxLength={120} validate={(value) => value && !/^[a-zA-Z0-9._]{1,30}$/.test(normalizeInstagram(value)) ? "Enter an Instagram username or profile link." : ""} onSave={(value) => update({ instagram: value })} /><ProfileTextField label="Business email" value={profile.email} type="email" placeholder="hello@yourbrand.com" onSave={(email) => update({ email })} /><ProfileTextField label="Contact number" value={profile.phone} type="tel" maxLength={30} placeholder="Include the country code" validate={(value) => value && !/^\+?[\d\s()-]{7,25}$/.test(value) ? "Enter a valid phone number." : ""} onSave={(phone) => update({ phone })} /><ProfileTextField label="Website" value={profile.website} type="url" placeholder="https://yourbrand.com" onSave={(website) => update({ website })} /></div></ProfileSection></div>}
    {tab === "Portfolio" && <ProfilePortfolio profile={profile} update={draft ? update : saveProfileField} initialEvent={portfolioEvent} editing={editing} />}
    {draft && tab === "Services" && <ProfileServices profile={profile} update={update} />}
    {draft && tab === "Booking" && <ProfileBooking profile={profile} update={update} />}
    {tab === "Booking" && <ProfileBookingCalendar profile={profile} update={draft ? update : saveProfileField} />}
    {tab === "Reviews" && <ProfileReviews reviews={storedProfile.reviews} />}
    {tab === "Appearance" && <ProfileDesignPanel toolbar={profileLink} previewProfile={profile} profile={storedProfile} verified={verified} update={saveProfileField} updateGallery={draft ? update : saveProfileField} openPortfolio={id => { setPortfolioEvent(id); setTab("Portfolio"); }} />}
    {draft && <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-default bg-white p-4 shadow-lg"><p className="text-xs text-text-secondary">Save changes to update your profile and visitor page.</p><div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button><Button type="button" size="sm" onClick={saveChanges}>Save changes</Button></div></div>}
  </div>;
}
