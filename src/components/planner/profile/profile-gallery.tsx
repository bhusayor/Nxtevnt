"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { GripVertical, ImageIcon, Plus, UploadCloud, X } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { Select } from "@/components/ui/select";
import { ServiceDialog } from "@/components/planner/guest-services/service-ui";
import { prepareEventImage } from "@/lib/event-images";
import { portfolioPhotos, profileGallery, profilePortfolioLimits, removePortfolioPhoto, type PlannerProfile, type PortfolioFolder, type ProfilePhoto } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { PortfolioFolderDialog } from "./portfolio-folder-dialog";
import { ProfileSection, type ProfileUpdate } from "./profile-fields";
import { GoProLink } from "./pro-mark";

type GalleryPhoto = ReturnType<typeof profileGallery>[number];
const photoCount = (folders: PortfolioFolder[]) => folders.reduce((total, folder) => total + portfolioPhotos(folder).length, 0);

function GalleryUpload({ profile, initialEvent, update, close }: { profile: PlannerProfile; initialEvent: string; update: ProfileUpdate; close: () => void }) {
  const folders = profile.portfolioFolders.slice(0, profilePortfolioLimits(profile.pro).events);
  const [eventId, setEventId] = useState(initialEvent || (folders.length === 1 ? folders[0].id : ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const remaining = Math.max(0, profilePortfolioLimits(profile.pro).photos - photoCount(profile.portfolioFolders));

  async function upload(files: File[]) {
    if (!eventId || busy || !files.length) return;
    setError("");
    if (files.length > remaining) {
      setError(`You can add ${remaining} more ${remaining === 1 ? "photo" : "photos"} on your plan.`);
      return;
    }
    setBusy(true);
    try {
      const additions: ProfilePhoto[] = [];
      for (const file of files) additions.push({ id: crypto.randomUUID(), src: await prepareEventImage(file, 180_000), title: "" });
      let saved = false;
      const updated = update(current => {
        const limits = profilePortfolioLimits(current.pro);
        const folder = current.portfolioFolders.slice(0, limits.events).find(item => item.id === eventId);
        if (!folder || photoCount(current.portfolioFolders) + additions.length > limits.photos) return current;
        saved = true;
        return { ...current, portfolioFolders: current.portfolioFolders.map(item => item.id === eventId ? {
          ...item, cover: item.cover || additions[0].src, photos: [...portfolioPhotos(item), ...additions],
        } : item) };
      });
      if (saved && updated) close();
      else setError("The photos couldn’t be saved. Check the event and your photo allowance, then try again.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The photos couldn’t be uploaded."); }
    finally { setBusy(false); if (picker.current) picker.current.value = ""; }
  }

  return <ServiceDialog title="Add gallery photos" description={`Choose the portfolio event these photos belong to. ${remaining} ${remaining === 1 ? "photo" : "photos"} remaining.`} onClose={() => { if (!busy) close(); }}>
    <div className="space-y-4" aria-busy={busy}>
      <Select label="Portfolio event" value={eventId} onValueChange={setEventId} disabled={busy} options={folders.map(folder => ({ value: folder.id, label: folder.title }))} />
      <input ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Choose gallery photos" className="sr-only" disabled={!eventId || !remaining || busy} onChange={e => void upload(Array.from(e.target.files ?? []))} />
      <button type="button" disabled={!eventId || !remaining || busy} onClick={() => picker.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void upload(Array.from(event.dataTransfer.files)); }} className="flex min-h-28 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-default bg-background-subtle p-3 text-sm font-semibold text-brand-primary disabled:opacity-50"><UploadCloud className="size-5" aria-hidden="true" />{busy ? "Preparing photos…" : "Upload or drop photos"}</button>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  </ServiceDialog>;
}

export function ProfileGallery({ profile, update, openPortfolio, disclosure }: { profile: PlannerProfile; update: ProfileUpdate; openPortfolio: (id?: string) => void; disclosure: { open: boolean; toggle: () => void } }) {
  const photos = profileGallery(profile);
  const limits = profilePortfolioLimits(profile.pro);
  const atLimit = photoCount(profile.portfolioFolders) >= limits.photos;
  const [uploadTo, setUploadTo] = useState<string>();
  const [removing, setRemoving] = useState<GalleryPhoto>();
  const [dragged, setDragged] = useState("");
  const [over, setOver] = useState("");
  const [status, setStatus] = useState("");

  function move(photo: GalleryPhoto, target: string) {
    if (photo.key === target) return;
    let position = -1;
    const saved = update(current => {
      const order = profileGallery(current).map(entry => entry.key);
      const from = order.indexOf(photo.key);
      const to = order.indexOf(target);
      if (from === -1 || to === -1) return current;
      order.splice(from, 1);
      order.splice(to, 0, photo.key);
      position = to;
      return { ...current, galleryOrder: order };
    });
    if (saved && position >= 0) setStatus(`Photo from ${photo.eventTitle} moved to position ${position + 1}.`);
  }

  return <ProfileSection title="Gallery" className="order-4" disclosure={disclosure} icon={ImageIcon} description={`${photos.length} of ${limits.photos} photos on your visitor page`}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-text-secondary">{photos.length > 1 ? "Drag to reorder, or use the photo menu." : profile.portfolioFolders.length ? "Add photos from your portfolio events." : "Add a portfolio event to start your gallery."}</p>
      <Button type="button" size="sm" variant="outline" onClick={() => openPortfolio()}>Manage portfolio</Button>
    </div>
    <div className="grid grid-cols-2 gap-2 min-[385px]:grid-cols-3 sm:grid-cols-4" aria-label="Gallery photos">
      {photos.map((photo, index) => <div key={photo.key} onDragOver={event => { if (dragged && dragged !== photo.key) { event.preventDefault(); setOver(photo.key); } }} onDrop={event => {
        if (!dragged) return;
        event.preventDefault();
        const origin = photos.find(entry => entry.key === dragged);
        if (origin) move(origin, photo.key);
        setDragged(""); setOver("");
      }} className={cn("relative aspect-square min-w-0 overflow-hidden rounded-xl border border-border-subtle bg-background-subtle", over === photo.key && "ring-2 ring-inset ring-brand-primary", dragged === photo.key && "opacity-60")}>
        <div draggable={photos.length > 1} onDragStart={event => { event.dataTransfer.setData("text/plain", photo.key); event.dataTransfer.effectAllowed = "move"; setDragged(photo.key); }} onDragEnd={() => { setDragged(""); setOver(""); }} className={cn("relative size-full", photos.length > 1 && "cursor-grab active:cursor-grabbing")}>
          <Image src={photo.src} alt={photo.title || photo.eventTitle} draggable={false} fill unoptimized sizes="(max-width:640px) 30vw, 170px" className="pointer-events-none object-cover" />
          {photos.length > 1 && <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-md bg-white/95 p-1" aria-hidden="true"><GripVertical className="size-4" /></span>}
        </div>
        <button type="button" aria-label={`Remove gallery photo ${index + 1}`} onClick={() => setRemoving(photo)} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-white/95 text-text-primary shadow-sm hover:text-error focus-visible:outline-2 focus-visible:outline-brand-primary"><X className="size-4" aria-hidden="true" /></button>
        <div className="absolute bottom-1.5 right-1.5 rounded-lg bg-white/95"><ActionMenu label={`Actions for gallery photo ${index + 1}`} items={[
          ...(photos[index - 1] ? [{ label: "Move earlier", onSelect: () => move(photo, photos[index - 1].key) }] : []),
          ...(photos[index + 1] ? [{ label: "Move later", onSelect: () => move(photo, photos[index + 1].key) }] : []),
          { label: "Open portfolio event", onSelect: () => openPortfolio(photo.eventId) },
        ]} /></div>
      </div>)}
      {!atLimit && (profile.portfolioFolders.length ? <button type="button" onClick={() => setUploadTo("")} className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-default bg-background-subtle p-2 text-center text-xs font-semibold text-brand-primary hover:bg-[#edf5ed]"><Plus className="size-5" aria-hidden="true" />Add photos</button> : <PortfolioFolderDialog folders={[]} trigger={<button type="button" className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-default bg-background-subtle p-2 text-center text-xs font-semibold text-brand-primary hover:bg-[#edf5ed]"><Plus className="size-5" aria-hidden="true" />Add an event</button>} onCreate={folder => {
        const saved = update(current => ({ ...current, portfolioFolders: [...current.portfolioFolders, folder] }));
        if (saved) setUploadTo(folder.id);
        return saved;
      }} />)}
    </div>
    {atLimit && !profile.pro && <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-text-secondary"><p>Free includes 5 photos.</p><GoProLink>Go Pro for 15</GoProLink></div>}
    <p role="status" className="sr-only">{status}</p>
    {uploadTo !== undefined && <GalleryUpload profile={profile} initialEvent={uploadTo} update={update} close={() => setUploadTo(undefined)} />}
    <DeleteConfirmation open={Boolean(removing)} onOpenChange={open => { if (!open) setRemoving(undefined); }} title="Remove this photo?" description="This removes the photo from its portfolio event and your gallery." confirmLabel="Remove photo" onConfirm={() => {
      if (!removing) return false;
      return update(current => ({ ...current, galleryOrder: current.galleryOrder?.filter(key => key !== removing.key), portfolioFolders: current.portfolioFolders.map(folder => folder.id === removing.eventId ? removePortfolioPhoto(folder, removing.id) : folder) }));
    }} />
  </ProfileSection>;
}
