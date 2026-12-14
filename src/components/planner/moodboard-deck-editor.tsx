"use client";

import { useRef, useState, type DragEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronLeft, ChevronRight, Copy, Download, Eye, GripVertical, ImageIcon, Plus, RotateCcw, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { isMoodboardImageLiked, eventMoodboards } from "@/lib/planner-moodboards";
import { emptyPresentationPage, isPresentationImageApproved, layoutSlots, placePresentationImage, presentationImages, presentationLayouts, reorderPresentationPages, setPresentationLayout, type MoodboardPresentation, type PresentationImage, type PresentationLayout, type PresentationPage } from "@/lib/moodboard-presentations";
import { presentationScene, type PresentationContext } from "@/lib/moodboard-presentation-pages";
import { MoodboardImage } from "./moodboard-image";
import { DeckCanvas, presentationDragType } from "./moodboard-deck-canvas";
import { DeckDialog, PresentationExport } from "./moodboard-deck-dialogs";
import { usePresentationPageDrag } from "./use-presentation-page-drag";

type Props = PresentationContext & { deck: MoodboardPresentation; onSave: (deck: MoodboardPresentation, version: string) => boolean; onClose: () => void };

const optionLabels = {
  approved: "Show Approved marks",
  contributor: "Show who added each image",
  comments: "Use the top comment as the caption",
  branding: "Logo and business name in the footer",
  numbers: "Page numbers",
} as const;

const toolbarButton = "grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-background-subtle hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-primary disabled:opacity-30";

function PageLayouts({ value, onChange }: { value: PresentationLayout; onChange: (layout: PresentationLayout) => void }) {
  return <fieldset className="min-w-0">
    <legend className="mb-2 text-xs font-semibold text-text-secondary">Page layout</legend>
    <div className="grid grid-cols-3 gap-1.5 min-[450px]:grid-cols-5 sm:gap-2">
      {presentationLayouts.map(layout => {
        const label = layout === "notes" ? "Image + notes" : layout === 1 ? "1 image" : `${layout} images`;
        return <button key={layout} type="button" aria-pressed={value === layout} onClick={() => onChange(layout)} className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-border-default bg-surface px-1 py-2 text-center text-xs font-medium leading-4 text-text-secondary hover:border-brand-primary/35 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-brand-primary aria-pressed:border-brand-primary/55 aria-pressed:bg-surface-selected aria-pressed:text-brand-primary">
          <span aria-hidden="true" className="flex h-8 w-14 flex-col gap-0.5 rounded-md border border-current/35 p-1">
            <span className="h-0.5 w-3 rounded bg-current opacity-40" />
            <span className="flex min-h-0 flex-1 gap-0.5">
              {Array.from({ length: layoutSlots(layout) }, (_, slot) => <span key={slot} className="flex-1 rounded-[2px] bg-current opacity-25 group-aria-pressed:opacity-55" />)}
              {layout === "notes" && <span className="flex w-2/5 flex-col justify-center gap-0.5 px-0.5">
                <span className="h-px bg-current opacity-50" /><span className="h-px bg-current opacity-50" /><span className="h-px w-2/3 bg-current opacity-50" />
              </span>}
            </span>
          </span>
          <span>{label}</span>
        </button>;
      })}
    </div>
  </fieldset>;
}

export function MoodboardDeckEditor({ deck, event, brand, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(deck);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [pageId, setPageId] = useState<string | null>(null);
  const [boardFilter, setBoardFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [targetSlot, setTargetSlot] = useState<number | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [deletePage, setDeletePage] = useState(false);
  const [feedback, setFeedback] = useState("");
  const libraryHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(typeof document !== "undefined" ? document.activeElement as HTMLElement : null);
  const { list: pageRail, drop: pageDrop, handle: pageHandle, cancel: cancelPageDrag } = usePresentationPageDrag(movePage);

  const context = { event, brand };
  const page = draft.pages.find(entry => entry.id === pageId);
  const index = page ? draft.pages.indexOf(page) + 1 : 0;
  const allImages = presentationImages(event, draft.boardIds);
  const images = new Map(allImages.map(photo => [photo.id, photo]));
  const placement = page?.slots[selectedSlot];
  const selectedPhoto = placement && images.get(placement.photoId);
  const unplaced = page?.unplaced.filter(item => images.has(item.photoId)) ?? [];
  const destinations = draft.pages.flatMap((entry, at) => entry.id === pageId ? [] : [{ value: entry.id, label: `Page ${at + 2} · ${entry.title.trim() || "Untitled page"}` }]);
  const availableBoards = eventMoodboards(event).filter(board => !board.archivedAt);
  const boardImages = allImages.filter(photo => boardFilter === "all" || photo.presentationBoardId === boardFilter);
  const sections = [...new Set(boardImages.map(photo => photo.section))];
  const visibleImages = boardImages.filter(photo => (sectionFilter === "all" || photo.section === sectionFilter)
    && (statusFilter === "all" || statusFilter === "approved" && isPresentationImageApproved(photo) || statusFilter === "liked" && isMoodboardImageLiked(photo) || statusFilter === "pinned" && photo.imagePinned));
  const pageLabel = (entry: PresentationPage) => entry.title.trim() || `Page ${draft.pages.indexOf(entry) + 2}`;

  function change(update: (current: MoodboardPresentation) => MoodboardPresentation) {
    setDraft(update);
    setDirty(true);
    setError("");
  }
  function selectPage(id: string | null) {
    setPageId(id);
    setSelectedSlot(0);
    setTargetSlot(null);
    setFeedback("");
  }
  function changePage(update: (entry: PresentationPage) => PresentationPage) {
    change(current => ({ ...current, pages: current.pages.map(entry => entry.id === pageId ? update(entry) : entry) }));
  }
  function saveDraft() {
    const title = draft.title.trim();
    if (!title) { setError("Enter a name for this presentation before saving."); return false; }
    if (!dirty) return true;
    const next = { ...draft, title, recipient: draft.recipient.trim(), updatedAt: new Date().toISOString() };
    if (deck.updatedAt !== draft.updatedAt) {
      setError("This presentation changed in another tab. Reopen it to load those changes.");
      return false;
    }
    if (!onSave(next, draft.updatedAt)) { setError("Your changes couldn’t be saved. Please try again."); return false; }
    setDraft(next);
    setDirty(false);
    return true;
  }
  function close() {
    if (preview !== null) { dismissPreview(); return; }
    if (saveDraft()) onClose();
  }
  function addPage() {
    const added = emptyPresentationPage(crypto.randomUUID());
    change(current => ({ ...current, pages: [...current.pages, added] }));
    selectPage(added.id);
  }
  function duplicatePage() {
    if (!page) return;
    const copy = { ...page, title: `${page.title || "Page"} copy`.slice(0, 90), id: crypto.randomUUID() };
    change(current => ({ ...current, pages: [...current.pages.slice(0, index), copy, ...current.pages.slice(index)] }));
    selectPage(copy.id);
  }
  function movePage(id: string, destination: number) {
    const pages = reorderPresentationPages(draft.pages, id, destination);
    if (pages === draft.pages) return;
    change(current => ({ ...current, pages: reorderPresentationPages(current.pages, id, destination) }));
    setFeedback(`Moved to page ${destination + 2}.`);
  }
  function removePage() {
    change(current => ({ ...current, pages: current.pages.filter(entry => entry.id !== pageId) }));
    selectPage(draft.pages[index - 2]?.id || null);
    setDeletePage(false);
  }
  function chooseImage(slot: number) {
    setSelectedSlot(slot);
    setTargetSlot(slot);
    setFeedback("");
    libraryHeading.current?.focus();
  }
  function selectSlot(slot: number) {
    const item = page?.slots[slot];
    setSelectedSlot(slot);
    setTargetSlot(item && images.has(item.photoId) ? null : slot);
    setFeedback("");
  }
  function changeLayout(layout: PresentationLayout) {
    if (layout === page?.layout) return;
    setSelectedSlot(slot => Math.min(slot, layoutSlots(layout) - 1));
    setTargetSlot(null);
    setFeedback("");
    changePage(entry => setPresentationLayout(entry, layout));
  }
  function removeImage() {
    changePage(entry => ({ ...entry, slots: entry.slots.map((item, at) => at === selectedSlot ? null : item) }));
    setTargetSlot(null);
    setFeedback("");
  }
  function place(photo: PresentationImage, toSlot?: number) {
    if (!page) {
      change(current => ({ ...current, cover: { kind: "board", photoId: photo.id } }));
      setFeedback(`${photo.title} added to the cover.`);
      return;
    }
    const vacant = page.slots.findIndex(placement => !placement || !images.has(placement.photoId));
    const slot = toSlot ?? targetSlot ?? vacant;
    if (slot < 0) { setFeedback("Choose an image slot to replace, or use a layout with more slots."); return; }
    const placement = [...page.slots, ...page.unplaced].find(entry => entry?.photoId === photo.id) ?? { photoId: photo.id };
    changePage(current => placePresentationImage(current, slot, placement));
    setSelectedSlot(slot);
    setTargetSlot(null);
    setFeedback(`${photo.title} placed in slot ${slot + 1}.`);
  }
  function movePlacement(slot: number, to: string | PresentationPage) {
    const toId = typeof to === "string" ? to : to.id;
    if (!page || !toId || toId === page.id) return;
    change(current => {
      const placement = current.pages.find(entry => entry.id === page.id)?.slots[slot];
      const pages = typeof to === "string" ? current.pages : [...current.pages, to];
      if (!placement || !pages.some(entry => entry.id === toId)) return current;
      return {
        ...current,
        pages: pages.map(entry => {
          if (entry.id === page.id) return { ...entry, slots: entry.slots.map((item, at) => slot === at ? null : item) };
          if (entry.id !== toId || entry.slots.some(item => item?.photoId === placement.photoId)) return entry;
          const empty = entry.slots.findIndex(item => !item || !images.has(item.photoId));
          return empty >= 0 ? placePresentationImage(entry, empty, placement) : { ...entry, unplaced: [...entry.unplaced.filter(item => item.photoId !== placement.photoId), placement] };
        }),
      };
    });
    selectPage(toId);
    setFeedback(typeof to === "string" ? "Image moved." : "Image moved to a new page.");
  }
  function handleBoard(value: string) {
    if (value.startsWith("add:")) {
      const id = value.slice(4);
      change(current => ({ ...current, boardIds: [...new Set([...current.boardIds, id])] }));
      setBoardFilter(id);
    } else setBoardFilter(value);
    setSectionFilter("all");
  }
  function showPreview() {
    setPreview(index);
    requestAnimationFrame(() => previewHeading.current?.focus());
  }
  function dismissPreview() {
    setPreview(null);
    requestAnimationFrame(() => previewButton.current?.focus());
  }
  const go = (step: number) => setPreview(current => current === null ? null : Math.max(0, Math.min(draft.pages.length, current + step)));
  function dragPhoto(e: DragEvent, photoId: string) {
    e.dataTransfer.setData(presentationDragType, photoId);
    e.dataTransfer.effectAllowed = "copy";
  }

  return <Dialog.Root open onOpenChange={open => { if (!open) close(); }}>
    <Dialog.Portal>
      <Dialog.Content onCloseAutoFocus={e => { if (returnFocus.current?.isConnected) { e.preventDefault(); returnFocus.current.focus(); } }} onEscapeKeyDown={e => {
        if (cancelPageDrag()) e.preventDefault();
        else if (preview !== null) { e.preventDefault(); dismissPreview(); }
      }} className="fixed inset-0 z-[70] flex min-w-0 flex-col bg-[#f2f3ee] outline-none">
        <Dialog.Title className="sr-only">Presentation editor</Dialog.Title>
        <Dialog.Description className="sr-only">Arrange pages and images from your mood boards.</Dialog.Description>
        {preview !== null ? <div className="flex h-full flex-col bg-[#17241e] text-white" onKeyDown={e => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1); }
        }}>
          <header className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-6">
            <h2 ref={previewHeading} tabIndex={-1} className="truncate text-sm font-semibold outline-none">{draft.title} <span className="ml-2 font-normal text-white/65">Preview</span></h2>
            <Button type="button" size="sm" variant="outline" onClick={dismissPreview}>Close preview</Button>
          </header>
          <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-3 sm:p-6">
            <div className="w-full max-w-[min(1120px,calc((100dvh-9rem)*16/9))]"><DeckCanvas scene={presentationScene(draft, context, preview)} /></div>
          </div>
          <footer className="flex items-center justify-center gap-5 border-t border-white/15 px-4 py-3">
            <button type="button" aria-label="Previous page" disabled={preview === 0} onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full border border-white/25 disabled:opacity-30"><ChevronLeft className="size-5" /></button>
            <span role="status" className="min-w-16 text-center text-sm tabular-nums">{preview + 1} / {draft.pages.length + 1}</span>
            <button type="button" aria-label="Next page" disabled={preview === draft.pages.length} onClick={() => go(1)} className="grid size-10 place-items-center rounded-full border border-white/25 disabled:opacity-30"><ChevronRight className="size-5" /></button>
          </footer>
        </div> : <>
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-white px-3 py-2.5 sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button type="button" onClick={close} aria-label="Back to Mood Boards" className={toolbarButton}><ArrowLeft className="size-5" /></button>
              <div className="min-w-0"><h2 className="truncate text-sm font-semibold">{draft.title || "Untitled presentation"}</h2><p className="mt-0.5 truncate text-xs text-text-secondary">{event.name}</p></div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              {dirty ? <Button type="button" size="sm" variant="ghost" onClick={saveDraft}>Save changes</Button> : <span className="hidden items-center gap-1 px-2 text-xs text-text-secondary sm:inline-flex"><Check className="size-3.5 text-brand-primary" />Saved</span>}
              <Button ref={previewButton} type="button" size="sm" variant="outline" leadingIcon={<Eye className="size-4" />} onClick={showPreview}>Preview</Button>
              <Button type="button" size="sm" leadingIcon={<Download className="size-4" />} onClick={() => { if (saveDraft()) setShowExport(true); }}>Export</Button>
            </div>
          </header>
          {error && <div role="alert" className="flex flex-wrap items-center gap-2 bg-error-soft px-4 py-2 text-sm text-error">
            <span>{error}</span>{deck.updatedAt !== draft.updatedAt && <Button type="button" size="sm" variant="outline" onClick={() => { setDraft(deck); setDirty(false); setError(""); selectPage(null); }}>Load saved version</Button>}
          </div>}
          <div className="min-h-0 flex-1 overflow-y-auto xl:grid xl:grid-cols-[10rem_minmax(0,1fr)_17rem] xl:overflow-hidden 2xl:grid-cols-[12rem_minmax(0,1fr)_20rem]">
            <aside aria-label="Presentation pages" className="min-w-0 border-b border-border-subtle bg-[#fbfcf9] p-3 xl:flex xl:min-h-0 xl:flex-col xl:border-r xl:border-b-0">
              <h3 className="mb-2 text-xs font-semibold text-text-secondary">Pages <span className="ml-1 font-normal">{draft.pages.length + 1}</span></h3>
              <ol ref={pageRail} className="flex gap-2 overflow-x-auto p-1 xl:min-h-0 xl:flex-col xl:overflow-x-hidden xl:overflow-y-auto">
                {[null, ...draft.pages].map((entry, position) => {
                  const selected = pageId === (entry?.id ?? null);
                  const canDrag = entry && draft.pages.length > 1;
                  const markBefore = entry && pageDrop?.index === position - 1;
                  const markEnd = position === draft.pages.length && pageDrop?.index === draft.pages.length;
                  return <li key={entry?.id ?? "cover"} data-reorder-page={entry?.id} className="relative w-28 shrink-0 xl:w-full">
                    <button type="button" aria-current={selected ? "page" : undefined} onClick={() => selectPage(entry?.id ?? null)}
                      className={cn("block w-full rounded-lg border px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-brand-primary", selected ? "border-brand-primary/50 bg-[#e9f1e8]" : "border-transparent hover:border-border-subtle hover:bg-white", entry && pageDrop?.pageId === entry.id && "opacity-55")}>
                      <span className="pointer-events-none block"><DeckCanvas scene={presentationScene(draft, context, position)} /></span>
                      <span className={cn("mt-1.5 flex min-w-0 items-center gap-1.5 text-xs", canDrag && "pr-6")}>
                        <span className="shrink-0 text-text-tertiary">{position + 1}</span><span className="truncate font-medium">{entry ? pageLabel(entry) : "Cover"}</span>
                      </span>
                    </button>
                    {canDrag && <button type="button" {...pageHandle(entry.id, position - 1)} aria-label={`Drag to reorder page ${position + 1}: ${pageLabel(entry)}`} aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" title="Drag to reorder · Alt + ↑ or ↓"
                      className="absolute right-1 bottom-0 flex size-7 touch-none select-none cursor-grab items-center justify-center rounded-lg text-text-secondary hover:bg-white hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary active:cursor-grabbing">
                      <GripVertical className="pointer-events-none size-4" aria-hidden="true" />
                    </button>}
                    {(markBefore || markEnd) && <span aria-hidden="true" className={cn("pointer-events-none absolute z-10 inset-y-1 w-0.5 rounded-full bg-brand-primary xl:inset-x-1 xl:h-0.5 xl:w-auto", markBefore ? "-left-1 xl:-top-1" : "-right-1 xl:top-auto xl:-bottom-1")} />}
                  </li>;
                })}
              </ol>
              <Button type="button" size="sm" variant="outline" className="mt-2 w-full shrink-0" leadingIcon={<Plus className="size-4" />} onClick={addPage}>Add page</Button>
            </aside>
            <main className="min-w-0 space-y-4 p-3 sm:p-5 xl:overflow-y-auto">
              <div className="mx-auto max-w-[62rem] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">{page ? `Page ${index + 1}` : "Cover page"}</h3>
                  {page && <div className="flex gap-1">
                    <button type="button" className={toolbarButton} disabled={index <= 1} aria-label="Move page earlier" title="Move page earlier" onClick={() => movePage(page.id, index - 2)}><ArrowUp className="size-4" /></button>
                    <button type="button" className={toolbarButton} disabled={index === draft.pages.length} aria-label="Move page later" title="Move page later" onClick={() => movePage(page.id, index)}><ArrowDown className="size-4" /></button>
                    <button type="button" className={toolbarButton} aria-label="Duplicate page" title="Duplicate page" onClick={duplicatePage}><Copy className="size-4" /></button>
                    <button type="button" className={cn(toolbarButton, "hover:text-error")} aria-label="Delete page" title="Delete page" onClick={() => setDeletePage(true)}><Trash2 className="size-4" /></button>
                  </div>}
                </div>
                {page && <PageLayouts value={page.layout} onChange={changeLayout} />}
                <DeckCanvas scene={presentationScene(draft, context, index, true)} activeSlot={page ? selectedSlot : null} onSlot={page ? selectSlot : undefined} onDropImage={(slot, id) => { const photo = images.get(id); if (photo) place(photo, slot); }} />
                {page ? <>
                  <section aria-label="Image slots" className="space-y-3 rounded-xl border border-border-subtle bg-surface p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex min-w-36 flex-1 items-center gap-2.5">
                        {selectedPhoto && <span className="relative size-10 shrink-0 overflow-hidden rounded-lg"><MoodboardImage source={selectedPhoto.image} alt="" sizes="40px" /></span>}
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-text-primary">Image {selectedSlot + 1} of {page.slots.length}</h4>
                          <p className="truncate text-xs leading-5 text-text-secondary">{selectedPhoto?.title ?? (placement ? "Image unavailable" : "Empty slot")}</p>
                        </div>
                      </div>
                      <div role="group" aria-label={`Actions for image ${selectedSlot + 1}`} className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                        {selectedPhoto && placement ? <>
                          <Button type="button" variant="outline" size="sm" leadingIcon={<RotateCcw className="size-3.5" />} onClick={() => chooseImage(selectedSlot)}>Replace</Button>
                          <Button type="button" variant="ghost" size="sm" className="text-error hover:bg-error-soft hover:text-error" leadingIcon={<Trash2 className="size-3.5" />} onClick={removeImage}>Remove</Button>
                          {destinations.length > 0 && <Select key={page.id + selectedSlot} ariaLabel={`Move image ${selectedSlot + 1} to page`} value="" placeholder="Move to page" options={destinations} onValueChange={id => movePlacement(selectedSlot, id)} className="h-8 min-w-32 rounded-xl px-2.5 text-xs data-[placeholder]:text-text-secondary" contentClassName="max-w-[min(22rem,calc(100vw-1rem))] [&_[role=option]]:[overflow-wrap:anywhere]" />}
                          <Button type="button" variant="outline" size="sm" leadingIcon={<Plus className="size-3.5" />} onClick={() => movePlacement(selectedSlot, emptyPresentationPage(crypto.randomUUID()))}>Move to a new page</Button>
                        </> : <Button type="button" variant="outline" size="sm" leadingIcon={<ImageIcon className="size-3.5" />} onClick={() => chooseImage(selectedSlot)}>Choose image</Button>}
                      </div>
                    </div>
                    {selectedPhoto && placement && <Input label="Caption" aria-label={`Caption for image ${selectedSlot + 1}`} value={placement.caption ?? selectedPhoto.title} maxLength={95} disabled={draft.options.comments && Boolean(selectedPhoto.comments?.length)} onChange={e => {
                      const caption = e.target.value;
                      changePage(entry => ({ ...entry, slots: entry.slots.map((item, at) => at === selectedSlot ? { ...placement, caption } : item) }));
                    }} className="h-8 text-xs" />}
                  </section>
                  {unplaced.length > 0 && <section className="rounded-xl border border-dashed border-border-default bg-surface p-3 sm:p-4" aria-label="Unplaced images">
                    <h4 className="mb-2.5 text-xs font-semibold">Not placed on this page <span className="ml-1 font-normal text-text-secondary">{unplaced.length}</span></h4>
                    <div className="flex flex-wrap gap-2">{unplaced.map(item => {
                      const photo = images.get(item.photoId);
                      return photo && <button type="button" key={item.photoId} onClick={() => place(photo, selectedSlot)} onDragStart={e => dragPhoto(e, photo.id)} draggable className="relative aspect-video w-20 overflow-hidden rounded-lg border border-border-default focus-visible:outline-2 focus-visible:outline-brand-primary" aria-label={`Place ${photo.title} in image slot ${selectedSlot + 1}`} title={photo.title}><MoodboardImage source={photo.image} alt="" sizes="80px" /></button>;
                    })}</div>
                    <p className="mt-2 text-xs text-text-secondary">Use a layout with more slots, or select or drag an image to place it.</p>
                  </section>}
                  <section className="grid gap-3 rounded-xl border border-border-subtle bg-white p-3 sm:grid-cols-2 sm:p-4" aria-label="Page details">
                    <Input label="Page title" value={page.title} onChange={e => { const title = e.target.value; changePage(current => ({ ...current, title })); }} maxLength={90} placeholder="e.g. Reception tables" />
                    <Input label="One-line note" value={page.note} onChange={e => { const note = e.target.value; changePage(current => ({ ...current, note })); }} maxLength={100} placeholder="e.g. Keep arrangements low for sightlines" />
                    {page.layout === "notes" && <div className="sm:col-span-2"><Textarea label="Brief for this page" value={page.brief} onChange={e => { const brief = e.target.value; changePage(current => ({ ...current, brief })); }} rows={3} maxLength={270} /></div>}
                  </section>
                </> : <section className="grid gap-3 rounded-xl border border-border-subtle bg-white p-3 sm:grid-cols-2 sm:p-4" aria-label="Cover details">
                  <Input label="Presentation name" value={draft.title} onChange={e => { const title = e.target.value; change(current => ({ ...current, title })); }} maxLength={100} required />
                  <Input label="Prepared for" value={draft.recipient} onChange={e => { const recipient = e.target.value; change(current => ({ ...current, recipient })); }} maxLength={90} />
                  <div className="sm:col-span-2"><Select label="Cover image" value={draft.cover.kind} options={[
                    { value: "event", label: event.image ? "Event cover photo" : "Event cover photo unavailable", disabled: !event.image },
                    { value: "board", label: "Image from a board" },
                    { value: "none", label: "No image" },
                  ]} onValueChange={value => {
                    if (value === "board") {
                      change(current => ({ ...current, cover: { kind: "board", photoId: current.cover.kind === "board" ? current.cover.photoId : undefined } }));
                      libraryHeading.current?.focus();
                    } else if (value === "event" || value === "none") change(current => ({ ...current, cover: { kind: value } }));
                  }} helperText={draft.cover.kind === "board" ? "Select an image from the library to set the cover." : undefined} /></div>
                </section>}
              </div>
            </main>
            <aside aria-label="Images and presentation options" className="min-w-0 space-y-4 border-t border-border-subtle bg-white p-3.5 sm:p-4 xl:overflow-y-auto xl:border-t-0 xl:border-l">
              <div>
                <h3 ref={libraryHeading} tabIndex={-1} className="mb-1 text-sm font-semibold outline-none focus-visible:underline">Image library</h3>
                <p role="status" className="mb-3 min-h-4 text-xs leading-4 text-text-secondary">{feedback || (page && targetSlot !== null ? `Choose an image for slot ${targetSlot + 1}.` : page ? "Select or drag a photo onto the page." : "Select an image to use it on the cover.")}</p>
                <label className="sr-only" htmlFor="presentation-board-filter">Source board</label>
                <select id="presentation-board-filter" value={boardFilter} onChange={e => handleBoard(e.target.value)} className="h-9 w-full min-w-0 rounded-lg border border-border-default bg-white px-2 text-xs">
                  <option value="all">All selected boards</option>
                  {availableBoards.filter(board => draft.boardIds.includes(board.id)).map(board => <option key={board.id} value={board.id}>{board.title}</option>)}
                  {availableBoards.some(board => !draft.boardIds.includes(board.id)) && <optgroup label="Add another board">{availableBoards.filter(board => !draft.boardIds.includes(board.id)).map(board => <option key={board.id} value={`add:${board.id}`}>+ {board.title}</option>)}</optgroup>}
                </select>
                <Select label="Section" value={sections.includes(sectionFilter) ? sectionFilter : "all"} options={[{ value: "all", label: "All sections" }, ...sections.map(section => ({ value: section, label: section }))]} onValueChange={setSectionFilter} className="mt-2" />
                <div role="group" aria-label="Filter images" className="my-3 flex flex-wrap gap-1">{["All", "Approved", "Liked", "Pinned"].map(filter => <button key={filter} type="button" aria-pressed={statusFilter === filter.toLowerCase()} onClick={() => setStatusFilter(filter.toLowerCase())} className="rounded-lg border border-border-subtle px-2 py-1 text-xs text-text-secondary aria-pressed:border-brand-primary/50 aria-pressed:bg-[#eef4ee] aria-pressed:text-brand-primary">{filter}</button>)}</div>
                <div className="grid grid-cols-2 gap-2">
                  {visibleImages.map(photo => {
                    const used = [
                      ...(draft.cover.kind === "board" && draft.cover.photoId === photo.id ? [1] : []),
                      ...draft.pages.flatMap((entry, at) => entry.slots.some(slot => slot?.photoId === photo.id) ? [at + 2] : []),
                    ];
                    return <button type="button" key={photo.id} onDragStart={e => dragPhoto(e, photo.id)} draggable onClick={() => place(photo)} aria-label={`Use ${photo.title}`} title={photo.title} className="min-w-0 rounded-lg border border-border-subtle bg-[#fafbf8] text-left hover:border-brand-primary/50 focus-visible:outline-2 focus-visible:outline-brand-primary">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-t-lg"><MoodboardImage source={photo.image} alt="" />{isPresentationImageApproved(photo) && <span className="absolute left-1 top-1 grid size-5 place-items-center rounded-full bg-[#e8f3e5] text-brand-primary" title="Approved"><Check className="size-3" /></span>}</span>
                      <span className="block p-1.5"><span className="block truncate text-xs font-medium">{photo.title}</span>{used.length > 0 && <span className="mt-1 inline-flex rounded-full bg-[#e9f0e7] px-1.5 py-0.5 text-[0.625rem] text-brand-primary">{used.length === 1 ? "Page" : "Pages"} {used.join(", ")}</span>}</span>
                    </button>;
                  })}
                </div>
                {!visibleImages.length && <p className="rounded-lg border border-dashed border-border-default px-3 py-4 text-xs leading-5 text-text-secondary"><ImageIcon className="mb-1.5 size-4" />{allImages.length ? "No images match these filters." : "Choose a board with images to fill your pages."}</p>}
              </div>
              <fieldset className="space-y-2 border-t border-border-subtle pt-4">
                <legend className="float-left mb-3 w-full text-sm font-semibold">Options</legend>
                {(Object.entries(optionLabels) as [keyof MoodboardPresentation["options"], string][]).map(([key, label]) => <label key={key} className="flex clear-both min-h-7 items-center justify-between gap-2 text-xs text-text-secondary"><span>{label}</span><input type="checkbox" className="size-4 shrink-0 accent-brand-primary" checked={draft.options[key]} onChange={e => { const checked = e.target.checked; change(current => ({ ...current, options: { ...current.options, [key]: checked } })); }} /></label>)}
                {draft.options.comments && <p className="text-xs leading-5 text-text-secondary">The first comment on each image will appear in the presentation.</p>}
              </fieldset>
            </aside>
          </div>
        </>}
      </Dialog.Content>
    </Dialog.Portal>
    {showExport && <PresentationExport eventId={event.id} brand={brand} deck={draft} onClose={() => setShowExport(false)} />}
    {deletePage && <DeckDialog title="Delete this page?" description="The original board images will stay in your library." onClose={() => setDeletePage(false)}>
      <div className="flex justify-end gap-2 p-5"><Button type="button" variant="outline" onClick={() => setDeletePage(false)}>Cancel</Button><Button type="button" variant="destructive" onClick={removePage}>Delete page</Button></div>
    </DeckDialog>}
  </Dialog.Root>;
}
