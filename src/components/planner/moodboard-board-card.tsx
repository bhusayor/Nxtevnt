"use client";

import { Folder } from "@/components/ui/icons";
import { MoodboardImage } from "./moodboard-image";
import { ActionMenu } from "@/components/ui/action-menu";
import { MoodboardAvatar, MoodboardPublication, moodboardRelativeTime, useMoodboardClock } from "./moodboard-presentation";
import type { EventItem } from "@/lib/planner-events";
import { isMoodboardPublished, newMoodboardActivity, type MoodboardBoard } from "@/lib/planner-moodboards";

export { moodboardDate } from "./moodboard-presentation";

export function MoodboardBoardCard({ board, items, onOpen, actions, viewer }: { board: MoodboardBoard; items: EventItem[]; onOpen: () => void; actions: React.ComponentProps<typeof ActionMenu>["items"]; viewer?: string }) {
  const now = useMoodboardClock();
  const photos = items.filter(item => item.image && !item.imageArchivedAt);
  const cover = photos.find(photo => photo.id === board.coverId) || photos[0];
  const imageCount = items.filter(item => item.image).length;
  const unread = newMoodboardActivity(board, viewer ? board.viewedAt?.[viewer] : undefined).length > 0;
  return <article className="group relative min-w-0 overflow-hidden rounded-[1.5rem] border border-[#e1e3e9] bg-white transition-shadow hover:shadow-[0_8px_28px_-16px_rgba(25,43,31,.22)]">
    <button type="button" onClick={onOpen} aria-label={`Open moodboard: ${board.title}`} className="absolute inset-0 z-10 rounded-[1.5rem] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-primary" />
    <div className="relative aspect-[4/3] overflow-hidden bg-[#f2f2ef]">
      {cover ? <MoodboardImage source={cover.image} alt={cover.title} sizes="(min-width: 1280px) 320px, 50vw" /> : <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top,#faf8f3,#efeee9)]"><Folder className="size-10 text-[#9a9488]" weight="duotone" /><span className="text-xs text-text-tertiary">A little room for inspiration</span></div>}
      {unread && !board.archivedAt && <span aria-label="New board activity" className="absolute right-3 top-3 size-3.5 rounded-full border-[3px] border-white bg-[#4f46f4] shadow-sm" />}
      <div className="absolute left-2 top-2 z-20 rounded-lg bg-white/95 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"><ActionMenu label={`More actions for ${board.title}`} items={actions} triggerClassName="size-8" /></div>
    </div>
    <div className="p-4"><div className="flex items-center gap-3"><h3 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight text-[#20242b]">{board.title}</h3><MoodboardAvatar name={board.createdBy || (board.source === "client" ? "Client" : "Planner")} /></div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs text-[#7d879d]"><MoodboardPublication published={isMoodboardPublished(board)} archived={Boolean(board.archivedAt)} /><span className="tabular-nums">{imageCount}/50</span><span aria-hidden="true">·</span><time dateTime={board.updatedAt}>Updated {moodboardRelativeTime(board.updatedAt, now)}</time></div>
    </div>
  </article>;
}
