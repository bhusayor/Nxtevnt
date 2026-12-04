"use client";

import type { CSSProperties } from "react";
import { MoreHorizontal, Plus } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import { pageFont, pageHeight, pageTextLines, pageWidth, type PageElement } from "@/lib/moodboard-presentation-pages";
import { MoodboardImage } from "./moodboard-image";

export const presentationDragType = "application/x-nxtevnt-moodboard-image";

export function DeckCanvas({ scene, activeSlot, onSlot, onDropImage }: { scene: PageElement[]; activeSlot?: number | null; onSlot?: (slot: number) => void; onDropImage?: (slot: number, photoId: string) => void }) {
  const context = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  return <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#fcfbf7] shadow-[0_12px_32px_-14px_#14251e50] [container-type:inline-size]">
    {scene.map((entry, index) => {
      const position: CSSProperties = { left: `${entry.x / pageWidth * 100}%`, top: `${entry.y / pageHeight * 100}%`, width: `${entry.w / pageWidth * 100}%`, height: `${entry.h / pageHeight * 100}%` };
      if (entry.kind !== "text" && entry.radius) position.borderRadius = `${entry.radius / pageWidth * 100}cqw`;
      if (entry.kind === "rect") return <span key={index} aria-hidden="true" className="absolute" style={{ ...position, background: entry.color }} />;
      if (entry.kind === "text") {
        const lines = context ? pageTextLines(entry, context) : [entry.value];
        return <span key={index} className="absolute block overflow-hidden" style={{ ...position, fontFamily: pageFont(entry), fontSize: `${entry.size / pageWidth * 100}cqw`, color: entry.color, fontWeight: entry.bold ? 700 : 400, lineHeight: 1.23 }}>
          {lines.map((line, row) => <span key={row} className="block whitespace-nowrap">{line}</span>)}
        </span>;
      }
      return <span key={index} className="absolute overflow-hidden" style={position}>
        {entry.source && <MoodboardImage source={entry.source} alt={entry.alt} contain={entry.contain} />}
      </span>;
    })}
    {onSlot && scene.flatMap((entry, index) => {
      if (entry.kind !== "image" || entry.slot === undefined) return [];
      const slot = entry.slot;
      return <button key={index} type="button" aria-pressed={activeSlot === slot} aria-label={`Image slot ${slot + 1}${entry.source ? `, ${entry.alt}` : ", empty"}`} onClick={() => onSlot(slot)}
        onDragOver={event => { if (event.dataTransfer.types.includes(presentationDragType)) event.preventDefault(); }}
        onDrop={event => { event.preventDefault(); const id = event.dataTransfer.getData(presentationDragType); if (id) onDropImage?.(slot, id); }}
        className={cn("group absolute grid place-items-center text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary", activeSlot === slot ? "ring-2 ring-brand-primary ring-offset-2 ring-offset-[#fcfbf7]" : "hover:ring-2 hover:ring-inset hover:ring-white/80", !entry.source && "border border-dashed border-[#a9b4a2]")}
        style={{ left: `${entry.x / pageWidth * 100}%`, top: `${entry.y / pageHeight * 100}%`, width: `${entry.w / pageWidth * 100}%`, height: `${entry.h / pageHeight * 100}%`, borderRadius: entry.radius ? `${entry.radius / pageWidth * 100}cqw` : undefined }}>
        {entry.source ? <span className={cn("absolute bottom-1.5 right-1.5 grid size-5 place-items-center rounded-md bg-white text-text-primary shadow-sm transition-opacity sm:size-6", activeSlot !== slot && "opacity-80 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")}><MoreHorizontal className="size-4" weight="bold" aria-hidden="true" /></span> : <Plus className="size-4 sm:size-6" aria-hidden="true" />}
      </button>;
    })}
  </div>;
}
