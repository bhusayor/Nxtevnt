"use client";
import { eventControlRoom, type ControlArea } from "./event-control-room";
import type { PlannerEvent } from "./planner-events";
export type ControlRoomTemplate = { id: string; name: string; createdAt: string; posts: Pick<ControlArea, "title" | "detail" | "plan" | "shown" | "pinned" | "suggestionId">[] };
const key = "nxtevnt.control-room.templates.v1";
export function readControlTemplates(): ControlRoomTemplate[] {
  try { const parsed: unknown = JSON.parse(window.localStorage.getItem(key) || "[]");return Array.isArray(parsed) ? parsed.filter((item): item is ControlRoomTemplate => Boolean(item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.posts))) : []; } catch { return []; }
}
export function saveControlTemplate(event: PlannerEvent, name: string) {
  const title = name.trim(), posts = eventControlRoom(event).areas;
  if (!title || title.length > 80 || !posts.length) throw Error("Add posts and give the template a name of 1–80 characters.");
  const templates = readControlTemplates();
  if (templates.some(item => item.name.toLowerCase() === title.toLowerCase())) throw Error("A template with this name already exists.");
  const template: ControlRoomTemplate = { id: crypto.randomUUID(), name: title, createdAt: new Date().toISOString(), posts: posts.map(post => ({ title: post.title, detail: post.detail, plan: post.plan, shown: post.shown, pinned: post.pinned, suggestionId: post.suggestionId })) };
  window.localStorage.setItem(key, JSON.stringify([...templates, template]));return template;
}
export function applyControlTemplate(event: PlannerEvent, template: ControlRoomTemplate): PlannerEvent {
  if (event.cancelledAt || event.stage === "prospect" || event.tier !== "premium") throw Error("Use templates on active Premium events.");
  if (!template.posts.length || template.posts.some(post => !post.title?.trim() || post.title.length > 100)) throw Error("This template has no valid posts.");
  const room = eventControlRoom(event);
  // Append safely: never overwrite posts, contacts, reports, access settings or crew already on this event.
  const names = new Set(room.areas.map(area => area.title.trim().toLowerCase()));
  const posts = template.posts.filter(post => { const name = post.title.trim().toLowerCase(); if (names.has(name)) return false; names.add(name); return true; }).map(post => ({ ...post, id: crypto.randomUUID(), crewIds: [], escalationName: "", escalationPhone: "", note: "", shown: post.shown !== false }));
  const areas = [...room.areas, ...posts];
  return { ...event, controlRoom: { ...room, areas: [...areas.filter(area=>area.pinned), ...areas.filter(area=>!area.pinned)] } };
}
