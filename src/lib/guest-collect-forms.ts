import { emptyGuestWorkspace, type GuestCollectForm, type GuestWorkspaceData } from "./event-guests";

export const defaultCollectFormId = "default";
export function guestCollectForms(data: GuestWorkspaceData): GuestCollectForm[] {
  return data.collectForms?.length ? data.collectForms : [{ id: defaultCollectFormId, name: "Guest details", createdAt: "", updatedAt: "", questions: data.questions, settings: data.collector }];
}
export function collectFormData(data: GuestWorkspaceData, id: string) {
  const form = guestCollectForms(data).find(form => form.id === id);
  if (!form) throw Error("This Collect form is no longer available.");
  return { ...data, questions: form.questions, collector: form.settings, collectorResponses: data.collectorResponses.filter(response => (response.formId || defaultCollectFormId) === id) };
}
export function updateCollectForm(data: GuestWorkspaceData, id: string, recipe: (current: GuestWorkspaceData) => GuestWorkspaceData): GuestWorkspaceData {
  const forms = guestCollectForms(data), form = forms.find(form => form.id === id);
  if (!form) throw Error("This Collect form is no longer available.");
  const next = recipe(collectFormData(data, id));
  return { ...data, guests: next.guests, collectForms: forms.map(form => form.id === id ? { ...form, questions: next.questions, settings: next.collector, updatedAt: new Date().toISOString() } : form), questions: id === defaultCollectFormId ? next.questions : data.questions, collector: id === defaultCollectFormId ? next.collector : data.collector, collectorResponses: [...data.collectorResponses.filter(response => (response.formId || defaultCollectFormId) !== id), ...next.collectorResponses.map(response => ({ ...response, formId: id }))] };
}
export function createCollectForm(data: GuestWorkspaceData, premium: boolean, name: string, id = crypto.randomUUID()): GuestWorkspaceData {
  const forms = guestCollectForms(data), title = name.trim();
  if (!premium && forms.length >= 1) throw Error("One Collect form is included. Upgrade this event to Premium for additional forms.");
  if (!title || title.length > 80) throw Error("Give the form a name of 1–80 characters.");
  if (forms.some(form => form.id === id || form.name.toLowerCase() === title.toLowerCase())) throw Error("A form with this name already exists.");
  const empty = emptyGuestWorkspace(), now = new Date().toISOString();
  return { ...data, collectForms: [...forms, { id, name: title, createdAt: now, updatedAt: now, questions: empty.questions, settings: empty.collector }] };
}
export function renameCollectForm(data: GuestWorkspaceData, id: string, name: string) {
  const forms = guestCollectForms(data), title = name.trim();
  if (!title || title.length > 80 || forms.some(form => form.id !== id && form.name.toLowerCase() === title.toLowerCase())) throw Error("Use a unique form name of 1–80 characters.");
  return { ...data, collectForms: forms.map(form => form.id === id ? { ...form, name: title, updatedAt: new Date().toISOString() } : form) };
}
export function collectBranding(settings: GuestWorkspaceData["collector"], websiteColor = "#255646") {
  const branding = settings.branding;
  return { logo: /^data:image\/(?:jpeg|png|webp);base64,/.test(branding?.logo || "") ? branding!.logo : "", color: branding?.matchWebsite !== false ? websiteColor : /^#[\da-f]{6}$/i.test(branding.color) ? branding.color : websiteColor, matchWebsite: branding?.matchWebsite !== false };
}
