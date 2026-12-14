"use client";

import { useState } from "react";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { ImageIcon, Trash2 } from "@/components/ui/icons";
import { portfolioPhotos, profilePortfolioLimits, type PlannerProfile, type PortfolioFolder } from "@/lib/planner-profile-types";
import { ProfileSection, type ProfileUpdate } from "./profile-fields";
import { PortfolioFolderDialog } from "./portfolio-folder-dialog";
import { PortfolioFolderEditor } from "./portfolio-folder-editor";
import { GoProLink, ProMark } from "./pro-mark";
import { PortfolioEventCard } from "./public-profile-portfolio";

export function PortfolioFolders({ profile, update, initialEvent, editing }: { profile: PlannerProfile; update: ProfileUpdate; initialEvent?: string; editing?: boolean }) {
  const [selectedId, setSelectedId] = useState(initialEvent ?? "");
  const [removing, setRemoving] = useState<PortfolioFolder>();
  const folders = profile.portfolioFolders;
  const selected = folders.find(folder => folder.id === selectedId);
  const limits = profilePortfolioLimits(profile.pro);
  const photoCount = folders.reduce((total, folder) => total + portfolioPhotos(folder).length, 0);
  const limit = selected ? Math.max(0, limits.photos - photoCount + portfolioPhotos(selected).length) : 0;
  function patchFolder(change: (current: PortfolioFolder) => PortfolioFolder) {
    return update(current => ({ ...current, portfolioFolders: current.portfolioFolders.map(folder => folder.id === selectedId ? change(folder) : folder) }));
  }

  return <ProfileSection title="Portfolio" description={`${folders.length} of ${limits.events} events · ${photoCount} of ${limits.photos} photos`} icon={ImageIcon} action={<PortfolioFolderDialog folders={folders} disabled={folders.length >= limits.events} onCreate={folder => {
    const saved = update(current => ({ ...current, portfolioFolders: [...current.portfolioFolders, folder] }));
    if (saved) setSelectedId(folder.id);
    return saved;
  }} />}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f5f1fa] px-3.5 py-3">
      <p className="flex flex-wrap items-center gap-2 text-sm text-text-secondary"><ProMark />{profile.pro ? "Your plan includes 15 photos across up to 5 events." : "Free includes 5 photos. Pro gives you 15 across up to 5 events."}</p>
      {!profile.pro && <GoProLink />}
    </div>
    {selected ? <PortfolioFolderEditor key={selected.id} folder={selected} limit={limit} onChange={patchFolder} onBack={() => setSelectedId("")} /> : folders.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{folders.map(folder => <article key={folder.id} className="relative min-w-0">
      <PortfolioEventCard folder={folder} onOpen={() => setSelectedId(folder.id)} />
      <button type="button" onClick={() => setRemoving(folder)} aria-label={`Remove ${folder.title} from portfolio`} className="absolute right-2 top-2 z-10 rounded-lg bg-white p-2 text-text-secondary shadow-sm hover:text-error"><Trash2 className="size-4" /></button>
    </article>)}</div> : <div className="rounded-xl border border-dashed border-border-default bg-background-subtle p-8 text-center"><h3 className="text-sm font-semibold">Choose the work you want to show</h3><p className="mt-2 text-sm text-text-secondary">Add an event and upload your favourite photos.</p></div>}
    <DeleteConfirmation open={Boolean(removing)} onOpenChange={open => { if (!open) setRemoving(undefined); }} title="Remove this portfolio event?" description={editing ? "Save your profile to remove this event and its photos from the portfolio." : "This event and its photos will be removed from your portfolio."} onConfirm={() => update(current => ({ ...current, portfolioFolders: current.portfolioFolders.filter(folder => folder.id !== removing?.id) }))} />
  </ProfileSection>;
}
