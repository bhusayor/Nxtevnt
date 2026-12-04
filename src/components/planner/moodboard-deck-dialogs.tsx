"use client";

import { useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Crown, Download, FileText, LayoutGrid, Monitor, Star, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlannerEventById, type PlannerEvent } from "@/lib/planner-events";
import { buildMoodboardPresentation, presentationImages, suggestedImages, type ImageSelection, type MoodboardPresentation } from "@/lib/moodboard-presentations";
import { presentationCopy, presentationScene, quickBoardScenes, type PresentationBrand } from "@/lib/moodboard-presentation-pages";
import type { MoodboardExportFormat } from "@/lib/moodboard-presentation-export";
import { eventMoodboards, type MoodboardBoard, type MoodboardPhotoOrder } from "@/lib/planner-moodboards";
import { cn } from "@/lib/utils/cn";

export function DeckDialog({ title, description, onClose, children, busy = false, wide = false }: { title: string; description?: string; onClose: () => void; children: ReactNode; busy?: boolean; wide?: boolean }) {
  const returnFocus = useRef<HTMLElement | null>(typeof document !== "undefined" ? document.activeElement as HTMLElement : null);
  return <Dialog.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-80 bg-[#14251e]/55 backdrop-blur-[2px]" />
      <Dialog.Content onCloseAutoFocus={event => { if (returnFocus.current?.isConnected) { event.preventDefault(); returnFocus.current.focus(); } }} className={cn("fixed inset-x-0 bottom-0 z-80 flex max-h-[94dvh] min-w-0 flex-col rounded-t-2xl border border-border-subtle bg-white shadow-xl outline-none sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100vw-2rem)] sm:-translate-1/2 sm:rounded-2xl", wide ? "sm:max-w-xl" : "sm:max-w-md")}>
        <header className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
            <Dialog.Description className={cn("mt-1 text-sm leading-5 text-text-secondary", !description && "sr-only")}>{description || title}</Dialog.Description>
          </div>
          <Dialog.Close asChild><button type="button" disabled={busy} aria-label="Close dialog" className="grid size-9 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-background-subtle disabled:opacity-40"><X className="size-5" /></button></Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

const choice = "flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left text-sm has-checked:border-brand-primary/50 has-checked:bg-[#eef4ee] border-border-subtle";
const checkbox = "mt-0.5 size-4 shrink-0 accent-brand-primary";
const imageSelections = [
  { value: "approved", label: "Approved only" }, { value: "liked", label: "Approved and liked" }, { value: "everything", label: "Everything" },
] as const;

export function PresentationSetup({ event, initialBoard, onCreate, onClose }: { event: PlannerEvent; initialBoard?: string; onCreate: (deck: MoodboardPresentation) => boolean; onClose: () => void }) {
  const boards = eventMoodboards(event).filter(board => !board.archivedAt);
  const first = boards.find(board => board.id === initialBoard) ?? boards[0];
  const [error, setError] = useState("");
  const [title, setTitle] = useState(first ? `${first.title} presentation`.slice(0, 100) : "");
  const [recipient, setRecipient] = useState(event.clientName || "");
  const [boardIds, setBoards] = useState(first ? [first.id] : []);
  const [auto, setAuto] = useState(true);
  const [selection, setSelection] = useState<ImageSelection>("everything");
  const selectable = presentationImages(event, boardIds);
  const count = suggestedImages(selectable, selection).length;
  const invalid = !title.trim() || (auto && count === 0);
  const recipients = [{ label: "Client", value: event.clientName || "Client" }, ...["Decorator", "Tailor", "Venue"].map(value => ({ label: value, value }))];

  return <DeckDialog title="Build a presentation" description="Create a client presentation or a brief for a vendor." wide onClose={onClose}>
    <form className="flex min-h-0 flex-col" onSubmit={submit => {
      submit.preventDefault();
      if (invalid) return;
      const deck = buildMoodboardPresentation(event, { title, recipient, boardIds, auto, selection }, () => crypto.randomUUID(), new Date().toISOString());
      if (!onCreate(deck)) setError("The presentation couldn’t be saved. Please try again.");
    }}>
      <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
        <Input label="Presentation name" value={title} onChange={e => setTitle(e.target.value)} maxLength={100} required placeholder="e.g. Reception design" />
        <div className="space-y-2">
          <Input label="Prepared for" value={recipient} onChange={e => setRecipient(e.target.value)} maxLength={90} placeholder="Enter a name or role" />
          <div className="flex flex-wrap gap-2">{recipients.map(preset => <button key={preset.label} type="button" aria-pressed={recipient === preset.value} onClick={() => setRecipient(preset.value)} className="rounded-full border border-border-subtle px-3 py-1.5 text-xs text-text-secondary aria-pressed:border-brand-primary/40 aria-pressed:bg-[#eef4ee] aria-pressed:text-brand-primary">{preset.label}</button>)}</div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Which boards?</legend>
          {boards.length ? <div className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">{boards.map(board => {
            const photos = presentationImages(event, [board.id]).length;
            return <label key={board.id} className={choice}><input type="checkbox" className={checkbox} checked={boardIds.includes(board.id)} onChange={() => setBoards(list => list.includes(board.id) ? list.filter(id => id !== board.id) : [...list, board.id])} /><span><strong className="block break-words font-medium">{board.title}</strong><span className="text-xs text-text-secondary">{photos} {photos === 1 ? "image" : "images"}</span></span></label>;
          })}</div> : <p className="text-sm text-text-secondary">Start blank and add a board from the editor once you have one.</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">How to begin</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className={choice}><input type="radio" name="begin" className={checkbox} checked={auto} onChange={() => setAuto(true)} /><span><Star className="mb-1 size-4 text-brand-primary" /><strong className="block font-medium">Build it for me</strong><span className="mt-1 block text-xs leading-5 text-text-secondary">Group images by section and use their titles as captions.</span></span></label>
            <label className={choice}><input type="radio" name="begin" className={checkbox} checked={!auto} onChange={() => setAuto(false)} /><span><LayoutGrid className="mb-1 size-4 text-brand-primary" /><strong className="block font-medium">Start blank</strong><span className="mt-1 block text-xs leading-5 text-text-secondary">Start with a cover and one empty page.</span></span></label>
          </div>
        </fieldset>
        {auto && <fieldset>
          <legend className="mb-2 text-sm font-semibold">Which images?</legend>
          <div className="flex flex-wrap gap-2">{imageSelections.map(({ label, value }) => <label key={value} className={cn(choice, "items-center gap-2 px-2.5 py-2 text-xs")}><input type="radio" name="images" className="size-3.5 accent-brand-primary" checked={selection === value} onChange={() => setSelection(value)} />{label}</label>)}</div>
          <p className="mt-2 text-xs text-text-secondary">Archived images and images marked Not this are left out.</p>
        </fieldset>}
        {error && <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">{error}</p>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-[#fafbf9] px-5 py-3 sm:px-6">
        <span role="status" className="text-xs text-text-secondary">{auto ? count ? `${count} ${count === 1 ? "image" : "images"} selected` : "Choose a board with matching images." : "Cover + one blank page"}</span>
        <div className="ml-auto flex gap-2"><Button type="button" variant="ghost" size="sm" onClick={onClose}>Cancel</Button><Button type="submit" size="sm" disabled={invalid} trailingIcon={<ArrowRight className="size-4" />}>Build it</Button></div>
      </footer>
    </form>
  </DeckDialog>;
}

export function BoardExportChoices({ premium, board, onClose, onQuick, onPresentation }: { premium: boolean; board: MoodboardBoard; onClose: () => void; onQuick: () => void; onPresentation: () => void }) {
  return <DeckDialog title="Export board" description={board.title} onClose={onClose}>
    <div className="grid gap-2 p-5 sm:grid-cols-2 sm:px-6">
      <button type="button" onClick={onQuick} className="grid content-start gap-2 rounded-xl border border-border-subtle p-4 text-left hover:border-brand-primary/50 hover:bg-[#f4f7f2]">
        <FileText className="size-5 text-brand-primary" /><strong className="text-sm font-semibold">Quick export</strong><span className="text-xs leading-5 text-text-secondary">Download the board in one PDF, in board order.</span>
      </button>
      <button type="button" onClick={onPresentation} className="grid content-start gap-2 rounded-xl border border-border-subtle p-4 text-left hover:border-brand-primary/50 hover:bg-[#f4f7f2]">
        <Monitor className="size-5 text-brand-primary" /><strong className="text-sm font-semibold">Build a presentation</strong><span className="text-xs leading-5 text-text-secondary">Choose images and arrange pages for PDF or PowerPoint.</span>
        {!premium && <span className="flex items-center gap-1 text-xs font-medium text-[#7c561b]"><Crown className="size-3.5" weight="fill" />Premium</span>}
      </button>
    </div>
  </DeckDialog>;
}

export function PresentationExport({ eventId, brand, deck, board, order, onClose }: { eventId: string; brand: PresentationBrand; deck?: MoodboardPresentation; board?: MoodboardBoard; order?: MoodboardPhotoOrder; onClose: () => void }) {
  const [format, setFormat] = useState<MoodboardExportFormat>("pdf");
  const [copy, setCopy] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const running = useRef(false);

  async function exportFile() {
    if (running.current) return;
    running.current = true;
    setWorking(true);
    setMessage("");
    setDownloaded(false);
    try {
      const event = getPlannerEventById(eventId);
      if (!event || (deck && event.tier !== "premium")) throw new Error("This event is unavailable for export.");
      const context = { event, brand };
      const result = deck ? { title: deck.title, scenes: Array.from({ length: deck.pages.length + 1 }, (_, index) => presentationScene(deck, context, index)) } : quickBoardScenes(context, board!.id, order);
      const { buildPresentationFile, savePresentationToFiles, downloadPresentation } = await import("@/lib/moodboard-presentation-export");
      const file = await buildPresentationFile(presentationCopy(result.title), result.scenes, format);
      downloadPresentation(file);
      setDownloaded(true);
      if (copy) {
        try { await savePresentationToFiles(event.id, file); }
        catch (error) { setMessage(`File downloaded. ${error instanceof Error ? error.message : "The copy could not be saved to Files."}`); return; }
      }
      setMessage(copy ? "Downloaded and saved to Files → Mood board presentations." : "Download ready.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Export failed. Please try again.");
    } finally { setWorking(false); running.current = false; }
  }

  return <DeckDialog title={deck ? "Export presentation" : "Quick export"} description={deck ? "Prices and budget figures are excluded." : `${board?.title} · PDF`} onClose={onClose} busy={working}>
    <div className="space-y-4 overflow-y-auto p-5 sm:px-6">
      {deck && <fieldset className="grid grid-cols-2 gap-2"><legend className="sr-only">File format</legend>
        {([{ id: "pdf", label: "PDF", detail: "Ready to send", icon: FileText }, { id: "pptx", label: "PowerPoint", detail: "Editable .pptx", icon: Monitor }] as const).map(type => <label key={type.id} className={choice}><input type="radio" name="format" className={checkbox} checked={format === type.id} disabled={working} onChange={() => { setFormat(type.id); setMessage(""); }} /><span><type.icon className="mb-1 size-5 text-brand-primary" /><strong className="block font-medium">{type.label}</strong><span className="block text-xs text-text-secondary">{type.detail}</span></span></label>)}
      </fieldset>}
      <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" className={checkbox} checked={copy} disabled={working} onChange={e => setCopy(e.target.checked)} />Also save to this event’s Files</label>
      {message && <p role={downloaded ? "status" : "alert"} className={cn("rounded-lg p-3 text-sm", downloaded ? "bg-[#eef4ee] text-brand-primary" : "bg-error-soft text-error")}>{message}</p>}
      <Button type="button" className="w-full" leadingIcon={<Download className="size-4" />} loading={working} onClick={() => void exportFile()}>{working ? "Preparing file…" : "Download"}</Button>
    </div>
  </DeckDialog>;
}
