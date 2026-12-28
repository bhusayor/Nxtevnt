"use client";

import { useMemo, useSyncExternalStore } from "react";
import { eventControlRoom, type ControlArea } from "./event-control-room";
import type { PlannerEvent } from "./planner-events";

export type ControlTemplatePost = Pick<ControlArea, "title" | "detail" | "plan" | "shown" | "pinned" | "suggestionId">;
export type ControlRoomTemplate = { id: string; name: string; createdAt: string; posts: ControlTemplatePost[] };
const key = "nxtevnt.control-room.templates.v1";
const changeEvent = "nxtevnt:control-room-templates-changed";

function templatePost({ title, detail, plan, shown, pinned, suggestionId }: ControlTemplatePost): ControlTemplatePost {
  return { title, detail, plan, shown, pinned, suggestionId };
}

function parseTemplates(raw: string): ControlRoomTemplate[] {
  const entries: unknown = JSON.parse(raw);
  if (!Array.isArray(entries)) throw Error("Couldn’t read your Control room templates.");
  return entries.filter((item): item is ControlRoomTemplate => Boolean(item && typeof item.id === "string" &&
    typeof item.name === "string" && Array.isArray(item.posts) && item.posts.every((post: ControlTemplatePost) => post && typeof post.title === "string")))
    .map(({ id, name, createdAt, posts }) => ({ id, name, createdAt, posts: posts.map(templatePost) }));
}

function snapshot() {
  if (typeof window === "undefined") return "[]";
  try { return window.localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}

function readSnapshot(raw: string) {
  try { return parseTemplates(raw); } catch { return []; }
}

function subscribe(notify: () => void) {
  function storageChanged(event: StorageEvent) { if (event.key === key || event.key === null) notify(); }
  window.addEventListener(changeEvent, notify);
  window.addEventListener("storage", storageChanged);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("storage", storageChanged);
  };
}

export function readControlTemplates() { return readSnapshot(snapshot()); }

export function useControlTemplates() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => readSnapshot(raw), [raw]);
}

function writeTemplates(templates: ControlRoomTemplate[]) {
  window.localStorage.setItem(key, JSON.stringify(templates));
  window.dispatchEvent(new Event(changeEvent));
}

function templateName(name: string, templates: ControlRoomTemplate[], currentId?: string) {
  const clean = name.trim();
  if (!clean || clean.length > 80) throw Error("Give the template a name of 1–80 characters.");
  if (templates.some(item => item.id !== currentId && item.name.toLowerCase() === clean.toLowerCase())) {
    throw Error("A template with this name already exists.");
  }
  return clean;
}

export function saveControlTemplate(event: PlannerEvent, name: string) {
  const posts = eventControlRoom(event).areas;
  if (!posts.length) throw Error("Add a post before saving a template.");
  const templates = parseTemplates(window.localStorage.getItem(key) ?? "[]");
  const template: ControlRoomTemplate = {
    id: crypto.randomUUID(),
    name: templateName(name, templates),
    createdAt: new Date().toISOString(),
    posts: posts.map(templatePost),
  };
  writeTemplates([...templates, template]);
  return template;
}

export function updateControlTemplate(previous: ControlRoomTemplate, name: string, editedPosts?: ControlTemplatePost[]) {
  const templates = parseTemplates(window.localStorage.getItem(key) ?? "[]");
  const current = templates.find(item => item.id === previous.id);
  if (!current || JSON.stringify(current) !== JSON.stringify(previous)) throw Error("This template changed. Open it again before saving.");
  const posts = editedPosts?.map(post => templatePost({ ...post, title: post.title.trim(), plan: post.plan?.trim() })) ?? current.posts;
  if (editedPosts) {
    if (!posts.length) throw Error("Keep at least one post in the template.");
    if (posts.some(post => !post.title || post.title.length > 100 || (post.plan?.length ?? 0) > 2_000)) {
      throw Error("Use post names of 1–100 characters and plans of up to 2,000 characters.");
    }
    const names = new Set(posts.map(post => post.title.toLowerCase()));
    if (names.size !== posts.length) throw Error("Give each post a different name.");
  }
  const next = { ...current, name: templateName(name, templates, current.id), posts };
  writeTemplates(templates.map(item => item.id === current.id ? next : item));
  return next;
}

export function deleteControlTemplate(id: string) {
  const templates = parseTemplates(window.localStorage.getItem(key) ?? "[]");
  if (templates.some(item => item.id === id)) writeTemplates(templates.filter(item => item.id !== id));
}

export function applyControlTemplate(event: PlannerEvent, template: ControlRoomTemplate): PlannerEvent {
  if (event.cancelledAt || event.stage === "prospect" || event.tier !== "premium") throw Error("Use templates on active Premium events.");
  if (!template.posts.length || template.posts.some(post => !post.title?.trim() || post.title.length > 100)) throw Error("This template has no valid posts.");
  const room = eventControlRoom(event);
  const names = new Set(room.areas.map(area => area.title.trim().toLowerCase()));
  const posts = template.posts.flatMap(post => {
    const title = post.title.trim();
    const name = title.toLowerCase();
    if (names.has(name)) return [];
    names.add(name);
    return [{ ...templatePost(post), title, id: crypto.randomUUID(), crewIds: [], escalationName: "", escalationPhone: "", note: "", shown: post.shown !== false }];
  });
  const areas = [...room.areas, ...posts];
  return { ...event, controlRoom: { ...room, areas: [...areas.filter(area => area.pinned), ...areas.filter(area => !area.pinned)] } };
}

export function createControlTemplate(name: string, input: ControlTemplatePost[]) {
  const templates = parseTemplates(window.localStorage.getItem(key) ?? "[]");
  const posts = input.map(post => templatePost({ ...post, title: post.title.trim(), plan: post.plan?.trim(), detail: post.detail.trim() }));
  if (!posts.length || posts.some(post => !post.title || post.title.length > 100 || (post.plan?.length ?? 0) > 2000)) throw Error("Add a named post with a backup plan of up to 2,000 characters.");
  if (new Set(posts.map(post=>post.title.toLowerCase())).size !== posts.length) throw Error("Give each post a different name.");
  const template:ControlRoomTemplate = { id: crypto.randomUUID(), name: templateName(name,templates), createdAt: new Date().toISOString(), posts };
  writeTemplates([...templates,template]); return template;
}
