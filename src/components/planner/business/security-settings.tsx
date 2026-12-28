"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, LockSimple } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { updatePlannerProfile, usePlannerProfile } from "@/lib/planner-business";
import { ServiceDialog } from "../guest-services/service-ui";
import { businessPanel } from "./business-ui";
import { SettingsCardHeading } from "./settings-autosave-field";
import { cn } from "@/lib/utils/cn";
import { passwordRequirements } from "@/lib/validation/password";

export function SecuritySettings() {
  const profile = usePlannerProfile(), settings = profile.accountPreferences;
  const [dialog, setDialog] = useState<"email" | "password" | "delete" | null>(null);
  const [email, setEmail] = useState(settings?.loginEmail ?? "");
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState(""), [repeatPassword, setRepeatPassword] = useState("");
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  function patch(change: Partial<NonNullable<typeof settings>>) {
    try { updatePlannerProfile(current => ({ ...current, accountPreferences: { ...current.accountPreferences, ...change } })); setNotice("Preview preference saved."); setError(""); return true; }
    catch { setError("Couldn’t save. Please try again."); return false; }
  }
  function open(kind: NonNullable<typeof dialog>) { setError(""); setConfirmation(""); setPassword(""); setRepeatPassword(""); setEmail(settings?.loginEmail ?? ""); setDialog(kind); }
  function changeEmail(event: FormEvent) { event.preventDefault(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Enter a valid email address."); return; } if (patch({ loginEmail: email.trim() })) setDialog(null); }
  function previewPassword(event: FormEvent) {
    event.preventDefault();
    const missing = passwordRequirements.find(requirement => !requirement.test(password));
    if (missing) { setError(missing.label); return; }
    if (password !== repeatPassword) { setError("The passwords don’t match."); return; }
    setPassword(""); setRepeatPassword("");
    setError("Your password meets the requirements. The secure account service is not connected, so your password has not changed.");
  }
  return <div className="space-y-5">
    <section className={cn(businessPanel, "p-5 sm:p-6")}>
      <SettingsCardHeading icon={<LockSimple className="size-5" />} title="Sign-in & security" description="How you get into NXTEVNT." />
      <p className="mb-4 text-sm text-text-tertiary">Prototype preview: these controls don’t change live sign-in or send security codes.</p>
      <div className="divide-y divide-border-subtle">
        <div className="flex items-center justify-between gap-4 py-4"><div><h3 className="text-base font-medium">Login email</h3><p className="mt-1 break-all text-sm text-text-secondary">{settings?.loginEmail || "Not added"} · Can differ from your business email</p></div><Button variant="outline" size="sm" aria-label="Change login email" onClick={() => open("email")}>Change</Button></div>
        <div className="flex items-center justify-between gap-4 py-4"><div><h3 className="text-base font-medium">Password</h3><p className="mt-1 text-sm text-text-secondary">{settings?.passwordChangedAt ? `Last changed ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(settings.passwordChangedAt))}` : "No password change recorded"}</p></div><Button variant="outline" size="sm" aria-label="Change password" onClick={() => open("password")}>Change</Button></div>
        <div className="py-4"><Switch label="Two-factor authentication" description="A code by email at each sign-in." checked={settings?.twoFactor ?? false} onCheckedChange={twoFactor => patch({ twoFactor })} /></div>
      </div>{notice && <p role="status" className="text-sm text-text-secondary">{notice}</p>}{error && !dialog && <p role="alert" className="text-sm">{error}</p>}
    </section>
    <section className={cn(businessPanel, "mt-8 border-[#eed6d6] p-5 sm:p-6")} aria-label="Danger zone"><SettingsCardHeading icon={<AlertTriangle className="size-5 text-error" />} title="Danger zone" description="Deleting your account removes your public page, events, templates and history. This can’t be undone." /><Button variant="outline" className="border-error text-error hover:bg-error-soft" onClick={() => open("delete")}>Delete account</Button></section>
    {dialog && <ServiceDialog title={dialog === "email" ? "Change login email" : dialog === "password" ? "Change password" : "Delete your account?"} onClose={() => setDialog(null)}>
      {dialog === "email" ? <form className="space-y-4" onSubmit={changeEmail}><Input label="New login email" type="email" value={email} onChange={event => setEmail(event.target.value)} /><p className="text-sm text-text-secondary">This changes the preview email only. A live email change requires a confirmation code.</p>{error && <p role="alert" className="text-sm">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit">Save preview email</Button></div></form> : dialog === "password" ? <form className="space-y-4" onSubmit={previewPassword}><p className="text-sm leading-6 text-text-secondary">Preview the password change form. No password is stored or changed until the secure account service is connected.</p><Input label="New password" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} helperText="8 or more characters, with uppercase, lowercase, a number and a symbol." /><Input label="Confirm new password" type="password" autoComplete="new-password" value={repeatPassword} onChange={event => setRepeatPassword(event.target.value)} />{error && <p role="alert" className="text-sm">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" type="button" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit">Check password preview</Button></div></form> : <div className="space-y-4"><p className="text-sm leading-6">Your public profile, event plans, files, templates, invoices and account history would be lost. This action cannot be undone.</p><Input label="Type DELETE to confirm" value={confirmation} autoComplete="off" onChange={event => setConfirmation(event.target.value)} /><p className="text-sm text-text-secondary">Deletion is a preview only. Your account and data will remain intact.</p>{error && <p role="alert" className="text-sm">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setDialog(null)}>Keep account</Button><Button variant="destructive" disabled={confirmation !== "DELETE"} onClick={() => setError("Confirmation reviewed. Live account deletion is not connected; nothing has been deleted.")}>Confirm deletion preview</Button></div></div>}
    </ServiceDialog>}
  </div>;
}
