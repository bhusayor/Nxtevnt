"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, Trash2, UploadCloud } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { prepareEventImage } from "@/lib/event-images";
import { portfolioPhotos, removePortfolioPhoto, type PortfolioFolder, type ProfilePhoto } from "@/lib/planner-profile-types";
import { Input } from "@/components/ui/input";

export function PortfolioFolderEditor({ folder, limit, onChange, onBack }: { folder: PortfolioFolder; limit: number; onChange: (change: (current: PortfolioFolder) => PortfolioFolder) => boolean; onBack: () => void }) {
  const replacement = useRef<HTMLInputElement>(null);
  const replacing = useRef<string>(null);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const photos = portfolioPhotos(folder);

  async function upload(files: File[], replaceId?: string) {
    if (!files.length || busy) return;
    if (!replaceId && photos.length + files.length > limit) { setError(`This event has room for ${Math.max(0, limit - photos.length)} more photos.`); return; }
    setBusy(true); setError("");
    try {
      const additions: ProfilePhoto[] = [];
      for (const file of files) additions.push({ id: crypto.randomUUID(), src: await prepareEventImage(file, 180_000), title: "" });
      const saved = onChange(current => {
        const existing = portfolioPhotos(current);
        if (replaceId) {
          const previous = existing.find(photo => photo.id === replaceId);
          if (!previous) throw Error("This photo was already removed.");
          const [photo] = additions;
          return { ...current, photos: existing.map(item => item.id === replaceId ? { ...photo, id: item.id } : item), cover: current.cover === previous.src ? photo.src : current.cover };
        }
        const next = [...existing, ...additions];
        return { ...current, photos: next, cover: current.cover || next[0].src };
      });
      if (!saved) setError("These photos couldn’t be saved. Try again.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "These photos couldn’t be uploaded."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; if (replacement.current) replacement.current.value = ""; }
  }

  function remove(id: string) {
    onChange(current => removePortfolioPhoto(current, id));
  }

  function saveText(field: "title" | "city" | "type" | "year" | "description", value: string) {
    const text = value.trim();
    if (field === "title" && !text) { setError("Give this event a name."); return false; }
    if (field === "year" && text && !/^\d{4}$/.test(text)) { setError("Enter a four-digit year."); return false; }
    if (text === (folder[field] ?? "")) return true;
    setError("");
    return onChange(current => ({ ...current, [field]: text }));
  }

  return <div aria-busy={busy} className="space-y-5">
    <Button size="sm" type="button" variant="ghost" disabled={busy} leadingIcon={<ArrowLeft className="size-4" />} onClick={onBack}>All portfolio events</Button>
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label="Event name" defaultValue={folder.title} maxLength={100} onBlur={e => { if (!saveText("title", e.target.value)) e.target.value = folder.title; }} />
      <Input label="City" defaultValue={folder.city ?? ""} maxLength={100} onBlur={e => saveText("city", e.target.value)} />
      <Input label="Event type" defaultValue={folder.type ?? ""} maxLength={65} onBlur={e => saveText("type", e.target.value)} />
      <Input label="Year" defaultValue={folder.year ?? ""} maxLength={4} inputMode="numeric" onBlur={e => { if (!saveText("year", e.target.value)) e.target.value = folder.year ?? ""; }} />
    </div>
    <Input label="Short caption" defaultValue={folder.description} maxLength={180} onBlur={e => saveText("description", e.target.value)} />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map(photo => <div key={photo.id} className="min-w-0 overflow-hidden rounded-xl border border-border-subtle">
      <div className="relative aspect-square"><Image fill unoptimized sizes="(min-width:640px) 30vw, 50vw" src={photo.src} alt={photo.title || folder.title} className="object-cover" /></div>
      <div className="flex flex-wrap items-center justify-between gap-1 p-2">
        {folder.cover === photo.src ? <span className="text-xs font-medium text-brand-primary">Cover photo</span> : <Button type="button" variant="ghost" size="sm" onClick={() => onChange(current => ({ ...current, photos: portfolioPhotos(current), cover: photo.src }))}>Make cover</Button>}
        <Button type="button" variant="ghost" size="sm" disabled={busy} aria-label={`Replace photo ${photos.indexOf(photo) + 1}`} onClick={() => { replacing.current = photo.id; replacement.current?.click(); }}>Replace</Button>
        <button type="button" disabled={busy} aria-label={`Remove photo ${photos.indexOf(photo) + 1}`} className="rounded-md p-2 text-error hover:bg-error-soft" onClick={() => remove(photo.id)}><Trash2 className="size-4" /></button>
      </div>
    </div>)}</div>
    <input ref={replacement} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose replacement portfolio photo" className="sr-only" disabled={busy} onChange={e => { if (replacing.current) void upload(Array.from(e.target.files ?? []), replacing.current); }} />
    <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Choose portfolio photos" className="sr-only" disabled={busy || photos.length >= limit} onChange={e => void upload(Array.from(e.target.files ?? []))} />
    <button type="button" disabled={busy || photos.length >= limit} onClick={() => input.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void upload(Array.from(e.dataTransfer.files)); }} className="flex min-h-24 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-default bg-background-subtle p-3 text-sm font-semibold text-brand-primary disabled:opacity-60"><UploadCloud className="size-5" />{busy ? "Preparing photos…" : photos.length >= limit ? "Photo limit reached" : "Upload or drop photos"}</button>
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
  </div>;
}
