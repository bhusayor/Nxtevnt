import type { EventItem, PlannerEvent } from "./planner-events";
import { eventMoodboards, moodboardLimitForEvent, type MoodboardBoard } from "./planner-moodboards";
import { buildMoodboardPresentation, type MoodboardPresentation } from "./moodboard-presentations";

export function withReviewPresentation(event: PlannerEvent): PlannerEvent {
  if (event.id !== "business-demo:event-traditional" || event.cancelledAt || event.tier !== "premium" || event.moodboardPresentations !== undefined) return event;
  const boards = eventMoodboards(event);
  // Keep the review board within the same limit as the boards already on this event.
  if (boards.filter(board => !board.archivedAt).length >= moodboardLimitForEvent(event)) return event;
  const at = event.createdAt;
  const boardId = `${event.id}:reception-inspiration`;
  const board: MoodboardBoard = {
    id: boardId, title: "Reception styling", source: "planner", publication: "draft", activity: [],
    createdBy: "Amaka Okafor", createdAt: at, updatedAt: at,
    description: "Warm light, neutral linens and white florals.",
  };
  const photo = (id: string, title: string, image: string, imageCategory: string, approved = false): EventItem => ({
    id: `${boardId}:${id}`, boardId, title, image, imageCategory, imageAddedBy: board.createdBy, imageAddedAt: at,
    ...(approved ? { imageFeedback: "approved" } : {}),
  });
  const photos = [
    photo("garden", "Garden reception", "/images/design-system/event-garden-reception.png", "Reception", true),
    photo("table", "Gold and ivory table settings", "/images/auth/gala-dinner.jpg", "Reception"),
    photo("cake", "White wedding cake", "/images/vendors/wedding-cake.jpg", "Reception"),
    photo("bar", "Welcome drinks", "/images/vendors/cocktail-bar.jpg", "Reception"),
    photo("flowers", "White blooms and foliage", "/images/design-system/vendor-floral-studio.png", "Styling", true),
  ];
  const populated = { ...event, moodboardBoards: [...(event.moodboardBoards ?? []), { ...board, coverId: photos[0].id }], sections: { ...event.sections, moodboard: [...event.sections.moodboard, ...photos] } };
  let id = 0;
  const deck = buildMoodboardPresentation(populated, { title: "Reception design", recipient: event.clientName || "Chidinma & Tobi", auto: true, selection: "everything", boardIds: [boardId] }, () => `${boardId}:deck:${++id}`, at);
  const styled: MoodboardPresentation = {
    ...deck, cover: { kind: "board", photoId: photos[0].id },
    pages: deck.pages.map(page => page.title === "Styling" ? {
      ...page, title: "Florals for the reception", layout: "notes",
      brief: "Keep the palette to ivory, white and foliage. Use low arrangements on dining tables so guests can see each other. Save the taller arrangements for the entrance and the couple’s table.",
    } : { ...page, title: "Tables & reception", note: "Ivory linens, gold accents and warm light." }),
  };
  return { ...populated, moodboardPresentations: [styled] };
}
