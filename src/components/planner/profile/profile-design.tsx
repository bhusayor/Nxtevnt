"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Check, ImageIcon, LayoutGrid, PanelLeft, Camera } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { deleteBudgetAttachments, saveBudgetAttachments } from "@/lib/budget-attachments";
import type { PlannerProfile, ProfileDesign } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { ProfileImageUpload, ProfileSection, type ProfileUpdate } from "./profile-fields";
import { profileVideoDuration } from "./profile-cover-video";
import { ProfileGallery } from "./profile-gallery";
import { GoProLink, ProMark } from "./pro-mark";
import { PublicProfileContent } from "./public-profile-page";

const designs = [
  { id: "standard", title: "Standard", icon: ImageIcon, description: "An introduction, selected work and services." },
  { id: "scroll", title: "Scroll", icon: PanelLeft, description: "An immersive cover and a continuous, photo-led page." },
  { id: "tabbed", title: "Tabbed", icon: LayoutGrid, description: "A compact cover and quick access to work, services and reviews." },
] as const;

export function ProfileDesignPanel({ profile, previewProfile, verified, update, updateGallery, openPortfolio, toolbar }: { profile: PlannerProfile; previewProfile: PlannerProfile; verified: boolean; update: ProfileUpdate; updateGallery: ProfileUpdate; openPortfolio: (id?: string) => void; toolbar: ReactNode }) {
  const published = profile.pro ? profile.design ?? "standard" : "standard";
  const [selection, setSelection] = useState<ProfileDesign>();
  const chosen = selection ?? published;
  const choice = designs.find(design => design.id === chosen) ?? designs[0];
  const previewOnly = chosen !== "standard" && !profile.pro;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [sections, setSections] = useState({ design: true, cover: true, gallery: true });
  const picker = useRef<HTMLInputElement>(null);
  const expanded = sections.design && sections.cover && sections.gallery;
  const disclosure = (section: keyof typeof sections) => ({ open: sections[section], toggle: () => setSections(current => ({ ...current, [section]: !current[section] })) });
  function useDesign() {
    if (previewOnly) return;
    if (update({ design: chosen })) setSelection(undefined);
    else setProblem("The design couldn’t be saved. Try again.");
  }
  async function upload(file?: File) {
    if (!profile.pro || !file || busy) return;
    setBusy(true); setProblem("");
    let uploadedId = "";
    try {
      if (!["video/mp4", "video/webm"].includes(file.type) || !file.size || file.size > 25 * 1024 * 1024) throw Error("Choose an MP4 or WebM video up to 25 MB.");
      const duration = await profileVideoDuration(file);
      if (!Number.isFinite(duration) || duration <= 0 || duration > 15) throw Error("Choose a video that is 15 seconds or shorter.");
      const video = { id: `profile-cover-video:${crypto.randomUUID()}`, type: file.type, size: file.size, name: file.name };
      await saveBudgetAttachments([{ attachment: video, file }]);
      uploadedId = video.id;
      if (!update(current => {
        if (!current.pro) throw Error("Background video requires Pro.");
        return { ...current, backgroundVideo: video };
      })) throw Error("The video couldn’t be saved. Try again.");
    } catch (error) {
      if (uploadedId) void deleteBudgetAttachments([uploadedId]).catch(() => {});
      setProblem(error instanceof Error ? error.message : "The video couldn’t be uploaded.");
    } finally {
      setBusy(false);
      if (picker.current) picker.current.value = "";
    }
  }

  return <section aria-label="Profile appearance" className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(285px,350px)]">
    <div className="contents min-w-0 lg:block lg:space-y-5">
      <div className="order-0">{toolbar}<div className="mt-2 flex justify-end"><Button type="button" variant="ghost" size="sm" onClick={() => setSections({ design: !expanded, cover: !expanded, gallery: !expanded })}>{expanded ? "Collapse all" : "Expand all"}</Button></div></div>
      <ProfileSection title="Page design" className="order-1 @container" description={choice.title} disclosure={disclosure("design")} icon={LayoutGrid}>
        <div className="grid gap-2 @xl:grid-cols-3" aria-label="Available page designs">{designs.map(design => {
          const Icon = design.icon;
          return <button key={design.id} type="button" aria-pressed={chosen === design.id} onClick={() => { setSelection(design.id); setProblem(""); }} className={cn("relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors @xl:flex-col", chosen === design.id ? "border-[#8ca991] bg-[#edf5ed]" : "border-border-subtle bg-white hover:bg-background-subtle")}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-primary"><Icon className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2 text-sm font-semibold">{design.title}{design.id !== "standard" && <ProMark />}{design.id === published && <span className="text-xs font-medium text-brand-primary">Live</span>}</span><span className="mt-1 block text-xs leading-5 text-text-secondary">{design.description}</span>{chosen === design.id && previewOnly && <span className="mt-1 block text-xs font-semibold text-[#5d4c87]">Previewing only</span>}</span>
            {chosen === design.id && <Check className="size-4 shrink-0 text-brand-primary @xl:absolute @xl:right-3 @xl:top-3" />}
          </button>;
        })}</div>
        {!profile.pro ? <GoProLink className="mt-4" /> : chosen !== published && <Button type="button" size="sm" className="mt-4" onClick={useDesign}>Use this design</Button>}
      </ProfileSection>
      <ProfileSection title="Top of page" className="order-3" description="Cover photo and background video" disclosure={disclosure("cover")} icon={ImageIcon}>
        <h3 className="mb-2 text-sm font-semibold">Cover photo</h3>
        <div className="flex flex-wrap items-center gap-3">{profile.banner && <div className="relative h-16 w-24 overflow-hidden rounded-lg"><Image src={profile.banner} alt="Cover photo" fill unoptimized sizes="96px" className="object-cover" /></div>}<ProfileImageUpload label="Change cover photo" onUpload={banner => { if (!update({ banner })) setProblem("The cover photo couldn’t be saved."); }} onError={setProblem} /></div>
        <div className="mt-5 border-t border-border-subtle pt-4"><div className="flex items-center gap-2"><Camera className="size-4" /><h3 className="text-sm font-semibold">Background video</h3><ProMark /></div><p className="mt-1 max-w-sm text-xs leading-5 text-text-secondary">Up to 15 seconds, muted and looping. Your cover photo shows when video is unavailable.</p>
        {profile.pro ? <div className="mt-3 flex flex-wrap items-center gap-2">
          <input ref={picker} type="file" accept="video/mp4,video/webm" className="sr-only" aria-label="Choose background video" disabled={busy} onChange={e => void upload(e.target.files?.[0])} />
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => picker.current?.click()}>{busy ? "Checking video…" : profile.backgroundVideo ? "Replace video" : "Add video"}</Button>
          {profile.backgroundVideo && <><span className="max-w-full truncate text-xs text-text-secondary">{profile.backgroundVideo.name}</span><Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => { if (!update({ backgroundVideo: null })) setProblem("The video couldn’t be removed."); }}>Remove video</Button></>}
        </div> : <GoProLink className="mt-3">Go Pro to add a video</GoProLink>}</div>
        {problem && <p role="alert" className="mt-3 text-xs text-error">{problem}</p>}
      </ProfileSection>
      <ProfileGallery profile={previewProfile} update={updateGallery} openPortfolio={openPortfolio} disclosure={disclosure("gallery")} />
    </div>
    <aside className="order-2 lg:order-none lg:sticky lg:top-5" aria-label="Live phone preview">
      <p className="mb-3 text-center text-xs font-semibold text-text-secondary">What clients see · {choice.title}{previewOnly ? " preview" : ""}</p>
      <div className="relative mx-auto max-w-[350px] rounded-[2.45rem] border border-[#344e43] bg-[#1b3027] p-2.5 shadow-[0_18px_42px_-22px_#1c3228]">
        <div className="pointer-events-none absolute left-1/2 top-4 z-10 h-4 w-22 -translate-x-1/2 rounded-full bg-[#1b3027]" />
        <div className="h-[min(620px,75dvh)] min-h-70 overflow-y-auto overflow-x-hidden rounded-[1.95rem] bg-white pt-8" tabIndex={0} aria-label={`${choice.title} visitor page`}>
          <PublicProfileContent key={chosen} profile={{ ...previewProfile, banner: profile.banner, backgroundVideo: profile.backgroundVideo }} verified={verified} design={chosen} embedded />
        </div>
      </div>
    </aside>
  </section>;
}
