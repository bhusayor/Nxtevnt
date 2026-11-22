"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareText, Send } from "@/components/ui/icons";
import { MoodboardImage } from "./moodboard-image";
import { MoodboardAvatar, moodboardRelativeTime, useMoodboardClock } from "./moodboard-presentation";
import type { EventItem } from "@/lib/planner-events";
import { newMoodboardActivity, type MoodboardBoard } from "@/lib/planner-moodboards";

export function MoodboardActivity({ board, items = [], author, onComment, lastViewedAt, onImage, readOnly = false }: { board: MoodboardBoard; items?: EventItem[]; author: string; lastViewedAt?: string; onImage?: (id: string) => void; readOnly?: boolean; onComment: (body: string) => boolean }) {
  const [body, setBody] = useState(""), [error, setError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const now = useMoodboardClock();
  const unseen = new Set(lastViewedAt ? newMoodboardActivity(board, lastViewedAt).map(entry => entry.id) : []);
  const locked = Boolean(board.archivedAt || readOnly);
  useEffect(() => { const element = list.current; if (element) { const firstNew = element.querySelector<HTMLElement>('[data-new-activity="true"]'); if (firstNew) element.scrollTop = firstNew.offsetTop - element.offsetTop; else element.scrollTop = element.scrollHeight; } }, [board.id, board.activity.length]);
  return <section aria-label="Board activity" className="flex h-[calc(100dvh-15rem)] min-h-[30rem] max-h-[70rem] flex-col overflow-hidden rounded-[1.25rem] border border-[#e1e4eb] bg-white">
    <header className="border-b border-[#e1e4eb] px-5 py-4"><h3 className="text-sm font-semibold text-[#262b33]">Board activity</h3></header>
    <div ref={list} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5" aria-label="Board activity history">
      {board.activity.length ? board.activity.map((entry, index) => {
        const photo = items.find(item => item.id === entry.imageId && item.image) || (entry.kind === "photos" ? items.find(item => item.image) : undefined);
        const description = entry.body.startsWith(entry.author) ? entry.body : `${entry.author} ${entry.body.charAt(0).toLowerCase()}${entry.body.slice(1)}`;
        return <div key={entry.id} data-new-activity={unseen.has(entry.id) ? "true" : undefined}>
          {unseen.has(entry.id) && !board.activity.slice(0, index).some(item => unseen.has(item.id)) && <div className="mb-4 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-wide text-[#5245ef]"><span className="h-px flex-1 bg-[#c4beff]" /><span className="whitespace-nowrap">New since you last opened</span><span className="h-px flex-1 bg-[#c4beff]" /></div>}
          <article className="flex items-start gap-3">{photo && onImage ? <button type="button" aria-label={`Open image: ${photo.title}`} onClick={() => onImage(photo.id)} className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-[#f4f3ef]"><MoodboardImage source={photo.image} alt={photo.title} sizes="44px" /></button> : <MoodboardAvatar name={entry.author} className="mt-0.5 size-8 text-xs" />}
            <div className="min-w-0"><p className="whitespace-pre-wrap break-words text-xs leading-5 text-[#343945]">{description}</p><time dateTime={entry.createdAt} className="mt-0.5 block text-[11px] text-[#858da0]">{moodboardRelativeTime(entry.createdAt, now)}</time></div>
          </article>
        </div>;
      }) : <div className="flex h-full min-h-40 flex-col items-center justify-center text-center"><MessageSquareText className="size-7 text-[#a2a8b5]" /><p className="mt-3 text-sm text-text-secondary">The conversation starts here.</p><p className="mt-2 max-w-52 text-xs leading-5 text-text-tertiary">Images, feedback and decisions will appear as the board takes shape.</p></div>}
    </div>
    <form className="border-t border-[#e1e4eb] p-4" onSubmit={event => { event.preventDefault(); if (!body.trim() || locked) return; if (onComment(body)) { setBody(""); setError(""); } else setError("Your comment couldn’t be saved. Please try again."); }}>
      <label htmlFor={`board-comment-${board.id}`} className="block text-[11px] leading-5 text-[#858da0]">Note to the board — the overall direction. Specifics go on pictures.<span className="sr-only"> Comment as {author}</span></label>
      <div className="mt-2 flex items-end gap-2"><textarea id={`board-comment-${board.id}`} rows={1} maxLength={2000} value={body} onChange={event => setBody(event.target.value)} disabled={locked} placeholder={board.archivedAt ? "Restore this board to comment…" : "Share the overall direction…"} className="min-h-10 min-w-0 flex-1 resize-none rounded-xl border border-[#e1e4eb] bg-[#f7f7f9] px-3 py-2.5 text-xs leading-5 text-[#343945] outline-none placeholder:text-[#858da0] focus:border-[#b1aaf8] focus:ring-2 focus:ring-[#5044ef]/10 disabled:opacity-50" /><button type="submit" aria-label="Post board comment" disabled={locked || !body.trim()} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#47786a] text-white hover:bg-[#345c50] disabled:opacity-40"><Send className="size-5" /></button></div>
      {error && <p role="alert" className="mt-2 text-xs text-error">{error}</p>}
    </form>
  </section>;
}
