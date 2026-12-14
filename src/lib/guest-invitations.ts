import type { GuestInvitationMotion, GuestInvitationOptions, GuestMessageChannel, GuestMessageKind, GuestMessageRun, GuestWebsiteDesign } from "./event-guests";
import { serviceBookingUrl } from "./guest-services";
import type { PlannerEvent } from "./planner-events";

export const invitationMotions: { value: GuestInvitationMotion; label: string }[] = [
  { value: "reveal", label: "Soft reveal" },
  { value: "lights", label: "Golden lights" },
  { value: "sweep", label: "Curtain opening" },
];

export const guestWebsiteDesigns = {
  classic: { label: "Classic", motion: "reveal" },
  golden: { label: "Golden evening", motion: "lights" },
  modern: { label: "Modern", motion: "sweep" },
} satisfies Record<GuestWebsiteDesign, { label: string; motion: GuestInvitationMotion }>;

export type InvitationEvent = Pick<PlannerEvent, "name" | "date" | "location" | "city" | "guestWebsiteUrl" | "guestWebsiteDesign">;
type InvitationKind = "Invitation" | "Save the date";
export type AnimatedInvitation = {
  kind: InvitationKind;
  title: string;
  date: string;
  venue: string;
  appearance: NonNullable<GuestInvitationOptions["appearance"]>;
  motion: GuestInvitationMotion;
};

export function canAnimateInvitation(kind: GuestMessageKind): kind is InvitationKind {
  return kind === "Invitation" || kind === "Save the date";
}

export function animatedInvitation(event: InvitationEvent, kind: GuestMessageKind, options: GuestInvitationOptions): AnimatedInvitation | undefined {
  if (!canAnimateInvitation(kind) || !options.animation) return;
  const websiteDesign = guestWebsiteDesigns[event.guestWebsiteDesign ?? "classic"] ?? guestWebsiteDesigns.classic;
  return {
    kind,
    title: event.name,
    date: event.date,
    venue: event.location || event.city || "To be confirmed",
    appearance: options.appearance ?? "site",
    motion: options.animation === "theme" ? websiteDesign.motion : options.animation,
  };
}

export function invitationWebsiteUrl(event: InvitationEvent, kind: GuestMessageKind, options: GuestInvitationOptions) {
  return canAnimateInvitation(kind) && options.includeWebsiteLink !== false ? serviceBookingUrl(event.guestWebsiteUrl ?? "") : null;
}

export function invitationPlaybackPath(invitation: AnimatedInvitation) {
  const details = new URLSearchParams(invitation);
  return `/guest/invitation#${details}`;
}

export function readAnimatedInvitation(hash: string): AnimatedInvitation | null {
  const details = new URLSearchParams(hash.slice(1));
  const title = details.get("title"), date = details.get("date"), venue = details.get("venue");
  const kind = details.get("kind"), appearance = details.get("appearance"), motion = invitationMotions.find(option => option.value === details.get("motion"))?.value;
  if (!title?.trim() || !date || !venue?.trim() || !motion || (kind !== "Invitation" && kind !== "Save the date") || (appearance !== "site" && appearance !== "custom")) return null;
  return { kind, title, date, venue, appearance, motion };
}

type GuestDelivery = GuestInvitationOptions & { kind: GuestMessageKind; body: string };

export function guestDeliveryBody(message: GuestDelivery, origin: string, eventId: string, event?: InvitationEvent) {
  const delivery = guestMessageDelivery(message, origin, eventId, [], event);
  return delivery.body;
}

export function guestMessageDelivery(message: GuestDelivery, origin: string, eventId: string, channels: readonly GuestMessageChannel[], event?: InvitationEvent): Pick<GuestMessageRun, "body" | "animatedDelivery"> {
  const paragraphs = [message.body.trim()];
  const rsvpPath = `/guest/${encodeURIComponent(eventId)}/rsvp`;
  if ((message.kind === "Invitation" || message.kind === "Reminder") && !message.body.includes(rsvpPath)) {
    paragraphs.push(`RSVP: ${origin}${rsvpPath}`);
  }
  if (event) {
    const website = invitationWebsiteUrl(event, message.kind, message);
    if (website && !message.body.includes(website)) paragraphs.push(`Guest website: ${website}`);
  }
  const text = paragraphs.join("\n\n");
  const animation = event && animatedInvitation(event, message.kind, message);
  if (!animation) return { body: text };

  const playbackUrl = `${origin}${invitationPlaybackPath(animation)}`;
  const animatedDelivery: NonNullable<GuestMessageRun["animatedDelivery"]> = { message: text, playbackUrl };
  if (channels.includes("Email")) {
    const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const email = paragraphs.map(paragraph => {
      const action = /^(RSVP|Guest website): (https?:\/\/\S+)$/.exec(paragraph);
      if (action) return `<p><a href="${escapeHtml(action[2])}">${action[1] === "RSVP" ? "Respond to the invitation" : "Visit the guest website"}</a></p>`;
      return `<p>${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`;
    }).join("");
    animatedDelivery.emailHtml = `<div style="font-family:Arial,sans-serif;color:#20332a;line-height:1.6">${email}<p><a href="${escapeHtml(playbackUrl)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#234c3d;color:#fff;font-weight:bold;text-decoration:none">Play invitation</a></p></div>`;
  }
  return { body: `${text}\n\nPlay invitation: ${playbackUrl}`, animatedDelivery };
}
