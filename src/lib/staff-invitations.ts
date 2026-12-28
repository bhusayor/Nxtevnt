"use client";
import { businessViewer, readBusinessWorkspace, rolePermissions, type StaffDetail } from "./planner-business-workspace";
import { normaliseStaffEventIds } from "./staff-event-assignments";
import { legacyPermissions, legacyRole, readTeamRoles } from "./planner-roles";
import { validatePayrollSettings, type StaffPayrollSettings } from "./staff-payroll";
import { currencies } from "./planner-budget";
import type { PlannerTeamMember } from "./planner-team";

export const staffNimiDefaults = { weekly: 0.25, monthly: 0.50 };
export type StaffInvitationDraft = {
  name: string; email: string; role: string; eventScope: "assigned" | "all"; assignedEventIds?: string[];
  nimiEnabled: boolean; nimiWeekly: string; nimiMonthly: string;
  salary: string; currency: string; nextPayDate: string;
  frequency: StaffPayrollSettings["frequency"]; contractEnd: string; notes: string;
};
export function emptyStaffInvitation(currency = "NGN"): StaffInvitationDraft { return { name:"",email:"",role:"legacy:Assistant",eventScope:"assigned",assignedEventIds:[],nimiEnabled:true,nimiWeekly:String(staffNimiDefaults.weekly),nimiMonthly:String(staffNimiDefaults.monthly),salary:"",currency,nextPayDate:"",frequency:"monthly",contractEnd:"",notes:"" }; }
const teamKey = "nxtevnt.planner.team.v1", businessKey = "nxtevnt.planner.business-workspace.v1";
export function prepareStaffInvitation(draft: StaffInvitationDraft): PlannerTeamMember {
  if (businessViewer() !== "owner") throw Error("Only the owner can invite staff.");
  const name = draft.name.trim().replace(/\s+/g," "), email = draft.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 80) throw Error("Enter a full name between 2 and 80 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Error("Enter a valid email address.");
  if (!["all","assigned"].includes(draft.eventScope)) throw Error("Choose which events this person can see.");
  const role = readTeamRoles().find(role => role.id === draft.role);
  const legacy = draft.role.replace("legacy:", "") as StaffDetail["role"];
  if (!role && (!draft.role.startsWith("legacy:") || !rolePermissions[legacy])) throw Error("Choose an existing role.");
  const assignedEventIds = normaliseStaffEventIds(draft.assignedEventIds);
  const salary = draft.salary.trim() ? Number(draft.salary) : 0;
  if (!currencies.some(currency=>currency.code===draft.currency)) throw Error("Choose a supported currency.");
  if (!Number.isFinite(salary) || salary < 0) throw Error("Enter a valid salary, or leave it empty.");
  if (draft.notes.length > 3000) throw Error("Keep notes within 3,000 characters.");
  if (draft.nimiEnabled && (!draft.nimiWeekly.trim() || !draft.nimiMonthly.trim() || !Number.isFinite(Number(draft.nimiWeekly)) || !Number.isFinite(Number(draft.nimiMonthly)) || Number(draft.nimiWeekly) <= 0 || Number(draft.nimiMonthly) <= 0)) throw Error("Set a weekly and monthly Nimi limit above zero, or switch Nimi off.");
  const payroll: StaffPayrollSettings = { status:"invited",frequency:draft.frequency,nimiWeeklyLimit:draft.nimiEnabled?Number(draft.nimiWeekly):0,nimiMonthlyLimit:draft.nimiEnabled?Number(draft.nimiMonthly):0,nextPayDate:draft.nextPayDate||undefined,contractEnd:draft.frequency==="contract"?draft.contractEnd||undefined:undefined };
  validatePayrollSettings(payroll);
  const snapshot = window.localStorage.getItem(teamKey), workspaceSnapshot = window.localStorage.getItem(businessKey);
  let members: PlannerTeamMember[];
  try { const parsed:unknown = JSON.parse(snapshot || "[]"); if (!Array.isArray(parsed) || parsed.some(person=>!person || typeof person.name!=="string" || typeof person.id!=="string")) throw Error(); members = parsed; } catch { throw Error("Your team could not be read. No invitation was added."); }
  const store = readBusinessWorkspace();
  if (workspaceSnapshot) { try { const parsed = JSON.parse(workspaceSnapshot); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw Error(); } catch { throw Error("Your staff details could not be read. No invitation was added."); } }
  const ownerName = window.localStorage.getItem("nxtevnt.planner.owner-display-name.v1") || window.sessionStorage.getItem("nxtevnt-signup-name") || "Amaka Okafor";
  if ([ownerName,...members.map(person=>person.name)].some(value=>value.trim().toLowerCase()===name.toLowerCase())) throw Error("That name is already in your team.");
  if (Object.values(store.staff).some(detail=>detail.email?.trim().toLowerCase()===email)) throw Error("This email is already on your team.");
  const member = { id:crypto.randomUUID(),name,createdAt:new Date().toISOString() };
  const detail: StaffDetail = { roleId:role?.id,role:role?legacyRole(role):legacy,email,salary,currency:draft.currency,permissions:role?legacyPermissions(role):[...rolePermissions[legacy]],eventScope:role?.id === "super-admin" ? "all" : draft.eventScope,assignedEventIds,payroll,notes:draft.notes.trim(),invitation:{preparedAt:member.createdAt,delivery:"not-sent"} };
  // Commit both stores before notifying subscribers. Roll back the first write if the second fails.
  window.localStorage.setItem(businessKey,JSON.stringify({...store,staff:{...store.staff,[member.id]:detail}}));
  try { window.localStorage.setItem(teamKey,JSON.stringify([...members,member])); } catch(problem) { if(workspaceSnapshot===null)window.localStorage.removeItem(businessKey);else window.localStorage.setItem(businessKey,workspaceSnapshot); throw problem; }
  window.dispatchEvent(new Event("nxtevnt:business-workspace-changed"));
  window.dispatchEvent(new Event("nxtevnt:planner-team-changed"));
  return member;
}
