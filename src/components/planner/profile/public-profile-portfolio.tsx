"use client";

import { useState } from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Folder, ImageIcon, X } from "@/components/ui/icons";
import { EventPhotoViewer } from "@/components/planner/event-photo-viewer";
import { recordProfileMetric } from "@/lib/planner-business";
import type { PortfolioFolder, ProfilePhoto, profileGallery } from "@/lib/planner-profile-types";

export function PortfolioEventCard({ folder, onOpen }: { folder: PortfolioFolder; onOpen: () => void }) {
  const details = [folder.type, folder.city, folder.year].filter(Boolean).join(" · ");
  return <button type="button" onClick={onOpen} aria-label={`Open portfolio event ${folder.title}`} className="group relative flex aspect-square w-full min-w-0 items-end overflow-hidden rounded-xl bg-[#304c3f] text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
    {folder.cover ? <Image src={folder.cover} alt="" fill unoptimized sizes="(min-width:640px) 260px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /> : <ImageIcon className="absolute inset-0 m-auto size-8 text-white/70" />}
    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" aria-hidden="true" />
    <span className="relative flex w-full min-w-0 items-end justify-between gap-1.5 p-3">
      <span className="min-w-0">{folder.eventId && <span className="mb-1 inline-block rounded bg-black/55 px-1.5 py-0.5 text-[0.5625rem] font-medium">Planned on NXTEVNT</span>}<span className="block truncate text-sm font-semibold">{folder.title}</span>{details && <span className="mt-0.5 block truncate text-xs text-white/85">{details}</span>}</span>
      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
    </span>
  </button>;
}

export function PublicProfilePortfolio({ folders, photos, trackViews = true }: { folders: PortfolioFolder[]; photos: ReturnType<typeof profileGallery>; trackViews?: boolean }) {
  const [selectedId, setSelectedId] = useState("");
  const [photo, setPhoto] = useState<ProfilePhoto | null>(null);
  const [showAll, setShowAll] = useState(false);
  const selected = folders.find((folder) => folder.id === selectedId);
  const images = selected ? selected.photos.length ? selected.photos : selected.cover ? [{ id: "cover", src: selected.cover, title: selected.title }] : [] : [];
  return <section id="portfolio" aria-labelledby="portfolio-title" className="scroll-mt-24 rounded-2xl border border-border-subtle bg-white p-5 @sm:p-7">
    {photos.length > 0 && <div className="mb-5">
      <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-xl font-semibold tracking-tight">Photos</h2>{photos.length > 6 && <button type="button" aria-expanded={showAll} aria-controls="profile-visitor-gallery" className="min-h-9 px-1 text-xs font-semibold text-brand-primary hover:underline" onClick={() => setShowAll(value => !value)}>{showAll ? "Show fewer" : `See all ${photos.length}`}</button>}</div>
      <div id="profile-visitor-gallery" aria-label="Profile photos" className="grid grid-cols-3 gap-1.5 @lg:grid-cols-6">{(showAll ? photos : photos.slice(0, 6)).map(entry => <button type="button" key={entry.key} aria-label={`View photo from ${entry.eventTitle}`} onClick={() => { setPhoto({ ...entry, title: entry.title || entry.eventTitle }); if (trackViews) recordProfileMetric("portfolio"); }} className="relative aspect-square min-w-0 overflow-hidden rounded-lg bg-background-subtle hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"><Image src={entry.src} alt={entry.title || entry.eventTitle} fill unoptimized sizes="(max-width:640px) 28vw, 160px" className="object-cover" /></button>)}</div>
    </div>}
    <h2 id="portfolio-title" className="text-xl font-semibold tracking-tight">Selected work</h2>
    {folders.length ? <div className="mt-4 grid grid-cols-2 gap-3 @2xl:grid-cols-3">{folders.map(folder => <PortfolioEventCard key={folder.id} folder={folder} onOpen={() => { setSelectedId(folder.id); if (trackViews) recordProfileMetric("portfolio"); }} />)}</div> : <div className="mt-4 flex items-start gap-3 rounded-xl bg-background-subtle p-4"><Folder className="size-5 shrink-0 text-text-tertiary" aria-hidden="true" /><p className="text-sm text-text-secondary">Ask the planner about examples of their work.</p></div>}
    <Dialog.Root open={Boolean(selected)} onOpenChange={(open) => { if (!open) { setSelectedId(""); setPhoto(null); } }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"><div className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle p-5 sm:p-6"><div><Dialog.Title className="text-xl font-semibold tracking-tight">{selected?.title}</Dialog.Title><Dialog.Description className="mt-2 text-xs leading-6 text-text-secondary">{[selected?.type, selected?.city, selected?.year, selected?.description].filter(Boolean).join(" · ") || "Event photos"}</Dialog.Description><p className="mt-2 text-[0.625rem] text-text-tertiary">{images.length} {images.length === 1 ? "photo" : "photos"} · Tap to see the full image</p></div><Dialog.Close aria-label="Close portfolio event" className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border-subtle hover:bg-[#f5f5f5]"><X className="size-4" aria-hidden="true" /></Dialog.Close></div><div className="min-h-0 overflow-y-auto p-4 sm:p-6"><div className="grid gap-4 sm:grid-cols-2">{images.map((entry) => <figure key={entry.id}><button type="button" onClick={() => setPhoto(entry)} aria-label={`View ${entry.title || "portfolio photo"}`} className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#f4f4f4]"><Image src={entry.src} alt={entry.title || selected?.title || "Portfolio photo"} fill unoptimized sizes="(min-width:640px) 40vw, 90vw" className="object-cover" /></button>{entry.title && <figcaption className="mt-2 text-xs leading-6 text-text-secondary">{entry.title}</figcaption>}</figure>)}</div></div></Dialog.Content></Dialog.Portal></Dialog.Root>
    <EventPhotoViewer photo={photo ? { src: photo.src, title: photo.title || selected?.title || "Portfolio photo" } : null} onClose={() => setPhoto(null)} />
  </section>;
}
