import type { EventItem, PlannerEvent } from "./planner-events";
import { eventMoodboards, isMoodboardImageLiked, itemsInBoard, moodboardImageApproved, orderMoodboardPhotos } from "./planner-moodboards";

export const presentationLayouts = [1, 2, 3, 4, "notes"] as const;
export type PresentationLayout = typeof presentationLayouts[number];
export type ImageSelection = "approved" | "liked" | "everything";
export type ImagePlacement = { photoId: string; caption?: string };
export type PresentationPage = {
  id: string;
  title: string;
  note: string;
  brief: string;
  layout: PresentationLayout;
  slots: (ImagePlacement | null)[];
  unplaced: ImagePlacement[];
};
export type PresentationCover = { kind: "event" | "none" } | { kind: "board"; photoId?: string };
export type MoodboardPresentation = {
  id: string;
  title: string;
  recipient: string;
  boardIds: string[];
  cover: PresentationCover;
  pages: PresentationPage[];
  options: { approved: boolean; contributor: boolean; comments: boolean; branding: boolean; numbers: boolean };
  createdAt: string;
  updatedAt: string;
};

export type PresentationImage = EventItem & { image: string; section: string; presentationBoardId: string };
export const layoutSlots = (layout: PresentationLayout) => layout === "notes" ? 1 : layout;

export function presentationImages(event: PlannerEvent, boardIds?: string[]): PresentationImage[] {
  return eventMoodboards(event).filter(board => !board.archivedAt && (!boardIds || boardIds.includes(board.id))).flatMap(board =>
    orderMoodboardPhotos(itemsInBoard(event, board.id)).flatMap(photo => photo.image && !photo.imageArchivedAt && photo.imageFeedback !== "not-this"
      ? [{ ...photo, image: photo.image, section: photo.imageCategory && photo.imageCategory !== "Other" ? photo.imageCategory : board.title, presentationBoardId: board.id }]
      : []));
}

export function isPresentationImageApproved(photo: EventItem) {
  return moodboardImageApproved(photo) || (!photo.designApproval && photo.imageFeedback === "approved");
}

export function suggestedImages(images: PresentationImage[], filter: ImageSelection) {
  return images.filter(photo => filter === "everything" || isPresentationImageApproved(photo) || (filter === "liked" && isMoodboardImageLiked(photo)));
}

export function emptyPresentationPage(id: string, title = ""): PresentationPage {
  return { id, layout: 1, title, note: "", brief: "", slots: [null], unplaced: [] };
}

export function reorderPresentationPages(pages: PresentationPage[], pageId: string, destination: number) {
  const source = pages.findIndex(page => page.id === pageId);
  if (source < 0 || source === destination || destination < 0 || destination >= pages.length) return pages;
  const next = pages.slice();
  const [page] = next.splice(source, 1);
  next.splice(destination, 0, page);
  return next;
}

export function buildMoodboardPresentation(event: PlannerEvent, input: Pick<MoodboardPresentation, "title" | "recipient" | "boardIds"> & { auto: boolean; selection: ImageSelection }, makeId: () => string, now: string): MoodboardPresentation {
  const title = input.title.trim();
  if (!title || title.length > 100) throw new Error("Enter a presentation name of up to 100 characters.");
  const images = suggestedImages(presentationImages(event, input.boardIds), input.selection);
  const sections = new Map<string, PresentationImage[]>();
  if (input.auto) for (const photo of images) {
    const section = sections.get(photo.section) ?? [];
    section.push(photo);
    sections.set(photo.section, section);
  }
  const pages: PresentationPage[] = [];
  for (const [section, photos] of sections) {
    for (let start = 0; start < photos.length; start += 4) {
      const slots = photos.slice(start, start + 4).map(photo => ({ photoId: photo.id }));
      pages.push({ ...emptyPresentationPage(makeId(), section), slots, layout: slots.length as PresentationLayout });
    }
  }
  if (!pages.length) pages.push(emptyPresentationPage(makeId()));
  return {
    id: makeId(), title, recipient: input.recipient.trim(), boardIds: [...new Set(input.boardIds)], pages,
    cover: event.image ? { kind: "event" } : input.auto && images.length ? { kind: "board", photoId: images[0].id } : { kind: "none" },
    options: { approved: true, contributor: false, comments: false, branding: true, numbers: true },
    createdAt: now, updatedAt: now,
  };
}

export function setPresentationLayout(page: PresentationPage, layout: PresentationLayout): PresentationPage {
  const limit = layoutSlots(layout);
  const slots = page.slots.slice(0, limit);
  const unplaced = [...page.slots.slice(limit).filter((entry): entry is ImagePlacement => Boolean(entry)), ...page.unplaced];
  while (slots.length < limit) slots.push(unplaced.shift() ?? null);
  return { ...page, layout, slots, unplaced };
}

export function placePresentationImage(page: PresentationPage, slot: number, placement: ImagePlacement): PresentationPage {
  const previous = page.slots[slot];
  if (slot < 0 || slot >= page.slots.length || previous?.photoId === placement.photoId) return page;
  const samePageSlot = page.slots.findIndex(entry => entry?.photoId === placement.photoId);
  const unplaced = page.unplaced.filter(entry => entry.photoId !== placement.photoId);
  if (previous && samePageSlot === -1) unplaced.push(previous);
  const slots = page.slots.map((entry, index) => index === slot ? placement : index === samePageSlot ? previous : entry);
  return { ...page, slots, unplaced };
}

export function saveMoodboardPresentation(event: PlannerEvent, deck: MoodboardPresentation, existing: boolean, expectedUpdatedAt?: string) {
  if (event.tier !== "premium" || event.cancelledAt) throw new Error("An active Premium event is needed to edit a presentation.");
  const decks = event.moodboardPresentations ?? [];
  const previous = decks.find(entry => entry.id === deck.id);
  if (existing !== Boolean(previous)) throw new Error(existing ? "This presentation has been removed." : "This presentation already exists.");
  if (previous && expectedUpdatedAt && previous.updatedAt !== expectedUpdatedAt) throw new Error("This presentation changed in another tab.");
  return { ...event, moodboardPresentations: existing ? decks.map(entry => entry.id === deck.id ? deck : entry) : [...decks, deck] };
}
