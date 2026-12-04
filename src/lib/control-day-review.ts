import type { EventControlRoomData } from "./event-control-room";

type ControlIssue = {
  id: string;
  post: string;
  raisedAt: string;
  raisedBy: string;
  note: string;
  priority: "watching" | "help-now";
  closedAt?: string;
  assignee?: string;
  handledBy?: string;
};

export type ControlDayReview = {
  id: string;
  endedAt: string;
  liveMs: number;
  crewCount: number;
  issues: ControlIssue[];
};

export function buildControlDayReview(room: EventControlRoomData, now: number): ControlDayReview {
  const stop = room.stopsAt ? Date.parse(room.stopsAt) : now;
  const liveUntil = Math.min(now, Number.isFinite(stop) ? stop : now);
  const entries = [...room.activity].reverse()
    .filter(item => (!room.startedAt || item.at >= room.startedAt) && Date.parse(item.at) <= liveUntil)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const started = Date.parse(room.startedAt || entries[0]?.at || new Date(liveUntil).toISOString());
  const currentPause = room.pausedAt ? Math.max(0, liveUntil - Date.parse(room.pausedAt)) : 0;
  const crew = new Set<string>();
  const open = new Map<string, ControlIssue>();
  const issues: ControlIssue[] = [];

  for (const entry of entries) {
    if ("kind" in entry) {
      crew.add(entry.crewId);
      continue;
    }
    const issue = open.get(entry.areaId);
    if (entry.action === "help-claimed") {
      if (issue) issue.assignee = entry.by;
    } else if (entry.status === "help-now" || entry.status === "watching") {
      if (issue) {
        if (entry.note) issue.note = entry.note;
        if (entry.status === "help-now") issue.priority = entry.status;
        continue;
      }
      const raised = { id: entry.id, post: entry.areaTitle, raisedAt: entry.at, raisedBy: entry.by, note: entry.note, priority: entry.status };
      open.set(entry.areaId, raised);
      issues.push(raised);
    } else if (issue) {
      issue.closedAt = entry.at;
      issue.handledBy = entry.by;
      open.delete(entry.areaId);
    }
  }

  return {
    id: crypto.randomUUID(), endedAt: new Date(liveUntil).toISOString(),
    liveMs: Math.max(0, liveUntil - started - (room.pausedMs || 0) - currentPause),
    crewCount: crew.size, issues,
  };
}

export function controlReviewDuration(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  if (minutes === 0) return "Under 1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`;
}

export function controlReviewSummary(review: ControlDayReview, zone: string) {
  const handled = review.issues.filter(issue => issue.handledBy).length;
  const metrics = [
    { label: "Live for", value: controlReviewDuration(review.liveMs) },
    { label: "On the board", value: `${review.crewCount} ${review.crewCount === 1 ? "person" : "people"}` },
    { label: "Raised", value: String(review.issues.length) },
    { label: "Handled", value: String(handled) },
  ];
  const issues = review.issues.map(issue => ({
    ...issue,
    time: new Date(issue.raisedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone }),
    duration: Math.max(0, Date.parse(issue.closedAt || review.endedAt) - Date.parse(issue.raisedAt)),
    status: issue.handledBy ? "Handled" : "Open at close",
    priorityLabel: issue.priority === "help-now" ? "Help now" : "Watching",
  }));
  const longest = issues.reduce<typeof issues[number] | undefined>((current, issue) => !current || issue.duration > current.duration ? issue : current, undefined);
  const longestPerson = longest?.assignee || longest?.handledBy;
  const longestOpen = longest ? `${longest.post}, ${controlReviewDuration(longest.duration).toLowerCase()}${longestPerson ? ` (${longestPerson})` : ""}` : "";
  return { metrics, issues, longestOpen };
}
