"use client";

import { Plus, ReceiptText, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { cleanTypicalFee, profileEventTypes, validTypicalFee, type PlannerProfile, type TypicalFee } from "@/lib/planner-profile-types";
import { ProfileSection, type ProfileUpdate } from "./profile-fields";

// Values illustrated in the team reference, for comparing ranges in the prototype.
const referenceRanges: Record<string, [number, number]> = {
  "Wedding:NGN": [1_000_000, 4_000_000],
  "Corporate:USD": [2_000, 5_000],
};

function FeeComparison({ fee }: { fee: TypicalFee }) {
  const reference = referenceRanges[`${fee.type}:${fee.currency}`];
  const clean = cleanTypicalFee(fee);
  if (!reference || !validTypicalFee(clean)) return <p className="mt-3 text-sm text-text-tertiary">{reference ? "Add a fee range to see the comparison." : "No comparison is available for this event type and currency."}</p>;
  const [low, high] = reference;
  const minimum = Number(clean.min), maximum = Number(clean.max);
  const floor = Math.min(low, minimum);
  const span = Math.max(high, maximum) - floor;
  const position = (value: number) => 100 * (value - floor) / span;
  const format = (value: number) => formatBudgetMoney(value, fee.currency);
  return <figure className="mt-4 border-t border-border-subtle pt-3">
    <figcaption className="flex flex-wrap justify-between gap-x-2 text-sm font-medium"><span>Position vs NXTEVNT planners</span><span className="text-text-tertiary">Reference example</span></figcaption>
    <div aria-hidden="true" className="relative my-2.5 h-2 rounded-full bg-[#edf0ed]">
      <span className="absolute top-0 h-2 rounded-full bg-[#cfdbd1]" style={{ left: `${position(low)}%`, width: `${position(high) - position(low)}%` }} />
      <span className="absolute top-0 h-2 min-w-1 rounded-full bg-brand-primary" style={{ left: `${position(minimum)}%`, width: `${position(maximum) - position(minimum)}%` }} />
      {clean.average && <span className="absolute -top-0.5 h-3 w-1 -translate-x-1/2 rounded-full bg-[#bf8c31]" style={{ left: `${position(Number(clean.average))}%` }} />}
    </div>
    <p className="text-sm text-text-secondary">Reference range {format(low)}–{format(high)} <span className="ml-2 font-semibold text-brand-primary">Your range {format(minimum)}–{format(maximum)}</span></p>
  </figure>;
}

export function ProfileTypicalFees({ profile, update, onEdit, onSave, onCancel }: { profile: PlannerProfile; update?: ProfileUpdate; onEdit: () => void; onSave: () => void; onCancel?: () => void }) {
  const fees = profile.typicalFees ?? [];
  const currency = profile.defaultCurrency ?? "NGN";
  const available = profileEventTypes.filter(type => !fees.some(fee => fee.type === type));
  const appendFee = (value: string) => {
    const type = available.find(type => type === value);
    if (type) update?.({ typicalFees: [...fees, { type, min: "", max: "", currency }] });
  };

  return <ProfileSection title="Typical fee range" icon={ReceiptText} description="Clients filter by price. Add yours so they can find you." className="@container border-[#c9d8c9]"
    action={<span className="rounded-full bg-[#e5efe5] px-3 py-1.5 text-sm font-semibold text-brand-primary">Recommended</span>}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-text-secondary">Default currency <strong>{currency}</strong> · Shown as Typical on your visitor page</p>
      {update && available.length > 0 && <div className="w-44"><Select placeholder="Add event type" ariaLabel="Add event type" value="" options={available.map(value => ({ label: value, value }))} onValueChange={appendFee} /></div>}
    </div>
    <div className="space-y-3">
      {fees.map(fee => <section key={fee.type} aria-label={`${fee.type} fee range`} className="rounded-xl border border-border-subtle p-3.5">
        <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold">{fee.type} <span className="ml-1 text-sm font-normal text-text-secondary">{fee.currency}</span></h3>{update && <button type="button" aria-label={`Remove ${fee.type} fee range`} className="rounded-lg p-2 text-error hover:bg-error-soft" onClick={() => update({ typicalFees: fees.filter(row => row.type !== fee.type) })}><Trash2 className="size-4" /></button>}</div>
        {update ? <div className="mt-2 grid grid-cols-2 gap-2">
          {([{ field: "min", label: "Minimum" }, { field: "max", label: "Maximum" }] as const).map(({ field, label }) => <Input key={field} label={label} aria-label={`${fee.type} ${label.toLowerCase()}`} inputMode="decimal" maxLength={18} value={fee[field]} onChange={e => { const value = e.target.value; update(current => ({ ...current, typicalFees: current.typicalFees?.map(row => row.type === fee.type ? { ...row, [field]: value } : row) })); }} />)}
        </div> : <p className="mt-2 text-sm font-semibold">{formatBudgetMoney(Number(fee.min), fee.currency)} – {formatBudgetMoney(Number(fee.max), fee.currency)}</p>}
        <details className="mt-3 rounded-lg bg-background-subtle px-3 py-2.5">
          <summary className="cursor-pointer text-sm font-semibold text-text-secondary">{update ? "Average and comparison" : "Compare this range"}</summary>
          {update ? <div className="mt-3 max-w-52"><Input label="Average" optional aria-label={`${fee.type} average`} inputMode="decimal" maxLength={18} value={fee.average ?? ""} onChange={e => { const average = e.target.value; update(current => ({ ...current, typicalFees: current.typicalFees?.map(row => row.type === fee.type ? { ...row, average } : row) })); }} /></div> : fee.average && <p className="mt-3 text-sm font-medium text-text-secondary">Your average {formatBudgetMoney(Number(fee.average), fee.currency)}</p>}
          <FeeComparison fee={fee} />
        </details>
      </section>)}
      {update ? <div className="flex justify-end gap-2">{onCancel && <Button type="button" size="sm" variant="outline" onClick={onCancel}>Cancel</Button>}<Button type="button" size="sm" onClick={onSave}>Save fee ranges</Button></div> : <Button type="button" size="sm" variant={fees.length ? "outline" : "primary"} leadingIcon={fees.length ? undefined : <Plus className="size-4" />} onClick={onEdit}>{fees.length ? "Edit fee ranges" : "Add a typical fee range"}</Button>}
    </div>
  </ProfileSection>;
}
