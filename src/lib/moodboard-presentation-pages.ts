import { isPresentationImageApproved, layoutSlots, presentationImages, type MoodboardPresentation } from "./moodboard-presentations";
import type { PlannerEvent } from "./planner-events";
import { eventMoodboards, itemsInBoard, sortMoodboardPhotos, type MoodboardPhotoOrder } from "./planner-moodboards";

export const pageWidth = 960;
export const pageHeight = 540;

type Box = { x: number; y: number; w: number; h: number };
export type PageElement = Box & (
  | { kind: "rect"; color: string; radius?: number }
  | { kind: "image"; source: string; alt: string; contain?: boolean; slot?: number; radius?: number }
  | { kind: "text"; value: string; size: number; color: string; serif?: boolean; bold?: boolean; lines: number }
);

export const presentationPaper = "#fcfbf7";
const ink = "#20372d";
const secondary = "#4f6055";
const accent = "#8c6936";
const linen = "#eee9dd";
const base = { x: 0, y: 0, w: pageWidth, h: pageHeight };
const rect = (x: number, y: number, w: number, h: number, color: string, radius?: number): PageElement => ({ kind: "rect", x, y, w, h, color, radius });
const image = (x: number, y: number, w: number, h: number, source: string, alt: string, rest?: { contain?: boolean; slot?: number; radius?: number }): PageElement => ({ kind: "image", x, y, w, h, source, alt, ...rest });

// Currency-bearing text can enter through user-written notes or image captions.
export function presentationCopy(value: string) {
  return value.replace(/(?:[₦$£€¥₹₵₫₱₨]|\b(?:NGN|USD|GBP|EUR|CAD|AUD|GHS|KES|ZAR|JPY|INR|AED)\b)\s*\d(?:[\d,.]*\d)?(?:\s?(?:million|billion|thousand|[kmb])\b)?(?:\s*[-–—]\s*(?:(?:[₦$£€¥₹₵]|NGN|USD|GBP|EUR)\s*)?\d(?:[\d,.]*\d)?(?:\s?(?:million|billion|thousand|[kmb])\b)?)?|\b\d(?:[\d,.]*\d)?(?:\s?(?:million|billion|thousand|[kmb])\b)?\s*(?:naira|dollars?|pounds?|euros?|cedis?|NGN|USD|GBP|EUR|GHS|KES|ZAR)\b/gi, "").replace(/[ \t]{2,}/g, " ").replace(/ +([,.;])/g, "$1").trim();
}

function text(x: number, y: number, w: number, value: string, size: number, color = ink, options: { serif?: boolean; bold?: boolean; lines?: number } = {}): PageElement {
  const lines = options.lines ?? 1;
  return { kind: "text", x, y, w, h: size * 1.23 * lines, value: presentationCopy(value), size, color, ...options, lines };
}

export type PresentationBrand = { name: string; logo: string };
export type PresentationContext = { event: PlannerEvent; brand: PresentationBrand };

export function presentationScene(deck: MoodboardPresentation, { event, brand }: PresentationContext, index: number, editing = false): PageElement[] {
  const images = new Map(presentationImages(event, deck.boardIds).map(photo => [photo.id, photo]));
  const page = deck.pages[index - 1];
  const output: PageElement[] = [{ kind: "rect", ...base, color: presentationPaper }];
  const name = brand.name.trim() || "Event planning";
  if (!page) {
    const cover = deck.cover;
    const source = cover.kind === "event" ? event.image : cover.kind === "board" ? images.get(cover.photoId ?? "")?.image : undefined;
    const panel = source ? 430 : 960;
    const textWidth = source ? 338 : 826;
    if (source) output.push(image(panel, 0, pageWidth - panel, pageHeight, source, `Cover for ${event.name}`));
    output.push(rect(0, 0, panel, pageHeight, ink), rect(46, 93, 33, 2, "#c6a770"));
    if (brand.logo) output.push(image(46, 33, 42, 38, brand.logo, "", { contain: true }));
    output.push(text(brand.logo ? 100 : 46, 45, textWidth - (brand.logo ? 54 : 0), name, 15, "#eee7d6", { bold: true }));
    output.push(text(46, 119, textWidth, event.name, 16, "#d9c5a0", { lines: 2 }));
    output.push(text(46, 169, textWidth, deck.title, source ? 44 : 60, "#faf8f2", { serif: true, lines: source ? 4 : 3 }));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(event.date) ? new Date(`${event.date}T12:00:00Z`) : new Date(deck.createdAt);
    const formatted = Number.isFinite(date.valueOf()) ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }).format(date) : "";
    if (deck.recipient) output.push(text(46, 409, textWidth, `Prepared for ${deck.recipient}`, 17, "#faf8f2", { lines: 2 }));
    output.push(text(46, 454, textWidth, formatted, 14, "#d9c5a0"));
    output.push(rect(46, 489, textWidth, 1, "#60736a"), text(46, 503, textWidth, "Made with NXTEVNT", 11, "#d2d8ca"));
    return output;
  }

  const margin = 42, contentWidth = pageWidth - 2 * margin;
  const photoTop = 140, photoHeight = 300, gutter = 18, photoRadius = 12;
  output.push(rect(margin, 30, 26, 2, accent), text(margin, 39, contentWidth, page.title, 30, ink, { serif: true, lines: 2 }));
  output.push(text(margin, 112, contentWidth, page.note, 15, secondary));
  const count = layoutSlots(page.layout);
  const width = page.layout === "notes" ? 493 : (contentWidth - (count - 1) * gutter) / count;
  for (let slot = 0; slot < count; slot++) {
    const placement = page.slots[slot], photo = placement && images.get(placement.photoId);
    const x = margin + slot * (width + gutter);
    if (photo) {
      output.push(image(x, photoTop, width, photoHeight, photo.image, photo.title, { slot, radius: photoRadius }));
      if (deck.options.approved && isPresentationImageApproved(photo)) {
        output.push(rect(x + 10, photoTop + 10, 70, 21, "#ecf3e7", 10.5), text(x + 19, photoTop + 14, 54, "Approved", 10.5, ink, { bold: true }));
      }
      const caption = (deck.options.comments && photo.comments?.[0]?.body) || (placement?.caption ?? photo.title);
      output.push(text(x, 449, width, caption, 12, ink, { lines: 2 }));
      if (deck.options.contributor && photo.imageAddedBy) output.push(text(x, 480, width, `Added by ${photo.imageAddedBy}`, 11, secondary));
    } else if (editing) {
      output.push(rect(x, photoTop, width, photoHeight, linen, photoRadius), image(x, photoTop, width, photoHeight, "", "Add an image", { slot, radius: photoRadius }));
    }
  }
  if (page.layout === "notes") {
    const notesX = margin + width + gutter, notesWidth = contentWidth - width - gutter, inset = 24;
    output.push(rect(notesX, photoTop, notesWidth, photoHeight, linen, photoRadius));
    output.push(text(notesX + inset, photoTop + 24, notesWidth - 2 * inset, "Styling notes", 20, ink, { serif: true, bold: true }));
    output.push(rect(notesX + inset, photoTop + 60, 28, 1, accent), text(notesX + inset, photoTop + 76, notesWidth - 2 * inset, page.brief, 16, ink, { lines: 9 }));
  }
  output.push(rect(margin, 499, contentWidth, 1, "#d7d6ca"));
  if (deck.options.branding) {
    if (brand.logo) output.push(image(margin, 506, 24, 23, brand.logo, "", { contain: true }));
    output.push(text(brand.logo ? margin + 33 : margin, 512, 700, name, 11, secondary, { bold: true }));
  }
  if (deck.options.numbers) output.push(text(897, 512, 21, String(index + 1), 11, secondary));
  return output;
}

export function quickBoardScenes(context: PresentationContext, boardId: string, order: MoodboardPhotoOrder = "recent") {
  const board = eventMoodboards(context.event).find(entry => entry.id === boardId && !entry.archivedAt);
  if (!board) throw new Error("Restore this board before exporting it.");
  const photos = sortMoodboardPhotos(presentationImages(context.event, [boardId]), order);
  const links = itemsInBoard(context.event, boardId).filter(item => !item.image && item.url && !item.imageArchivedAt && item.imageFeedback !== "not-this");
  const pages = [];
  for (let start = 0; start < photos.length; start += 4) {
    const slots = photos.slice(start, start + 4).map(photo => ({ photoId: photo.id }));
    pages.push({ id: String(start), title: board.title, note: "", brief: "", layout: slots.length as 1 | 2 | 3 | 4, slots, unplaced: [] });
  }
  const deck: MoodboardPresentation = {
    id: board.id, title: board.title, recipient: "", boardIds: [boardId], pages, cover: photos.length ? { kind: "board", photoId: photos[0].id } : { kind: "none" },
    options: { approved: true, contributor: false, comments: false, branding: true, numbers: true }, createdAt: board.createdAt, updatedAt: board.updatedAt,
  };
  const scenes = Array.from({ length: pages.length + 1 }, (_, index) => presentationScene(deck, context, index));
  for (let start = 0; start < links.length; start += 6) {
    const page: PageElement[] = [{ kind: "rect", ...base, color: presentationPaper }, text(40, 49, 880, "Saved links", 34, ink, { serif: true })];
    links.slice(start, start + 6).forEach((link, index) => {
      const y = 116 + index * 62;
      page.push(text(40, y, 880, link.title, 17, ink, { bold: true }), text(40, y + 24, 880, link.url!, 12, secondary), rect(40, y + 48, 880, 1, "#d7d6ca"));
    });
    scenes.push(page);
  }
  return { title: board.title, scenes };
}

export function pageFont(element: Extract<PageElement, { kind: "text" }>) {
  return element.serif ? "Georgia" : "Arial";
}

export function pageTextLines(element: Extract<PageElement, { kind: "text" }>, context: CanvasRenderingContext2D) {
  context.font = `${element.bold ? "bold " : ""}${element.size}px ${pageFont(element)}`;
  const lines: string[] = [];
  const fits = (value: string) => context.measureText(value).width <= element.w - 4;
  for (const paragraph of element.value.split(/\n/)) {
    let line = "";
    for (let word of paragraph.trim().split(/\s+/)) {
      const combined = line ? `${line} ${word}` : word;
      if (fits(combined)) { line = combined; continue; }
      if (line) lines.push(line);
      while (word && !fits(word)) {
        let index = 1;
        while (index < word.length && fits(word.slice(0, index + 1))) index++;
        lines.push(word.slice(0, index));
        word = word.slice(index);
      }
      line = word;
    }
    lines.push(line);
  }
  const visible = lines.slice(0, element.lines);
  if (lines.length > visible.length) {
    let last = visible.at(-1) ?? "";
    while (last && !fits(`${last}…`)) last = last.slice(0, -1);
    visible[visible.length - 1] = `${last.trimEnd()}…`;
  }
  return visible;
}
