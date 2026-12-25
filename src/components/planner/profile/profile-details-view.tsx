"use client";

import { useState, type ReactNode } from "react";
import { CalendarDays, FileText, ImageIcon, MessageSquareText, ReceiptText, Plus, Store } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { getBudgetAttachment } from "@/lib/budget-attachments";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { specialtyTone, type PlannerProfile } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { ProfileSection, type ProfileUpdate } from "./profile-fields";
import { ProfileLocation } from "./profile-location";

export type ProfileEditTarget = "about" | "specialties" | "contact" | "package" | "rate-create" | "rate-upload" | "consultation" | "booking" | "identity" | "fees";

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-sm font-medium text-text-tertiary">{label}</dt><dd className="mt-2 whitespace-pre-wrap break-words text-base leading-7 text-text-primary">{value || <span className="text-text-tertiary">Not added</span>}</dd></div>;
}

export function ProfileDetailsView({ profile, tab, onEdit, update, editingTarget, editor }: { profile: PlannerProfile; tab: "Business info" | "Services" | "Booking"; onEdit: (target: ProfileEditTarget, addPackage?: boolean) => void; update: ProfileUpdate; editingTarget?: ProfileEditTarget; editor?: ReactNode }) {
  const editAction = (target: ProfileEditTarget) => <Button type="button" size="sm" variant="outline" onClick={() => onEdit(target)}>Edit {target === "contact" ? "contact details" : target === "about" ? "introduction" : target === "package" ? "packages" : target === "rate-create" ? "rate card" : target === "booking" ? "booking options" : target}</Button>;
  const [error, setError] = useState("");
  async function downloadRate() {
    if (!profile.rateCard.document) return;
    try { const file = await getBudgetAttachment(profile.rateCard.document.id); if (!file) throw new Error("This document is no longer in this browser. Use Upload rate card to upload it again."); const url = URL.createObjectURL(file); const link = document.createElement("a"); link.href = url; link.download = profile.rateCard.document.name; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1500); setError(""); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "This rate card couldn’t be opened."); }
  }
  if (tab === "Business info") return <div className="space-y-5">
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="lg:order-2"><ProfileLocation profile={profile} update={update} /></div>
      <div className="space-y-5">
        {(editingTarget === "about") ? editor : <ProfileSection title="About your business" action={editAction("about")} icon={Store}><p className="whitespace-pre-wrap text-sm leading-7 text-text-secondary">{profile.about || "Your business introduction will appear here."}</p></ProfileSection>}
        {(editingTarget === "specialties") ? editor : <ProfileSection title="Specialties" action={editAction("specialties")} icon={ImageIcon}><div className="flex flex-wrap gap-2">{profile.specialties.length ? profile.specialties.map((value) => <span key={value} className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", specialtyTone(value))}>{value}</span>) : <p className="text-sm text-text-tertiary">No specialties added yet.</p>}</div></ProfileSection>}
      </div>
    </div>
    {(editingTarget === "contact") ? editor : <ProfileSection title="Social & contact" action={editAction("contact")} icon={MessageSquareText}><dl className="grid gap-6 sm:grid-cols-2"><Detail label="Instagram" value={profile.instagram ? `@${profile.instagram}` : ""} /><Detail label="Business email" value={profile.email} /><Detail label="Contact number" value={profile.phone} /><Detail label="Website" value={profile.website} /></dl></ProfileSection>}
  </div>;
  if (tab === "Services") {
    const consultation = profile.consultation;
    const account = profile.accounts.find((item) => item.id === consultation.bankAccountId);
    return <div className="space-y-5">{(editingTarget === "package") ? editor : <ProfileSection title="Packages & pricing" icon={ReceiptText} action={<div className="flex flex-wrap gap-2">{editAction("package")}<Button type="button" variant="outline" size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => onEdit("package", true)}>Add package</Button></div>}><div className="grid gap-4 sm:grid-cols-2">{profile.packages.map((item) => <article key={item.id} className="rounded-xl border border-border-subtle p-4"><h3 className="text-base font-semibold">{item.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-text-secondary">{item.description}</p><p className="mt-4 text-lg font-semibold">{item.price ? `${item.startingFrom ? "From " : ""}${formatBudgetMoney(Number(item.price), item.currency)}` : "Price on request"}</p></article>)}</div>{!profile.packages.length && <p className="text-sm text-text-tertiary">No packages added yet.</p>}</ProfileSection>}
      {(editingTarget === "rate-create" || editingTarget === "rate-upload") ? editor : <ProfileSection title="Rate card" icon={FileText} action={<div className="flex flex-wrap gap-2">{editAction("rate-create")}<Button type="button" variant="outline" size="sm" onClick={() => onEdit("rate-create")}>Create rate card</Button><Button type="button" variant="outline" size="sm" onClick={() => onEdit("rate-upload")}>Upload rate card</Button></div>}>{profile.rateCard.mode === "upload" ? profile.rateCard.document ? <div><p className="break-words text-sm font-medium">{profile.rateCard.document.name}</p><Button type="button" size="sm" variant="outline" className="mt-4" onClick={() => void downloadRate()}>Download rate card</Button></div> : <p className="text-sm text-text-tertiary">No rate card uploaded.</p> : profile.rateCard.lines.length ? <dl className="divide-y divide-border-subtle">{profile.rateCard.lines.map((line) => <div key={line.id} className="flex flex-wrap justify-between gap-3 py-3 first:pt-0"><dt className="min-w-0"><p className="text-sm font-semibold">{line.title}</p><p className="mt-1 text-sm leading-6 text-text-secondary">{line.description}</p></dt><dd className="text-right text-sm font-medium">{line.price ? formatBudgetMoney(Number(line.price), profile.rateCard.currency) : "On request"}<p className="mt-1 text-sm font-normal text-text-tertiary">{line.unit}</p></dd></div>)}</dl> : <p className="text-sm text-text-tertiary">No rate card services added.</p>}{profile.rateCard.note && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{profile.rateCard.note}</p>}{error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}</ProfileSection>}
      {(editingTarget === "consultation") ? editor : <ProfileSection title="Consultation" action={editAction("consultation")} icon={MessageSquareText}>{consultation.enabled ? <dl className="grid gap-6 sm:grid-cols-2"><Detail label="Length" value={`${consultation.duration} minutes`} /><Detail label="Location" value={consultation.location === "video" ? "Video call" : consultation.location === "phone" ? "Phone call" : consultation.address || "In person"} /><Detail label="Consultation fee" value={consultation.paid ? consultation.price ? formatBudgetMoney(Number(consultation.price), consultation.currency) : "Fee not set" : "Free"} />{consultation.paid && <Detail label="Selected bank account" value={account ? `${account.bank} · •••• ${account.number.slice(-4)}` : "No account selected"} />}</dl> : <p className="text-sm text-text-secondary">Consultations are currently off.</p>}</ProfileSection>}
    </div>;
  }
  return <div className="space-y-5">{(editingTarget === "booking") ? editor : <ProfileSection title="Booking options" action={editAction("booking")} icon={CalendarDays}><dl className="grid gap-6 sm:grid-cols-2"><Detail label="Request to book" value={profile.booking.requestToBook ? "Enabled" : "Off"} /><Detail label="Instant book" value={profile.booking.instantBook ? "Enabled" : "Off"} /><Detail label="Deposit to hold a date" value={profile.booking.requestToBook || profile.booking.instantBook ? `${profile.booking.deposit}%` : "Not required for quote requests"} /><Detail label="Availability on your page" value={profile.booking.showAvailability ? "Shown" : "Hidden"} /><Detail label="Refund & cancellation policy" value={profile.booking.cancellation} /><Detail label="Booking terms & conditions" value={profile.booking.terms} /></dl></ProfileSection>}</div>;
}
