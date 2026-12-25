"use client";

import { useSyncExternalStore } from "react";
import type { EventItem, TaskComment } from "./planner-events";

const storageKey = "nxtevnt.planner.task-comment-reads.v1";
const changedEvent = "nxtevnt:task-comments-read";
type ReadStore = Record<string, string[]>;

export function taskCommentViewer() {
  if (typeof window === "undefined") return "Amaka Okafor";
  try {
    return window.localStorage.getItem("nxtevnt.planner.owner-display-name.v1")?.trim()
      || window.sessionStorage?.getItem("nxtevnt-signup-name")?.trim() || "Amaka Okafor";
  } catch { return "Amaka Okafor"; }
}
function readKey(eventId: string, taskId: string, viewer: string) {
  return JSON.stringify([viewer.toLowerCase(), eventId, taskId]);
}
function parse(raw: string): ReadStore {
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every(id => typeof id === "string")));
  } catch { return {}; }
}
function rawReads() {
  try { return window.localStorage.getItem(storageKey) || "{}"; } catch { return "{}"; }
}
function snapshot() { return JSON.stringify([taskCommentViewer(), rawReads()]); }
const serverSnapshot = () => '["Amaka Okafor","{}"]';
function subscribe(callback: () => void) {
  window.addEventListener(changedEvent, callback);
  window.addEventListener("storage", callback);
  window.addEventListener("nxtevnt:planner-team-changed", callback);
  return () => {
    window.removeEventListener(changedEvent, callback);
    window.removeEventListener("storage", callback);
    window.removeEventListener("nxtevnt:planner-team-changed", callback);
  };
}
export function orderedTaskComments(comments: readonly TaskComment[] = []) {
  return [...comments].sort((a, b) => {
    const first = Date.parse(a.createdAt), second = Date.parse(b.createdAt);
    return (Number.isFinite(first) ? first : 0) - (Number.isFinite(second) ? second : 0);
  });
}
export function unreadTaskComments(task: EventItem, readIds: readonly string[], viewer: string) {
  const read = new Set(readIds);
  return (task.comments || []).filter(comment => !read.has(comment.id)
    && ![viewer.trim().toLowerCase(), "you"].includes(comment.author.trim().toLowerCase()));
}
export function taskCommentRole(comment: TaskComment, clientName?: string) {
  if (comment.authorRole) return comment.authorRole === "client" ? "Client" : "Team";
  const name = comment.author.trim().toLowerCase();
  return name === "client" || Boolean(clientName && name === clientName.trim().toLowerCase()) ? "Client" : "Team";
}
/** Read receipts belong to the viewer; they never change the task or its conversation. */
export function markTaskCommentsRead(eventId: string, task: EventItem, viewer = taskCommentViewer()) {
  if (typeof window === "undefined" || !task.comments?.length) return;
  const store = parse(rawReads()), key = readKey(eventId, task.id, viewer);
  const previous = store[key] || [], ids = [...new Set([...previous, ...task.comments.map(comment => comment.id)])];
  if (ids.length === previous.length) return;
  window.localStorage.setItem(storageKey, JSON.stringify({ ...store, [key]: ids }));
  window.dispatchEvent(new Event(changedEvent));
}
export function useTaskCommentState(eventId: string | undefined, task: EventItem) {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [viewer, raw] = JSON.parse(value) as [string, string];
  const read = eventId ? parse(raw)[readKey(eventId, task.id, viewer)] || [] : [];
  return { viewer, unread: unreadTaskComments(task, read, viewer) };
}
export function taskCommentTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).replace(/am|pm/g, part => part.toUpperCase());
}
