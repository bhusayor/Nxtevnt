"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, Check, ShareNetwork, Eye, ImageIcon, MessageSquareText, Store, Pencil } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { updatePlannerProfile, usePlannerProfile, usePlannerVerified } from "@/lib/planner-business";
import { normalizeInstagram, type PlannerProfile } from "@/lib/planner-profile-types";
import { prepareProfileCardPatch, profileSlug as slugify } from "@/lib/planner-profile-editing";
import { useBrowserReady } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import { ProfileTextField, ProfileImageUpload, ProfileSection, SpecialtyEditor, type ProfileUpdate } from "./profile-fields";
import { ProfileBooking } from "./profile-booking";
import { ProfilePerformance } from "./profile-performance";
import { ProfilePortfolio } from "./profile-portfolio";
import { ProfileServices } from "./profile-services";
import { ProfileStatus } from "./profile-status";
import { ProfileDetailsView, type ProfileEditTarget } from "./profile-details-view";
import { ProfileTypicalFees } from "./profile-typical-fees";
import { ProfileBookingCalendar } from "./profile-booking-calendar";
import { ProfileReviews } from "./profile-reviews";
import { ProfileDesignPanel } from "./profile-design";
import { ProMark } from "./pro-mark";
import { deleteBudgetAttachments } from "@/lib/budget-attachments";

const tabs = ["Business info", "Services", "Portfolio", "Booking", "Reviews", "Page design"] as const;

export function ProfileEditor({ initialTab }: { initialTab?: string }) {
  const ready = useBrowserReady();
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
  const [tab, setTab] = useState<typeof tabs[number]>(() => tabs.find(value => value.toLowerCase() === (initialTab === "appearance" ? "page design" : initialTab?.replaceAll("-", " "))) ?? "Business info");
  const [portfolioEvent, setPortfolioEvent] = useState<string>();
  const [serviceFocus, setServiceFocus] = useState<ProfileEditTarget>();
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
    if (!editing || !serviceFocus || !["package", "rate-create", "rate-upload"].includes(serviceFocus)) return;
    const section = document.getElementById(serviceFocus === "package" ? "profile-packages" : "profile-rate-card");
    section?.scrollIntoView({ block: "start" });
    section?.querySelector<HTMLElement>(serviceFocus === "package" ? "input[id]" : "button")?.focus({ preventScroll: true });
  }, [editing, serviceFocus]);
  function beginEdit(section: ProfileEditTarget = "fees", addPackage = false) {

    setServiceFocus(section);
    session.current += 1;
    setRenderSession(session.current);
    const snapshot = { ...storedProfile };
    baseline.current = storedProfile;
    if (section === "package" && (addPackage || storedProfile.packages.length === 0)) snapshot.packages = [...storedProfile.packages, { id: crypto.randomUUID(), title: "", description: "", price: "", currency: storedProfile.defaultCurrency ?? "NGN", startingFrom: true }];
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
    if (!original || !serviceFocus) return;
    const result = prepareProfileCardPatch(draftRef.current, original, serviceFocus);
    if (!result.patch) { setError(result.error || "Check your profile details."); setTab(result.section || "Business info"); editorRef.current?.scrollIntoView({ block: "start" }); return; }
    try {
      updatePlannerProfile(current => ({ ...current, ...result.patch }));
      session.current += 1; baseline.current = null; draftRef.current = null; setDraft(null); setError(""); setFeedback("Changes saved"); setServiceFocus(undefined);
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
  async function share() {
    const url = `${window.location.origin}/planners/${encodeURIComponent(storedProfile.slug)}`;
    if (navigator.share) { try { await navigator.share({ title: storedProfile.brand, url }); } catch (problem) { if (!(problem instanceof Error && problem.name === "AbortError")) void copy(); } }
    else void copy();
  }
  const cardActions = <div className="mt-4 flex justify-end gap-2 border-t border-border-subtle pt-4"><Button type="button" size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button><Button type="button" size="sm" onClick={saveChanges}>Save</Button></div>;
  const cardEditor = <div key={renderSession} className="space-y-3">
    {serviceFocus === "about" && <ProfileSection title="About your business" icon={Store}><ProfileTextField label="About" value={profile.about} multiline maxLength={2000} onSave={about => update({ about })} /><div className="mt-4 space-y-4"><ProfileTextField label="Tagline" value={profile.tagline || ""} maxLength={160} onSave={tagline => update({ tagline })} /><ProfileTextField label="Year started" value={profile.yearStarted || ""} maxLength={4} validate={value => value && (!/^\d{4}$/.test(value) || Number(value) > new Date().getFullYear() || Number(value) < 1900) ? "Enter a valid year." : ""} onSave={yearStarted => update({ yearStarted })} /></div>{cardActions}</ProfileSection>}
    {serviceFocus === "specialties" && <ProfileSection title="Specialties" icon={ImageIcon}><SpecialtyEditor values={profile.specialties} onChange={specialties => update({ specialties })} />{cardActions}</ProfileSection>}
    {serviceFocus === "contact" && <ProfileSection title="Social & contact" icon={MessageSquareText}><div className="grid gap-4 sm:grid-cols-2"><ProfileTextField label="Instagram" value={profile.instagram} prefix="@" validate={value => value && !/^[a-zA-Z0-9._]{1,30}$/.test(normalizeInstagram(value)) ? "Enter an Instagram username." : ""} onSave={instagram => update({ instagram })} /><ProfileTextField label="Business email" type="email" value={profile.email} onSave={email => update({ email })} /><ProfileTextField label="Contact number" type="tel" value={profile.phone} onSave={phone => update({ phone })} /><ProfileTextField label="Website" type="url" value={profile.website} onSave={website => update({ website })} /></div>{cardActions}</ProfileSection>}
    {(serviceFocus === "package" || serviceFocus === "rate-create" || serviceFocus === "rate-upload" || serviceFocus === "consultation") && <ProfileServices profile={profile} update={update} section={serviceFocus} />}
    {serviceFocus === "booking" && <ProfileBooking profile={profile} update={update} />}
    {!["about", "specialties", "contact"].includes(serviceFocus || "") && cardActions}
  </div>;
  const identityEditing = draft && serviceFocus === "identity";
  const profileLink = <section aria-label="Business identity" className="overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 sm:p-4">
    <div className="relative h-24 overflow-hidden rounded-xl bg-background-subtle sm:h-28">{profile.banner && <Image src={profile.banner} alt="Your public page cover" fill unoptimized sizes="1200px" className="object-cover" />}{identityEditing && <ProfileImageUpload label="Change cover photo" onUpload={banner => update({ banner })} onError={setError} className="absolute bottom-2 right-2" />}</div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div className="relative size-14 shrink-0 rounded-xl bg-[#3f6046] text-white">{profile.logo ? <Image src={profile.logo} alt={`${profile.brand} logo`} fill unoptimized sizes="56px" className="rounded-xl bg-white object-contain" /> : <span className="flex size-full items-center justify-center text-base font-semibold">{profile.brand.split(/\s+/).filter(word => /^[a-z]/i.test(word)).slice(0, 2).map(word => word[0]).join("") || <Building2 className="size-6" />}</span>}{identityEditing && <ProfileImageUpload label="Change profile logo" iconOnly maxLength={120_000} onUpload={logo => update({ logo })} onError={setError} className="absolute -bottom-2 -right-2 size-9 rounded-full px-0" />}</div>
      <div className="min-w-0 flex-[1_1_16rem]">{identityEditing ? <div className="space-y-3"><ProfileTextField label="Brand name" value={profile.brand} maxLength={80} onSave={brand => update({ brand })} /><ProfileTextField label="Public profile link" value={profile.slug} prefix="thenxtevnt.com/" maxLength={45} validate={value => slugify(value).length < 3 || slugify(value).length > 40 ? "Choose a name with 3–40 letters, numbers or hyphens." : ""} onSave={slug => update({ slug })} /></div> : <><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{profile.brand}</h2><ProfileStatus verified={verified} />{profile.pro && <ProMark />}</div><p className="mt-1 break-all text-sm text-text-secondary">thenxtevnt.com/{profile.slug}</p></>}</div>
      {!identityEditing && <div className="flex flex-wrap items-center gap-2"><Link href={`/planners/${encodeURIComponent(profile.slug)}?preview=1`} target="_blank" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border-subtle px-3 text-sm font-semibold">View public page<Eye className="size-4" aria-hidden="true" /></Link><Button type="button" size="sm" variant="primary" leadingIcon={copied ? <Check className="size-4" /> : <ShareNetwork className="size-4" />} onClick={() => void share()}>{copied ? "Copied" : "Share"}</Button><Button type="button" size="sm" variant="outline" aria-label="Edit business identity" className="size-10 px-0" onClick={() => beginEdit("identity")}><Pencil className="size-4" aria-hidden="true" /></Button></div>}
    </div>{identityEditing && cardActions}
  </section>;
  const profileNavigation = <nav aria-label="Planner profile sections" className="flex flex-wrap gap-1 rounded-2xl border border-border-subtle bg-white p-1.5">{tabs.map((value) => <button key={value} type="button" aria-pressed={tab === value} onClick={() => { cancelEdit(); setPortfolioEvent(undefined); setTab(value); }} className={cn("min-h-10 shrink-0 rounded-xl px-3 text-sm font-semibold transition-colors sm:px-4", tab === value ? "bg-[#edf4e6] text-[#648347]" : "text-text-secondary hover:bg-[#f7f9f4]")}>{value}</button>)}</nav>;
  if (!ready) return <div role="status" aria-label="Loading profile" className="h-72 animate-pulse rounded-2xl bg-white" />;
  return <div ref={editorRef} className="mx-auto w-full max-w-6xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><Link href="/planner" onClick={event => { if (draft && !window.confirm("Discard your unsaved profile changes?")) event.preventDefault(); }} className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-brand-primary"><ArrowLeft className="size-4" aria-hidden="true" />Back to overview</Link><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your profile</h1></div>
      <span role="status" className="text-sm text-brand-primary">{feedback}</span>
    </header>
    <div className="flex flex-col gap-5">
      {profileLink}
      {profileNavigation}
    </div>
    {error && <p role="alert" className="rounded-xl border border-[#efdbd6] bg-[#fff5f1] px-4 py-3 text-sm text-error">{error}</p>}
    {tab === "Business info" && <><ProfilePerformance onFinishProfile={() => { beginEdit("about"); requestAnimationFrame(() => document.getElementById("profile-business-details")?.scrollIntoView({ block: "start" })); }} /><p className="text-sm text-text-secondary">Your sign-in email, password, plan and payment accounts are in <Link href="/planner/settings" className="font-medium text-brand-primary underline">Settings</Link>.</p></>}
    {tab === "Services" && <><ProfileTypicalFees profile={profile} update={draft && serviceFocus === "fees" ? update : undefined} onEdit={() => beginEdit("fees")} onSave={saveChanges} onCancel={cancelEdit} /></>}
    {(tab === "Business info" || tab === "Services" || tab === "Booking") && <>
      <div id="profile-business-details" className="scroll-mt-5"><ProfileDetailsView key={tab} profile={profile} tab={tab} onEdit={beginEdit} update={saveProfileField} editingTarget={draft ? serviceFocus : undefined} editor={cardEditor} draftUpdate={update} cardActions={cardActions} /></div>
    </>}
    {tab === "Portfolio" && <ProfilePortfolio profile={profile} update={draft ? update : saveProfileField} initialEvent={portfolioEvent} editing={editing} />}
    {tab === "Booking" && <ProfileBookingCalendar profile={profile} update={draft ? update : saveProfileField} />}
    {tab === "Reviews" && <ProfileReviews reviews={storedProfile.reviews} />}
    {tab === "Page design" && <ProfileDesignPanel toolbar={<p className="text-sm text-text-secondary">Featured in the directory, included with Pro</p>} previewProfile={profile} profile={storedProfile} verified={verified} update={saveProfileField} updateGallery={draft ? update : saveProfileField} openPortfolio={id => { setPortfolioEvent(id); setTab("Portfolio"); }} />}

  </div>;
}
