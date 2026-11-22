import type { ControlArea, EventControlRoomData } from "./event-control-room";
export type ControlPostDraft = Pick<ControlArea, "id" | "title" | "pointPerson" | "backup" | "contacts" | "plan">;
/** Drafts change the phone preview without writing to the event or its live reports. */
export function controlRoomPreview(room: EventControlRoomData, drafts: Record<string, ControlPostDraft>): EventControlRoomData {
  const crew = [...room.crew];
  const areas = room.areas.map(post => {
    const draft = drafts[post.id];
    if (!draft) return post;
    const point = draft.pointPerson;
    const crewId = point?.crewId || `post:${post.id}`;
    if (point?.name.trim() && !point.crewId) {
      const person = { id: crewId, name: point.name, phone: point.phone, company: "" };
      const index = crew.findIndex(person => person.id === crewId);
      if (index < 0) crew.push(person); else crew[index] = person;
    }
    return { ...post, ...draft, crewIds: point?.name.trim() ? [crewId] : [] };
  });
  return { ...room, areas, crew };
}
