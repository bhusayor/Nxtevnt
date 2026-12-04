"use client";

import { Copy, Monitor, Trash2, ArrowRight } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import type { MoodboardPresentation } from "@/lib/moodboard-presentations";

export function PresentationList({ decks, onOpen, onDuplicate, onDelete, writable }: {
  decks: MoodboardPresentation[];
  onOpen: (deck: MoodboardPresentation) => void;
  onDuplicate: (deck: MoodboardPresentation) => void;
  onDelete: (deck: MoodboardPresentation) => void;
  writable: boolean;
}) {
  return <section aria-labelledby="moodboard-presentations" className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
    <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
      <h3 id="moodboard-presentations" className="text-sm font-semibold">Presentations</h3>
      <span className="rounded-full bg-[#edf1e8] px-2 py-0.5 text-xs font-medium text-brand-primary">{decks.length}</span>
    </div>
    {decks.length ? <ul className="divide-y divide-border-subtle">
      {[...decks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(deck => <li key={deck.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf1e8] text-brand-primary"><Monitor className="size-5" weight="duotone" /></span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold">{deck.title}</p>
          <p className="mt-1 text-xs text-text-secondary">{deck.pages.length + 1} {deck.pages.length ? "pages" : "page"} · Edited {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }).format(new Date(deck.updatedAt))}</p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={!writable} trailingIcon={<ArrowRight className="size-3.5" />} onClick={() => onOpen(deck)}>Open<span className="sr-only"> {deck.title}</span></Button>
        <ActionMenu label={`Actions for ${deck.title}`} items={[
          { label: "Duplicate", icon: <Copy />, disabled: !writable, onSelect: () => onDuplicate(deck) },
          { label: "Delete presentation", icon: <Trash2 />, destructive: true, disabled: !writable, onSelect: () => onDelete(deck) },
        ]} />
      </li>)}
    </ul> : <p className="px-4 py-5 text-sm text-text-secondary sm:px-5">Build a presentation to turn your boards into a client deck or vendor brief.</p>}
  </section>;
}
