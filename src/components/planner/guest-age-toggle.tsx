"use client";

export function GuestAgeToggle({ value, onChange, label = "Guest type" }: { value: "adult" | "child"; onChange: (value: "adult" | "child") => void; label?: string }) {
  return <div className="space-y-2"><p className="text-xs font-medium text-text-secondary">{label}</p><div role="group" aria-label={label} className="inline-flex rounded-xl border border-[#d9e3dc] bg-[#f3f6f3] p-1">{(["adult", "child"] as const).map(age => <button key={age} type="button" aria-pressed={value === age} onClick={() => onChange(age)} className={`min-h-8 min-w-20 rounded-lg px-4 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-brand-primary ${value === age ? "bg-white text-brand-primary shadow-sm" : "text-text-secondary hover:text-brand-primary"}`}>{age === "adult" ? "Adult" : "Child"}</button>)}</div></div>;
}
