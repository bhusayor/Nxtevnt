"use client";

import { useSyncExternalStore } from "react";

export type PermissionKind = "CREATE" | "UPDATE" | "DELETE" | "READ";
export type RolePermission = { id: string; name: string; description: string; kind: PermissionKind };
export type PermissionGroup = { id: string; name: string; description: string; security?: boolean; permissions: RolePermission[] };
export type TeamRole = { id: string; name: string; description: string; scope: "all" | "assigned"; permissions: string[]; starter?: boolean };
export type GroupLevel = "none" | "view" | "full" | "custom";

function group(id: string, name: string, description: string, subject: string, kinds: PermissionKind[] = ["CREATE", "UPDATE", "DELETE", "READ"], security = false): PermissionGroup {
  const verbs = { CREATE: "Create", UPDATE: "Update", DELETE: "Delete", READ: "View" };
  return { id, name, description, security, permissions: kinds.map(kind => ({
    id: `${id}.${kind.toLowerCase()}`, kind, name: `${verbs[kind]} ${name}`,
    description: kind === "CREATE" ? `Allows staff to create ${subject}.` : kind === "UPDATE" ? `Allows staff to update ${subject}.` : kind === "DELETE" ? `Allows staff to delete ${subject}.` : `Allows staff to view ${subject}.`,
  })) };
}

// The supplied live-app reference's Clients and Client Reviews wording is retained verbatim.
// Other groups cover the planner areas in this prototype; backend policy is separate.
export const permissionGroups: PermissionGroup[] = [
  group("profile", "Profile", "Manage the business information clients see on your page.", "planner profile information, such as name, email, and contact details", ["UPDATE", "READ"]),
  { id: "clients", name: "Clients", description: "Manage clients, including creating, updating, viewing, and deleting client records.", permissions: [
    { id: "clients.create", name: "Create Clients", kind: "CREATE", description: "Allows staff to create new clients." },
    { id: "clients.update", name: "Update Clients", kind: "UPDATE", description: "Allows staff to update existing client information." },
    { id: "clients.delete", name: "Delete Clients", kind: "DELETE", description: "Allows staff to delete clients." },
    { id: "clients.read", name: "View Clients", kind: "READ", description: "Allows staff to view client details." },
  ] },
  { id: "client-reviews", name: "Client Reviews", description: "Manage reviews left by or about clients, including viewing, editing, and removing them.", permissions: [
    { id: "client-reviews.update", name: "Update Client Reviews", kind: "UPDATE", description: "Allows staff to edit existing client reviews." },
    { id: "client-reviews.delete", name: "Delete Client Reviews", kind: "DELETE", description: "Allows staff to delete client reviews." },
    { id: "client-reviews.read", name: "View Client Reviews", kind: "READ", description: "Allows staff to view client reviews and their ratings." },
  ] },
  { ...group("events", "Events", "Create events and manage their details and planning teams.", "events and their planning details"), permissions: [
    { id: "events.create", name: "Create event", kind: "CREATE", description: "Allows staff to create a new event, separately from editing existing events." },
    ...group("events", "Events", "", "events and their planning details", ["UPDATE", "DELETE", "READ"]).permissions,
  ] },
  group("leads", "Leads & enquiries", "Manage enquiries and prospects before they become events.", "leads, enquiries and prospect records"),
  group("budgets", "Budgets & proposals", "Manage budget items, proposals and vendor payment records.", "event budgets, proposals and payment records"),
  group("invoices", "Invoices & earnings", "Manage client invoices and recorded planning-fee payments.", "client invoices and earnings records"),
  group("vendors", "Vendors & quotes", "Find vendors, request quotes and manage event bookings.", "vendor records, quote requests and bookings"),
  group("vendor-reviews", "Vendor Reviews", "Record and read feedback about vendors on an event.", "vendor reviews"),
  group("tasks", "Tasks & milestones", "Manage tasks, milestones, assignments and team comments.", "tasks, milestones and task comments"),
  group("guests", "Guests", "Manage guest lists, groups, invitations and RSVP responses.", "guest records, groups and invitations"),
  group("notes", "Notes & decisions", "Manage planning notes, questionnaires and decisions.", "notes, questionnaires and decision records"),
  group("files", "Files", "Manage the documents and files attached to events.", "event files and folders"),
  group("website", "Website", "Manage the event website and its guest-facing information.", "event website pages and settings"),
  group("aso-ebi", "Aso ebi", "Manage fabric options, orders and collection arrangements.", "Aso ebi options and orders"),
  group("accommodation", "Accommodation", "Manage room options, reservations and accommodation requests.", "room options and accommodation requests"),
  group("travel", "Visa & travel", "Manage guest travel options, requests and arrangements.", "visa and travel arrangements"),
  group("control-room", "Control room", "Manage day-of posts, crew assignments and reports.", "Control room posts and crew reports"),
  group("templates", "Templates", "Manage reusable questionnaires, budgets and planning templates.", "reusable planning templates"),
  group("agenda", "Agenda & timelines", "Manage activities, schedules and event timings.", "agenda activities and timelines"),
  group("moodboard", "Mood board", "Manage boards, inspiration images and presentations.", "mood boards, images and presentations"),
  group("nimi", "Nimi", "Use Nimi and manage the help she provides for planning.", "Nimi preferences, routines and saved knowledge", ["CREATE", "UPDATE", "DELETE", "READ"]),
  group("team", "Team & roles", "Manage staff, their roles and access to the business.", "team members, roles and permissions", undefined, true),
  group("payment-accounts", "Payment accounts", "Manage the bank accounts clients use to pay invoices.", "payment accounts and default bank details", undefined, true),
  group("wallet", "NXTEVNT wallet", "Manage credits, purchases and credit usage.", "wallet purchases and credit usage", ["CREATE", "UPDATE", "READ"], true),
  group("security", "Sign-in settings", "Manage login details and sign-in protection.", "sign-in email, password and security settings", ["UPDATE", "READ"], true),
];
export const permissionSections = [
  { id: "events", name: "Events", description: "Event planning, guest areas and your team.", groups: ["events", "tasks", "guests", "agenda", "moodboard", "files", "notes", "website", "aso-ebi", "accommodation", "travel", "control-room", "templates", "team"] },
  { id: "finances", name: "Finances", description: "Budgets, vendors, payments and credits.", groups: ["budgets", "invoices", "vendors", "payment-accounts", "wallet"] },
  { id: "communication", name: "Communication", description: "Clients, enquiries, reviews and business communication.", groups: ["clients", "leads", "client-reviews", "vendor-reviews", "profile", "nimi", "security"] },
] as const;

const allPermissionIds = permissionGroups.flatMap(group => group.permissions.map(permission => permission.id));
const permissionIds = new Set(allPermissionIds);
export const starterRoles: TeamRole[] = [
  { id: "super-admin", name: "Super admin", description: "Everything across the business, including deleting and high-security areas.", scope: "all", starter: true, permissions: allPermissionIds },
  { id: "support-assistant", name: "Support assistant", description: "Day-to-day work across all events, without deleting or high-security access.", scope: "all", starter: true, permissions: permissionGroups.filter(group => !group.security).flatMap(group => group.permissions.filter(permission => permission.kind !== "DELETE").map(permission => permission.id)) },
  { id: "event-coordinator", name: "Event coordinator", description: "Tasks, guests, agenda and vendors on assigned events. Budgets are view only.", scope: "assigned", starter: true, permissions: [...["events", "tasks", "guests", "agenda", "vendors"].flatMap(id => permissionGroups.find(group => group.id === id)!.permissions.filter(permission => permission.kind !== "DELETE").map(permission => permission.id)), "budgets.read"] },
];

export function groupLevel(group: PermissionGroup, permissions: readonly string[]): GroupLevel {
  const selected = group.permissions.filter(permission => permissions.includes(permission.id));
  if (!selected.length) return "none";
  if (selected.length === group.permissions.length) return "full";
  if (selected.every(permission => permission.kind === "READ") && group.permissions.filter(permission => permission.kind === "READ").every(permission => permissions.includes(permission.id))) return "view";
  return "custom";
}
export function setGroupLevel(role: TeamRole, group: PermissionGroup, level: Exclude<GroupLevel, "custom">): TeamRole {
  if (role.id === "super-admin") return ownerRole();
  return { ...role, permissions: [...role.permissions.filter(id => !group.permissions.some(permission => permission.id === id)), ...group.permissions.filter(permission => level === "full" || level === "view" && permission.kind === "READ").map(permission => permission.id)] };
}
export function ownerRole(): TeamRole { return { ...starterRoles[0], permissions: [...allPermissionIds] }; }
export function roleForStaff(roles: readonly TeamRole[], detail?: { roleId?: string; role: string; eventScope?: "all"|"assigned" }) {
  const role = detail?.roleId ? roles.find(role => role.id === detail.roleId) : undefined;
  if (role?.id === "super-admin") return ownerRole();
  return role && detail?.eventScope ? {...role,scope:detail.eventScope} : role;
}
export function legacyRole(role: TeamRole): "Lead planner" | "Coordinator" | "Assistant" {
  return role.id === "super-admin" ? "Lead planner" : role.scope === "assigned" ? "Coordinator" : "Assistant";
}
export function legacyPermissions(role: TeamRole): string[] {
  return [["events", "Manage events"], ["budgets", "Manage budgets"], ["guests", "Manage guests"], ["vendors", "Manage vendors"], ["tasks", "Manage tasks"]].filter(([area]) => role.permissions.includes(`${area}.update`)).map(([, label]) => label);
}

const key = "nxtevnt.planner.roles.v1", change = "nxtevnt:planner-roles-changed";
let raw: string | null | undefined, cached: TeamRole[] = starterRoles;
function isRole(value: unknown): value is TeamRole {
  if (!value || typeof value !== "object") return false;
  const role = value as TeamRole;
  return typeof role.id === "string" && typeof role.name === "string" && typeof role.description === "string" && ["all", "assigned"].includes(role.scope) && Array.isArray(role.permissions) && role.permissions.every(id => typeof id === "string" && permissionIds.has(id));
}
export function readTeamRoles(): TeamRole[] {
  if (typeof window === "undefined") return starterRoles;
  try {
    const next = window.localStorage.getItem(key);
    if (next === raw) return cached;
    raw = next;
    const stored: unknown = JSON.parse(next || "null");
    const roles = Array.isArray(stored) ? stored.filter(isRole) : [];
    cached = [...starterRoles.map(starter => starter.id === "super-admin" ? ownerRole() : ({ ...(roles.find(role => role.id === starter.id) || starter), starter: true })), ...roles.filter(role => !starterRoles.some(starter => starter.id === role.id)).map(role => ({ ...role, starter: false }))];
    return cached;
  } catch { raw = undefined; cached = starterRoles; return starterRoles; }
}
function subscribe(callback: () => void) { window.addEventListener(change, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(change, callback); window.removeEventListener("storage", callback); }; }
export function useTeamRoles() { return useSyncExternalStore(subscribe, readTeamRoles, () => starterRoles); }
function requireOwner() { if (window.sessionStorage.getItem("nxtevnt.planner.staff-id") && window.sessionStorage.getItem("nxtevnt.planner.staff-id") !== "owner") throw Error("Only the account owner can change roles."); }
export function saveTeamRole(role: TeamRole) {
  requireOwner();
  if (role.id === "super-admin") throw Error("Super admin is read-only and always has full access. Copy this role to customise it.");
  const name = role.name.trim(), description = role.description.trim(), roles = readTeamRoles();
  if (!isRole(role) || !name || name.length > 60 || description.length > 300) throw Error("Add a role name of up to 60 characters and a description of up to 300 characters.");
  if (roles.some(other => other.id !== role.id && other.name.toLowerCase() === name.toLowerCase())) throw Error("A role with this name already exists.");
  const saved = { ...role, name, description, permissions: [...new Set(role.permissions)], starter: starterRoles.some(starter => starter.id === role.id) };
  window.localStorage.setItem(key, JSON.stringify([...roles.filter(other => other.id !== role.id), saved]));
  raw = undefined; window.dispatchEvent(new Event(change));
  return saved;
}

/** Replace staff references before removing a custom role; publish only a complete change. */
export function deleteTeamRole(id: string, replacementId?: string) {
  requireOwner();
  const roles = readTeamRoles(), role = roles.find(role => role.id === id);
  if (!role) throw Error("This role no longer exists.");
  if (starterRoles.some(role => role.id === id)) throw Error("Starter roles cannot be deleted. You can copy them to create your own.");
  const businessKey = "nxtevnt.planner.business-workspace.v1";
  const snapshot = window.localStorage.getItem(businessKey);
  let store: import("./planner-business-workspace").BusinessWorkspace | undefined;
  if (snapshot) {
    try {
      store = JSON.parse(snapshot);
      if (!store || typeof store !== "object" || !store.staff || typeof store.staff !== "object" || Array.isArray(store.staff) || Object.values(store.staff).some(detail => !detail || typeof detail !== "object")) throw Error();
    } catch { throw Error("Your staff details could not be read. The role has not been deleted."); }
  }
  const assigned = Object.entries(store?.staff || {}).filter(([, detail]) => detail.roleId === id);
  const replacement = roles.find(role => role.id === replacementId && role.id !== id);
  if (assigned.length && !replacement) throw Error("Choose a replacement role for the staff using this role.");
  if (assigned.some(([staffId]) => staffId === "owner")) throw Error("The account owner’s full access cannot be changed.");
  if (store && assigned.length && replacement) {
    const staff = { ...store.staff };
    for (const [staffId, detail] of assigned) staff[staffId] = {
      ...detail, roleId: replacement.id, role: legacyRole(replacement), permissions: legacyPermissions(replacement),
      eventScope: replacement.id === "super-admin" ? "all" : detail.eventScope || replacement.scope,
    };
    const reassigned = new Set(assigned.map(([staffId]) => staffId));
    const next = { ...store, staff, checkIns: (store.checkIns || []).map(record => record.sharedWith && reassigned.has(record.sharedWith) && staff[record.sharedWith]?.role !== "Lead planner" ? { ...record, sharedWith: undefined } : record) };
    window.localStorage.setItem(businessKey, JSON.stringify(next));
  }
  try { window.localStorage.setItem(key, JSON.stringify(roles.filter(role => role.id !== id))); }
  catch (problem) {
    if (assigned.length && snapshot !== null) window.localStorage.setItem(businessKey, snapshot);
    throw problem;
  }
  raw = undefined;
  if (assigned.length) window.dispatchEvent(new Event("nxtevnt:business-workspace-changed"));
  window.dispatchEvent(new Event(change));
}
