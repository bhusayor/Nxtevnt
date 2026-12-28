"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Building2, Globe2, Instagram, Mail, MapPin, MessageSquareText, Smartphone, Star } from "@/components/ui/icons";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { EventPhotoViewer } from "@/components/planner/event-photo-viewer";
import { recordProfileMetric, usePlannerProfile, usePlannerVerified } from "@/lib/planner-business";
import { useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { normalizeInstagram, profileCoverage, profileGallery, publicPortfolio, specialtyTone, type PlannerProfile, type ProfileDesign, type ProfilePhoto } from "@/lib/planner-profile-types";
import { profileUnavailable } from "@/lib/profile-availability";
import { ProfileCoverVideo } from "./profile-cover-video";
import { cn } from "@/lib/utils/cn";
import { PublicProfileAvailability } from "./public-profile-availability";
import { PublicProfileInquiry, type PublicInquiryRequest } from "./public-profile-inquiry";
import { PublicProfileServices } from "./public-profile-services";
import { PublicProfilePortfolio } from "./public-profile-portfolio";
import { PublicProfileConsultation } from "./public-profile-consultation";
import { ProMark } from "./pro-mark";

function websiteUrl(value: string) {
  try { const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; }
  catch { return ""; }
}

export function PublicPlannerProfile({ slug }: { slug: string }) {
  const profile = usePlannerProfile();
  const verified = usePlannerVerified();
  const ready = useBrowserReady();
  useEffect(() => {
    if (!ready || slug !== profile.slug || new URLSearchParams(window.location.search).has("preview")) return;
    try { const key = `nxtevnt:profile-preview-view:${slug}`; if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "true"); recordProfileMetric("view"); } } catch { /* Browsing does not require tracking. */ }
  }, [profile.slug, ready, slug]);

  if (!ready) return <main className="min-h-dvh bg-background-subtle" aria-label="Loading planner profile" />;

  if (profile.slug !== slug) return <main className="flex min-h-screen flex-col items-center justify-center app-canvas px-6 text-center"><BrandMark size="md" /><p className="mt-8 text-sm font-semibold uppercase tracking-widest text-text-tertiary">NXTEVNT planner profiles</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">This profile isn’t available</h1><p className="mt-4 max-w-md text-sm leading-7 text-text-secondary">The link may have changed, or this profile hasn’t been published. Ask the planner for their latest link.</p></main>;

  return <PublicProfileContent profile={profile} verified={verified} design={profile.pro ? profile.design ?? "standard" : "standard"} />;
}

export function PublicProfileContent({ profile, verified, design, embedded = false }: { profile: PlannerProfile; verified: boolean; design: ProfileDesign; embedded?: boolean }) {
  const events = usePlannerEvents();
  const [photo, setPhoto] = useState<ProfilePhoto | null>(null);
  const [request, setRequest] = useState<PublicInquiryRequest | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const portfolio = publicPortfolio(profile);
  const gallery = profileGallery(profile);
  const [tab, setTab] = useState("About");
  const busyDates = profileUnavailable(profile.booking, events);
  const reviews = profile.reviews.filter(review => review.status !== "Disputed");
  const rating = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const coverage = profileCoverage(profile);
  const scroll = design === "scroll";
  const tabbed = design === "tabbed";
  const videoId = profile.pro ? profile.backgroundVideo?.id : undefined;
  const initials = profile.brand.split(/\s+/).filter((word) => /^[a-z]/i.test(word)).slice(0, 2).map((word) => word[0]).join("");
  const bookingEnabled = profile.booking.requestToBook || profile.booking.instantBook;
  const primaryLabel = profile.booking.requestToBook ? "Request to book" : "Request a quote";
  const ask = (details?: PublicInquiryRequest) => { if (!embedded) setRequest(details || { title: primaryLabel, date: selectedDate }); };
  const contactAction = () => { if (!embedded) recordProfileMetric("contact"); };
  const instagram = normalizeInstagram(profile.instagram);
  const website = profile.website ? websiteUrl(profile.website) : "";
  const consultation = profile.consultation;
  const Content = embedded ? "div" : "main";

  return <div id="profile-top" data-profile-design={design} className={cn("@container text-text-primary", !embedded && "min-h-screen pb-24 sm:pb-0", scroll ? "bg-[#193229]" : "app-canvas")}>
    <a href="#planner-name" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-4">Skip to profile</a>
    <header className={cn("border-b border-border-subtle bg-white", scroll && "border-white/10 bg-[#193229] text-white")}>
      <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between gap-4 px-4 @lg:min-h-16 @lg:px-8"><a href="#profile-top" className="inline-flex items-center gap-2" aria-label="NXTEVNT, back to top"><BrandMark /><span className="text-sm font-semibold tracking-tight">NXTEVNT</span></a></div>
    </header>
    <Content className={cn("mx-auto max-w-7xl px-3 @lg:px-8 @5xl:px-10", scroll && "px-0 @lg:px-5")}>
      <section className={cn("relative my-4 overflow-hidden rounded-2xl border border-border-subtle bg-white @lg:my-6", scroll && "mt-0 rounded-none border-0 bg-[#10281e] @lg:rounded-2xl", tabbed && "rounded-xl")} aria-labelledby="planner-name">
        <div className={cn("relative aspect-[2/1] w-full overflow-hidden bg-[#dae4d8] @lg:aspect-[3/1]", scroll && "aspect-[4/5] @lg:aspect-[2/1]", tabbed && "aspect-[3/1] @lg:aspect-[5/1]")}>
          {profile.banner && <Image src={profile.banner} alt={`${profile.brand} event cover`} fill unoptimized sizes={embedded ? "330px" : "100vw"} className="object-cover" />}
          <ProfileCoverVideo id={videoId} poster={profile.banner} />
          {scroll && <span className="absolute inset-0 bg-linear-to-t from-[#10281e] via-[#132d2370] to-transparent" />}
          {profile.banner && <button type="button" aria-label="View cover photo" onClick={() => setPhoto({ id: "cover", src: profile.banner, title: profile.brand })} className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-text-primary"><ArrowUpRight className="size-4" /></button>}
        </div>
        <div className={cn("relative px-4 pb-5 @lg:px-8 @lg:pb-7", scroll && "absolute inset-x-0 bottom-0 text-white @lg:pb-10")}>
          <div className={cn("flex min-w-0 flex-col items-start gap-3 @lg:flex-row @lg:items-end @lg:gap-5", tabbed && "flex-row items-end")}>
            <span className={cn("relative -mt-8 flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#3f6046] text-xl font-semibold text-white shadow-md @lg:-mt-12 @lg:size-24", scroll && "hidden", tabbed && "size-12 rounded-xl @lg:size-19")}>{profile.logo ? <Image src={profile.logo} alt={`${profile.brand} logo`} fill unoptimized sizes="112px" className="bg-white object-contain" /> : initials || <Building2 className="size-9" aria-hidden="true" />}</span>
            <div className="min-w-0 flex-1 pt-3"><div className="flex flex-wrap items-center gap-x-3 gap-y-2"><h1 id="planner-name" className={cn("min-w-0 break-words text-xl font-semibold leading-tight tracking-[-0.03em] @lg:text-3xl", scroll && "font-serif text-4xl font-normal @lg:text-6xl")}>{profile.brand}</h1>{profile.pro && <ProMark />}{verified && <span className="inline-flex shrink-0 items-center gap-1.5 text-sm"><VerificationBadge className="size-4" />Verified planner</span>}</div>{profile.tagline && <p className="mt-2 text-sm">{profile.tagline}</p>}{profile.location && <p className={cn("mt-1 flex items-start gap-1.5 text-sm leading-6", scroll ? "text-white/80" : "text-text-secondary")}><MapPin className="mt-1 size-3.5 shrink-0" aria-hidden="true" />{profile.location}</p>}</div>
            {reviews.length > 0 && <a href={tabbed ? "#profile-public-tabs" : "#reviews"} onClick={() => { if (tabbed) setTab("Reviews"); }} className={cn("inline-flex items-center gap-1.5 text-sm", scroll ? "text-white" : "text-text-secondary")}><Star weight="fill" className="size-4 text-[#b98c47]" />{rating.toFixed(1)} · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</a>}
          </div>
          {!tabbed && profile.specialties.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{profile.specialties.map(value => <span key={value} className={cn("rounded-full border px-2.5 py-1 text-sm font-medium", specialtyTone(value))}>{value}</span>)}</div>}
          <Button type="button" variant={scroll ? "secondary" : "primary"} size="sm" className="mt-4" onClick={() => ask()}>{primaryLabel}</Button>
        </div>
      </section>
      {tabbed && <nav id="profile-public-tabs" aria-label="Browse planner profile" className="sticky top-0 z-10 mb-4 flex gap-1 overflow-x-auto rounded-xl border border-border-subtle bg-white p-1">
        {["About", "Work", "Services", "Reviews"].map(label => <button type="button" key={label} aria-pressed={tab === label} onClick={() => setTab(label)} className={cn("min-h-9 grow rounded-lg px-2.5 text-sm font-semibold", tab === label ? "bg-[#e8f0e8] text-brand-primary" : "text-text-secondary hover:bg-background-subtle")}>{label}</button>)}
      </nav>}
      <div className={cn("grid items-start gap-5 pb-8 @5xl:grid-cols-[minmax(0,1fr)_320px]", scroll && "px-3 @lg:px-0 @5xl:grid-cols-1")}>
        <div className="min-w-0 space-y-5">
          {(!tabbed || tab === "Work") && <PublicProfilePortfolio folders={portfolio} photos={gallery} trackViews={!embedded} />}
          {(!tabbed || tab === "About") && <section id="about" aria-labelledby="about-title" className="min-w-0 scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-5 sm:p-7"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-text-tertiary">Behind the plans</p><h2 id="about-title" className="mt-2 text-2xl font-semibold tracking-tight">A little about us</h2><p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-text-secondary">{profile.about || "Every event starts with a conversation. Get in touch to explore what we can create together."}</p>{profile.yearStarted && <p className="mt-3 text-sm text-text-secondary">{new Date().getFullYear() - Number(profile.yearStarted)} years in business · Since {profile.yearStarted}</p>}{coverage && <div className="mt-6 flex items-start gap-3 border-t border-border-subtle pt-5"><Globe2 className="mt-0.5 size-5 shrink-0 text-text-tertiary" aria-hidden="true" /><div><h3 className="text-sm font-semibold">Where we plan</h3><p className="mt-1 text-sm leading-6 text-text-secondary">{coverage}</p></div></div>}</section>}
          {(!tabbed || tab === "Services") && <PublicProfileServices profile={profile} onInquire={ask} />}
          {(!tabbed || tab === "Reviews") && (reviews.length ? <section id="reviews" aria-labelledby="reviews-title" className="min-w-0 scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-5 sm:p-7"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-text-tertiary">In our clients’ words</p><div className="mt-2 flex flex-wrap items-center justify-between gap-3"><h2 id="reviews-title" className="text-2xl font-semibold tracking-tight">The experience, remembered</h2><span className="inline-flex items-center gap-1.5 text-sm font-semibold"><Star className="size-4 text-[#a88237]" weight="fill" aria-hidden="true" />{rating.toFixed(1)}<span className="text-sm font-normal text-text-tertiary">/ 5</span></span></div><div className="mt-5 divide-y divide-border-subtle">{reviews.map((review) => <article key={review.id} className="py-5"><div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} weight={star <= review.rating ? "fill" : "regular"} className="size-3.5 text-[#a88237]" aria-hidden="true" />)}</div><blockquote className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">“{review.body}”</blockquote><p className="mt-4 text-sm font-semibold">{review.author}</p>{review.reply && <p className="mt-3 rounded-lg bg-background-subtle p-3 text-sm leading-5"><strong>Planner reply</strong><br />{review.reply}</p>}</article>)}</div></section> : tabbed && <p className="rounded-xl bg-white p-5 text-sm text-text-secondary">No client reviews yet.</p>)}
        </div>
        <aside className="min-w-0 space-y-6" aria-label="Contact and booking">
          <section id="contact" aria-labelledby="contact-title" className="min-w-0 scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-5 sm:p-6"><span className="flex size-10 items-center justify-center rounded-xl border border-border-subtle bg-[#fafafa]"><MessageSquareText className="size-5 text-brand-primary" aria-hidden="true" /></span><h2 id="contact-title" className="mt-4 text-xl font-semibold tracking-tight">Your plans start here.</h2><p className="mt-2 text-sm leading-6 text-text-secondary">An idea, a question, or a date in mind? We’d love to hear it.</p><Button type="button" fullWidth className="mt-5 text-sm" onClick={() => ask()} trailingIcon={<ArrowUpRight className="size-3.5" aria-hidden="true" />}>{primaryLabel}</Button><p className="mt-3 text-center text-sm text-text-tertiary">No account needed · No commitment</p>
            {(instagram || profile.email || profile.phone || website) && <div className="mt-5 space-y-1 border-t border-border-subtle pt-4"><p className="mb-2 text-sm font-semibold uppercase tracking-widest text-text-tertiary">Or connect directly</p>{instagram && <a href={`https://www.instagram.com/${encodeURIComponent(instagram)}/`} target="_blank" rel="noopener noreferrer" onClick={event => { if (embedded) event.preventDefault(); contactAction(); }} className="flex min-h-10 items-center gap-3 text-sm font-medium text-text-secondary hover:text-brand-primary"><Instagram className="size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 break-all">@{instagram}</span><ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" /></a>}{profile.email && <a href={`mailto:${profile.email}`} onClick={event => { if (embedded) event.preventDefault(); contactAction(); }} className="flex min-h-10 items-center gap-3 text-sm font-medium text-text-secondary hover:text-brand-primary"><Mail className="size-4 shrink-0" aria-hidden="true" /><span className="break-all">{profile.email}</span></a>}{profile.phone && <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`} onClick={event => { if (embedded) event.preventDefault(); contactAction(); }} className="flex min-h-10 items-center gap-3 text-sm font-medium text-text-secondary hover:text-brand-primary"><Smartphone className="size-4 shrink-0" aria-hidden="true" /><span className="break-all">{profile.phone}</span></a>}{website && <a href={website} target="_blank" rel="noopener noreferrer" onClick={event => { if (embedded) event.preventDefault(); contactAction(); }} className="flex min-h-10 items-center gap-3 text-sm font-medium text-text-secondary hover:text-brand-primary"><Globe2 className="size-4 shrink-0" aria-hidden="true" /><span className="flex-1">Visit website</span><ArrowUpRight className="size-3.5" aria-hidden="true" /></a>}</div>}
          </section>
          <PublicProfileConsultation consultation={consultation} onInquire={ask} />
          {profile.booking.showAvailability && <PublicProfileAvailability busyDates={busyDates} timeZone={profile.timeZone} selected={selectedDate} onSelect={setSelectedDate} onInquire={() => ask({ title: "Ask about an event date", date: selectedDate })} />}
          {(bookingEnabled || profile.booking.cancellation || profile.booking.terms) && <section className="min-w-0 rounded-2xl border border-border-subtle bg-white p-5 sm:p-6"><h2 className="text-sm font-semibold">Before we get started</h2>{bookingEnabled && <p className="mt-3 text-sm leading-6 text-text-secondary">A {profile.booking.deposit}% deposit is required to reserve your date. Confirm the scope and availability with the planner before paying.</p>}{profile.booking.cancellation && <details className="mt-4 border-t border-border-subtle pt-4"><summary className="cursor-pointer text-sm font-medium">Refunds & cancellations</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{profile.booking.cancellation}</p></details>}{profile.booking.terms && <details className="mt-4 border-t border-border-subtle pt-4"><summary className="cursor-pointer text-sm font-medium">Booking terms</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{profile.booking.terms}</p></details>}</section>}
        </aside>
      </div>
    </Content>
    {!embedded && <footer className="border-t border-border-subtle bg-white px-5 py-7"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 sm:px-3 lg:px-5"><div><p className="text-sm font-semibold">{profile.brand}</p><p className="mt-1 text-sm text-text-tertiary">A planner profile on NXTEVNT</p></div><a href="#profile-top" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-text-secondary">Back to top<ArrowUpRight className="size-3.5" aria-hidden="true" /></a></div></footer>}
    {!embedded && <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-border-subtle bg-white/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_-18px_rgba(0,0,0,.2)] backdrop-blur-md sm:hidden"><p className="min-w-0 truncate text-sm font-semibold">Let’s plan your event</p><Button type="button" size="sm" className="min-h-10 text-sm" onClick={() => ask()}>{primaryLabel}</Button></div>}
    <EventPhotoViewer photo={photo ? { src: photo.src, title: photo.title } : null} onClose={() => setPhoto(null)} />
    {request && <PublicProfileInquiry request={request} brand={profile.brand} onClose={() => setRequest(null)} />}
  </div>;
}
