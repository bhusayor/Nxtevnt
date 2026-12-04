export type OptionalWorkspaceSection = "guests" | "agenda" | "website" | "aso-ebi" | "accommodation" | "visa-travel" | "control-room";
export type WorkspaceSection = "overview" | "notes" | "proposal" | "tasks" | "moodboard" | "files" | "people-access" | OptionalWorkspaceSection;

export const defaultVisibleEventTabs: OptionalWorkspaceSection[] = ["guests", "agenda"];
export const premiumTabList = "Guest website, Aso ebi, Accommodation, Visa & Travel and Control room";

export function visibleEventTabs(value?: OptionalWorkspaceSection[]): OptionalWorkspaceSection[] {
  return value ?? defaultVisibleEventTabs;
}

export function workspaceSection(value?: string): WorkspaceSection {
  if (value === "budget" || value === "budget-proposal") return "proposal";
  if (value === "decisions") return "notes";
  return ["overview", "notes", "proposal", "tasks", "moodboard", "files", "guests", "agenda", "website", "aso-ebi", "accommodation", "visa-travel", "control-room", "people-access"].includes(value || "") ? value as WorkspaceSection : "overview";
}

export function budgetWorkspaceTab(section?: string, tab?: string) {
  if (tab === "bookings" || tab === "payments" || tab === "quotes") return tab;
  if (tab === "proposals" || tab === "proposal") return "proposals";
  if (tab === "budget" || section === "budget") return "budget";
  return section === "proposal" ? "proposals" : "budget";
}
