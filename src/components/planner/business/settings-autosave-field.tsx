"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Input } from "@/components/ui/input";

export function SettingsAutosaveField({ label, value, onSave, validate, ...props }: {
  label: string; value: string; onSave: (value: string) => void; validate?: (value: string) => string | undefined;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "onBlur" | "required">) {
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  function commit() {
    const next = (draft ?? value).trim();
    if (next === value) { setDraft(undefined); return; }
    const problem = validate?.(next);
    if (problem) { setError(problem); return; }
    try { onSave(next); setDraft(undefined); setError(""); setSaved(true); }
    catch (problem) { setSaved(false); setError(problem instanceof Error ? problem.message : "Couldn’t save. Try leaving the field again."); }
  }
  return <div className="min-w-0"><Input {...props} label={label} value={draft ?? value} error={error || undefined}
    onChange={event => { setDraft(event.target.value); setError(""); setSaved(false); }} onBlur={commit}
    onKeyDown={event => { props.onKeyDown?.(event); if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
    <p role="status" aria-live="polite" className="mt-1 min-h-5 text-sm text-text-tertiary">{saved ? "Saved" : ""}</p>
  </div>;
}

export function SettingsSaveStatus({ saved, error }: { saved?: boolean; error?: string }) {
  return <p role={error ? "alert" : "status"} className={error ? "mt-1 min-h-5 text-sm text-error" : "mt-1 min-h-5 text-sm text-text-tertiary"}>{error || (saved ? "Saved" : "")}</p>;
}

export function SettingsCardHeading({ icon, title, description }: { icon: ReactNode; title: string; description?: string }) {
  return <div className="mb-5 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background-subtle text-brand-primary">{icon}</span><div><h3 className="text-base font-semibold">{title}</h3>{description && <p className="mt-1 text-sm leading-6 text-text-secondary">{description}</p>}</div></div>;
}
