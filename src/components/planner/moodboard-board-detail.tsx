"use client";

import { useId, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Download, EyeOff, Heart, ImagePlus, LayoutGrid, Link2, List, LoaderCircle, MessageSquareText, MoreHorizontal, PanelLeft, Pencil, Plus, Send, Trash2, UploadCloud, UsersRound, X } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { MoodboardActivity } from "./moodboard-activity";
import { MoodboardImage } from "./moodboard-image";
import { MoodboardAvatar, MoodboardPublication, moodboardDate } from "./moodboard-presentation";
import type { EventItem } from "@/lib/planner-events";
import { isMoodboardImageLiked, isMoodboardPublished, moodboardImageApproved, moodboardLikeCount, sortMoodboardPhotos, type MoodboardBoard, type MoodboardPhotoOrder } from "@/lib/planner-moodboards";
import { cn } from "@/lib/utils/cn";

const boardSortOptions = [
  { value: "recent", label: "Recently updated" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
] as const satisfies { value: MoodboardPhotoOrder; label: string }[];
const boardToolbarControl = "h-10 rounded-xl";
const boardToolbarAction = "gap-2 border border-border-default bg-surface px-2.5 text-sm font-medium text-text-primary hover:bg-surface-subtle";

type Props = {
  board: MoodboardBoard; items: EventItem[]; author: string; busy: string; lastViewedAt?: string; readOnly?: boolean;
  onLike: (photo: EventItem) => void; onNotThis: (photo: EventItem) => void; onApprove: (photo: EventItem) => void;
  onImageComment: (photo: EventItem) => void; onQuickComment: (photo: EventItem, body: string) => boolean; onPublish: () => void;
  onBack: () => void; onUpload: (files: File[]) => void; onLink: () => void;
  onEditItem: (item: EventItem) => void; onDeleteItem: (item: EventItem) => void;
  onView: (item: EventItem) => void; onComment: (body: string) => boolean;
  onExport: (order: MoodboardPhotoOrder) => void;
  actions: React.ComponentProps<typeof ActionMenu>["items"];
};

export function MoodboardBoardDetail({ board, items, author, busy, onBack, onUpload, onLink, onEditItem, onDeleteItem, onView, onComment, onExport, actions, onLike, onNotThis, onApprove, onImageComment, onQuickComment, onPublish, lastViewedAt, readOnly = false }: Props) {
  const [view, setView] = useState<"grid" | "review">("grid");
  const [tab, setTab] = useState("images");
  const [sort, setSort] = useState<MoodboardPhotoOrder>("recent");
  const [showActivity, setShowActivity] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [quickComments, setQuickComments] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const activityId = useId();
  const upload = useRef<HTMLInputElement>(null);
  const photos = items.filter(item => item.image), links = items.filter(item => !item.image);
  const activePhotos = photos.filter(photo => !photo.imageArchivedAt), archivedPhotos = photos.filter(photo => photo.imageArchivedAt);
  const activeTab = tab === "archived" && !archivedPhotos.length ? "images" : tab;
  const shownPhotos = sortMoodboardPhotos(activeTab === "archived" ? archivedPhotos : activePhotos, sort);
  const locked = readOnly || Boolean(board.archivedAt) || Boolean(busy);
  const full = photos.length >= 50, published = isMoodboardPublished(board);
  const owner = board.createdBy || (board.source === "client" ? "Client" : "Planner");

  function gridImage(photo: EventItem) {
    const liked = isMoodboardImageLiked(photo, author), approved = moodboardImageApproved(photo), likes = moodboardLikeCount(photo);
    const addedBy = photo.imageAddedBy || owner;
    return <article key={photo.id} className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-[#f3f2ee]" data-moodboard-grid-image={photo.id}>
      <button type="button" aria-label={`View image: ${photo.title}`} onClick={() => onView(photo)} className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"><MoodboardImage source={photo.image} alt={photo.title} natural sizes="(min-width: 1600px) 300px, (min-width: 640px) 35vw, 100vw" /></button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5"><MoodboardAvatar name={addedBy} className="size-7 border-2 border-white text-sm" /></span>
      <span className="pointer-events-none absolute left-1/2 top-1/2 max-w-[90%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white/95 px-3 py-1.5 text-sm text-[#292b32] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">Added by {addedBy}{photo.imageAddedAt ? ` · ${moodboardDate(photo.imageAddedAt)}` : ""}</span>
      {approved && <span className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#eaf9ee] px-2 py-1 text-sm font-semibold text-[#286743]"><Check className="size-3" />Approved · Decision recorded</span>}
      {!approved && photo.designApproval && <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-[#fff7df] px-2 py-1 text-sm text-[#86662e]">{photo.designApproval.state === "awaiting-planner" ? "Change requested" : "Awaiting client"}</span>}
      <button type="button" aria-label={`Approve image: ${photo.title}`} onClick={() => onApprove(photo)} disabled={locked || Boolean(photo.imageArchivedAt)} className="absolute right-2 top-2 inline-flex min-h-8 items-center gap-1 rounded-full bg-white/95 px-2.5 text-sm font-semibold text-[#4f46ef] opacity-100 shadow-sm transition-opacity disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"><Check className="size-3" />{approved ? "Decision" : "Approve"}</button>
      <div className="absolute bottom-2 right-2 flex items-center gap-1 text-white"><button type="button" aria-label={`Comment on image: ${photo.title}`} onClick={() => onImageComment(photo)} className={cn("inline-flex min-h-8 items-center gap-1 rounded-full px-1.5 text-sm transition-opacity hover:bg-white/15", !photo.comments?.length && "sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100")}><MessageSquareText className="size-3.5" />{photo.comments?.length || ""}</button><button type="button" disabled={locked || Boolean(photo.imageArchivedAt)} aria-label={`${liked ? "Unlike" : "Like"} image: ${photo.title}`} aria-pressed={liked} onClick={() => onLike(photo)} className="inline-flex min-h-8 items-center gap-1 rounded-full px-1.5 text-sm hover:bg-white/15 disabled:opacity-40"><Heart className="size-3.5" weight={likes ? "fill" : "regular"} />{likes || ""}</button></div>
    </article>;
  }

  function reviewImage(photo: EventItem) {
    const liked = isMoodboardImageLiked(photo, author), approved = moodboardImageApproved(photo), notThis = photo.imageFeedback === "not-this", likes = moodboardLikeCount(photo);
    return <article key={photo.id} data-moodboard-review-image={photo.id} className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-x-4 gap-y-4 border-b border-[#e2e4eb] p-4 last:border-b-0 sm:grid-cols-[96px_minmax(0,1fr)] sm:p-5 xl:grid-cols-[96px_minmax(0,1fr)_310px] 2xl:grid-cols-[104px_minmax(0,1fr)_350px]">
      <button type="button" aria-label={`View image: ${photo.title}`} onClick={() => onView(photo)} className="relative aspect-square overflow-hidden rounded-xl bg-[#f5f4f0] focus-visible:outline-2 focus-visible:outline-brand-primary"><MoodboardImage source={photo.image} alt={photo.title} sizes="104px" /></button>
      <div className="min-w-0"><button type="button" onClick={() => onView(photo)} className="block text-left text-sm font-medium tracking-tight text-[#272b34] sm:text-base">{photo.title}</button><div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#7c8599]"><MoodboardAvatar name={photo.imageAddedBy || owner} className="size-6 text-sm" /><span>{photo.imageAddedBy || owner}{photo.imageAddedAt ? ` · ${moodboardDate(photo.imageAddedAt)}` : ""}</span></div>{Boolean(photo.comments?.length) && <button type="button" onClick={() => onImageComment(photo)} className="mt-1 min-h-7 text-sm text-text-tertiary hover:text-brand-primary">{photo.comments!.length} {photo.comments!.length === 1 ? "comment" : "comments"}</button>}</div>
      <div className="col-span-2 min-w-0 xl:col-span-1"><div className="flex flex-wrap items-center gap-2 xl:justify-end"><button type="button" disabled={locked || Boolean(photo.imageArchivedAt)} aria-label={`${liked ? "Unlike" : "Like"} image: ${photo.title}`} aria-pressed={liked} onClick={() => onLike(photo)} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm disabled:opacity-40", liked ? "border-[#f3d4ae] text-[#e89512]" : "border-[#e2e4eb] text-[#7d879c]")}><Heart className="size-3.5" weight={liked ? "fill" : "regular"} />Like{likes ? ` ${likes}` : ""}</button><button type="button" aria-label={`Not this image: ${photo.title}`} aria-pressed={notThis} disabled={locked || Boolean(photo.imageArchivedAt)} onClick={() => onNotThis(photo)} className={cn("inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-sm disabled:opacity-40", notThis ? "border-[#e6c8c1] bg-[#fff6f2] text-[#b07867]" : "border-[#e2e4eb] text-[#7d879c]")}><X className="size-3.5" />Not this{notThis ? " 1" : ""}</button><button type="button" aria-label={`Approve image: ${photo.title}`} disabled={locked || Boolean(photo.imageArchivedAt)} onClick={() => onApprove(photo)} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-white shadow-sm disabled:opacity-40", approved ? "bg-[#438067]" : "bg-[#5044ef] hover:bg-[#4437dc]")}><Check className="size-3.5" />{approved ? "Approved" : photo.designApproval ? "Review" : "Approve"}</button></div>
        <form aria-label={`Quick comment on ${photo.title}`} className="mt-2.5 flex items-center gap-2" onSubmit={event => { event.preventDefault(); const body = quickComments[photo.id]?.trim(); if (!body || locked || photo.imageArchivedAt) return; if (onQuickComment(photo, body)) { setQuickComments(current => ({ ...current, [photo.id]: "" })); setCommentErrors(current => ({ ...current, [photo.id]: "" })); } else setCommentErrors(current => ({ ...current, [photo.id]: "Your comment couldn’t be saved. Please try again." })); }}>
          <input aria-label={`Quick comment on ${photo.title}`} value={quickComments[photo.id] || ""} onChange={event => setQuickComments(current => ({ ...current, [photo.id]: event.target.value }))} disabled={locked || Boolean(photo.imageArchivedAt)} maxLength={2000} placeholder="Quick comment" className="h-10 min-w-0 flex-1 rounded-xl border border-[#e2e4eb] bg-[#f7f7f9] px-3 text-sm text-[#303642] outline-none placeholder:text-[#858da0] focus:border-[#a9a3f8] focus:ring-2 focus:ring-[#5044ef]/10 disabled:opacity-40" /><button type="submit" aria-label={`Send comment on ${photo.title}`} disabled={locked || Boolean(photo.imageArchivedAt) || !quickComments[photo.id]?.trim()} className="flex size-9 shrink-0 items-center justify-center text-[#77818a] hover:text-brand-primary disabled:opacity-35"><Send className="size-5" /></button>
        </form>{commentErrors[photo.id] && <p role="alert" className="mt-1.5 text-sm text-error">{commentErrors[photo.id]}</p>}
      </div>
    </article>;
  }

  const sharingLabel = published ? "Stop sharing" : "Share with client";
  const boardMenu = [...(board.source === "planner" ? [{ label: sharingLabel, icon: published ? <EyeOff /> : <UsersRound />, disabled: locked, onSelect: onPublish }] : []), { label: "Export", icon: <Download />, disabled: Boolean(board.archivedAt) || Boolean(busy), onSelect: () => onExport(sort) }, ...(actions || [])];
  return <div className="space-y-5">
    <button type="button" disabled={Boolean(busy)} onClick={onBack} className="inline-flex min-h-9 items-center gap-1.5 text-sm text-[#7d879c] hover:text-brand-primary disabled:opacity-40"><ArrowLeft className="size-3.5" />All boards</button>
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2.5"><h2 className="break-words text-xl font-semibold tracking-tight text-[#20242b]">{board.title}</h2><MoodboardAvatar name={owner} /><MoodboardPublication published={published} archived={Boolean(board.archivedAt)} /></div><p className="mt-2 text-sm text-[#7d879c]">{photos.length} of 50 items{board.description ? ` · ${board.description}` : ""}</p></div>
      <div className="flex flex-wrap items-center gap-2" aria-label="Board controls">
        <div role="group" aria-label="Mood board view" className={cn(boardToolbarControl, "inline-flex border border-border-default bg-surface p-0.5")}>
          {([{ id: "grid", label: "Grid", icon: LayoutGrid }, { id: "review", label: "Review", icon: List }] as const).map(option => <button type="button" key={option.id} aria-pressed={view === option.id} onClick={() => { setView(option.id); setShowActivity(option.id === "grid"); }} className={cn("inline-flex items-center gap-1.5 rounded-[9px] px-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-primary", view === option.id ? "bg-surface-selected text-brand-primary" : "text-text-secondary hover:bg-surface-subtle")}><option.icon className="size-4" aria-hidden="true" />{option.label}</button>)}
        </div>
        <Select ariaLabel="Sort moodboard images" value={sort} options={boardSortOptions} onValueChange={value => setSort(value as MoodboardPhotoOrder)} className={cn(boardToolbarControl, "w-auto min-w-40 bg-surface px-3 text-sm [&_svg]:transition-transform data-[state=open]:[&_svg]:rotate-180")} />
        <button type="button" aria-label={showActivity ? "Hide board activity" : "Show board activity"} aria-expanded={showActivity} aria-controls={showActivity ? activityId : undefined} onClick={() => setShowActivity(value => !value)} className={cn(boardToolbarControl, boardToolbarAction, "inline-flex items-center focus-visible:outline-2 focus-visible:outline-brand-primary", showActivity && "border-brand-primary/25 bg-surface-selected text-brand-primary")}>
          <PanelLeft className="size-4 -scale-x-100" aria-hidden="true" />Activity
          {showActivity ? <ChevronRight className="hidden size-3 xl:block" aria-hidden="true" /> : <ChevronLeft className="hidden size-3 xl:block" aria-hidden="true" />}
          <ChevronDown className={cn("size-3 xl:hidden", showActivity && "rotate-180")} aria-hidden="true" />
        </button>
        <ActionMenu label={`Actions for ${board.title}`} items={boardMenu} triggerContent={<><MoreHorizontal className="size-5" weight="bold" aria-hidden="true" />More</>} triggerClassName={cn(boardToolbarControl, boardToolbarAction, "w-auto aria-expanded:bg-surface-selected")} />
        {board.source === "planner" && !published && !board.archivedAt && <Button type="button" size="sm" variant="outline" className={boardToolbarControl} disabled={locked} onClick={onPublish}>{sharingLabel}</Button>}
        <ActionMenu label="Add board content" triggerContent={<><Plus className="size-4" aria-hidden="true" />Add<ChevronDown className="size-3" aria-hidden="true" /></>} triggerClassName={cn(boardToolbarControl, "w-auto gap-1.5 bg-brand-primary px-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary-hover")} items={[{ label: busy ? "Uploading…" : full ? "50 images added" : "Upload images", icon: <UploadCloud className="size-4" />, disabled: locked || full, onSelect: () => upload.current?.click() }, { label: "Add inspiration link", icon: <Link2 className="size-4" />, disabled: locked, onSelect: onLink }]} />
      </div>
    </header>
    {board.archivedAt && <p className="rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm leading-5 text-text-secondary">This board is archived and read-only. Restore it from the board menu to add images or continue the conversation.</p>}
    <input ref={upload} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={locked || full} className="sr-only" aria-label="Upload moodboard images" onChange={event => { const files = Array.from(event.target.files || []); event.target.value = ""; if (files.length) onUpload(files); }} />
    <div className={cn("grid items-start gap-5", showActivity && "xl:grid-cols-[minmax(0,1fr)_18rem] 2xl:grid-cols-[minmax(0,1fr)_20rem]")}>
      <section aria-label="Board inspiration" className="min-w-0">
        {(links.length > 0 || archivedPhotos.length > 0) && <div role="group" aria-label="Board content" className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-border-subtle bg-[#f2f4f3] p-1">{[{ id: "images", label: "Images", count: activePhotos.length }, ...(links.length ? [{ id: "links", label: "Saved links", count: links.length }] : []), ...(archivedPhotos.length ? [{ id: "archived", label: "Archived", count: archivedPhotos.length }] : [])].map(entry => <button type="button" key={entry.id} aria-pressed={activeTab === entry.id} onClick={() => setTab(entry.id)} className={cn("flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm", activeTab === entry.id ? "border-[#dce5df] bg-white text-brand-primary shadow-sm" : "border-transparent text-text-tertiary")}>{entry.label}<span>{entry.count}</span></button>)}</div>}
        {activeTab === "links" ? <div className="space-y-3">{links.map(item => <article key={item.id} className="flex items-center gap-3 rounded-xl border border-border-subtle bg-white p-4"><Link2 className="size-5 shrink-0 text-text-tertiary" /><div className="min-w-0 flex-1"><a href={item.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-primary hover:underline">{item.title}</a><p className="mt-1 truncate text-sm text-text-tertiary">{item.url}</p></div><ActionMenu label={`Actions for link ${item.title}`} items={[{ label: "Edit link", icon: <Pencil />, disabled: locked, onSelect: () => onEditItem(item) }, { label: "Delete link", icon: <Trash2 />, destructive: true, disabled: locked, onSelect: () => onDeleteItem(item) }]} /></article>)}</div> : <div onDragOver={event => { if (!locked && !full && Array.from(event.dataTransfer.types).includes("Files")) { event.preventDefault(); setDragging(true); } }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }} onDrop={event => { event.preventDefault(); setDragging(false); if (!locked && !full) onUpload(Array.from(event.dataTransfer.files)); }} className={cn("rounded-2xl", dragging && "ring-2 ring-brand-primary ring-offset-4")}>
          {busy && <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm text-text-secondary"><LoaderCircle className="size-4 animate-spin" />{busy}</p>}
          {shownPhotos.length ? view === "grid" ? <div data-moodboard-masonry className={cn("columns-1 gap-4 sm:columns-2", showActivity ? "2xl:columns-3 min-[1900px]:columns-4" : "xl:columns-3 2xl:columns-4")}>{shownPhotos.map(gridImage)}</div> : <div aria-label="Moodboard review list" className="overflow-hidden rounded-2xl border border-[#e1e4eb] bg-white">{shownPhotos.map(reviewImage)}</div> : <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9ddd6] bg-white px-6 py-10 text-center"><ImagePlus className="size-9 text-[#a29c8f]" /><h3 className="mt-4 text-base font-semibold">{photos.length ? "Your images are archived" : "Make the vision visible"}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">{photos.length ? "Restore an image to bring it back into this board’s visual plan." : "Drop venue photos, colour palettes or the little details you love here."}</p><Button type="button" size="sm" variant="outline" className="mt-4" disabled={photos.length ? false : locked} onClick={() => photos.length ? setTab("archived") : upload.current?.click()}>{photos.length ? "View archived images" : "Choose images"}</Button></div>}
        </div>}
      </section>
      {showActivity && <aside id={activityId} className="min-w-0 xl:sticky xl:top-24"><MoodboardActivity board={board} items={items} author={author} lastViewedAt={lastViewedAt} readOnly={readOnly} onImage={id => { const photo = photos.find(photo => photo.id === id); if (photo) onView(photo); }} onComment={onComment} /></aside>}
    </div>
  </div>;
}
