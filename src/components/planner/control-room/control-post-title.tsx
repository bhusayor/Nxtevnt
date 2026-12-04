"use client";

import { useState } from "react";
import { Check, Pencil, X } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

export function ControlPostTitle({ title, disabled, onRename }: { title: string; disabled: boolean; onRename: (title: string, showError: (message: string) => void) => boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  function cancel() { setDraft(null); setError(""); }
  if (disabled) return <h4 className="min-w-24 flex-1 break-words text-sm font-semibold">{title}</h4>;
  if (draft === null) return (
    <button type="button" aria-label={`Rename ${title}`} onClick={() => setDraft(title)} className="group flex min-w-24 flex-1 items-center gap-2 rounded-md px-1 py-1.5 text-left text-sm font-semibold hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary">
      <span className="min-w-0 break-words">{title}</span><Pencil aria-hidden="true" className="size-3.5 shrink-0 text-text-tertiary group-hover:text-brand-primary" />
    </button>
  );
  return (
    <form className="flex min-w-52 flex-1 items-start gap-1" onSubmit={event => {
      event.preventDefault();
      if (draft.trim() && onRename(draft, setError)) cancel();
    }} onKeyDown={event => {
      if (event.key === "Escape") { event.stopPropagation(); cancel(); }
    }}>
      <div className="min-w-0 flex-1">
        <Input aria-label="Post title" autoFocus onFocus={event => event.target.select()} value={draft} maxLength={100} required error={error || undefined} className="h-9 px-2 text-sm font-semibold" onChange={event => { setDraft(event.target.value); setError(""); }} />
      </div>
      <button type="submit" aria-label="Save post title" disabled={!draft.trim()} className="grid size-8 shrink-0 place-items-center rounded-md bg-success-soft text-brand-primary disabled:opacity-40"><Check className="size-4" /></button>
      <button type="button" aria-label="Cancel renaming" onClick={cancel} className="grid size-8 shrink-0 place-items-center rounded-md text-text-secondary hover:bg-background-subtle"><X className="size-4" /></button>
    </form>
  );
}
