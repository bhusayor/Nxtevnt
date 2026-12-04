export function creditReturnPath(value: unknown) {
  if (typeof value !== "string") return undefined;
  const [path] = value.split("?", 1);
  if (path === "/planner/create-event" || /^\/planner\/events\/(?:[A-Za-z0-9_-]|%[\dA-Fa-f]{2})+(?:\/budget)?$/.test(path)) return value;
}

export function creditDraftKey(flow: "convert" | "compose", eventId: string) {
  return `nxtevnt.planner.credit-return.${flow}.${eventId}`;
}

export function readCreditDraft<T>(key: string): T | null {
  try { return JSON.parse(window.sessionStorage.getItem(key) || "null") as T | null; }
  catch { return null; }
}

export function clearCreditDraft(key: string) {
  try { window.sessionStorage.removeItem(key); }
  catch { /* The draft is only read on the credit return route. */ }
}
