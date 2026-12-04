"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { deleteBudgetAttachments, saveBudgetAttachments, validateBudgetReceipt } from "@/lib/budget-attachments";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { eventGuestServices, offlineRequestSources, serviceRemaining, serviceStatuses, serviceStatusLabel, stayNights, submitServiceRequest, type GuestServiceOption, type ServiceActor, type ServiceRequestInput, type ServiceRequestSource } from "@/lib/guest-services";
import type { PlannerEvent } from "@/lib/planner-events";
import { ServiceDialog } from "./service-ui";
import type { ServiceSave } from "./service-option-dialog";

export function ServiceRequestDialog({ event, option: initial, options = [initial], save, onClose, onSaved, actor = "guest" }: {
  event: PlannerEvent; option: GuestServiceOption; options?: GuestServiceOption[]; save: ServiceSave; onClose: () => void; onSaved?: () => void; actor?: ServiceActor | "guest";
}) {
  const guest = actor === "guest";
  const [value, setValue] = useState<ServiceRequestInput>({
    optionId: initial.id, roomTypeId: initial.rooms[0]?.id, name: "", email: "", phone: "", quantity: 1,
    arrival: "", departure: "", note: "", source: guest ? undefined : "Phone",
  });
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const option = options.find(item => item.id === value.optionId) ?? initial;
  const room = option.rooms.find(item => item.id === value.roomTypeId);
  const hotel = option.kind === "accommodation";
  const roomBlock = hotel && option.mode === "managed";
  const nights = stayNights(value.arrival, value.departure);
  const remaining = serviceRemaining(eventGuestServices(event), option, value.roomTypeId);
  const requestLabel = option.kind === "aso-ebi" ? "Add order" : hotel ? "Add room request" : "Add travel request";

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    let saved = false;
    const id = requestId.current ??= crypto.randomUUID();
    const proof = !guest && file ? { id: `service-proof:${id}`, name: file.name, size: file.size, type: file.type } : undefined;
    try {
      const input = { ...value, proof };
      const recipe = (current: PlannerEvent) => submitServiceRequest(current, option.kind, input, id, undefined, actor);
      recipe(event);
      if (file && proof) await saveBudgetAttachments([{ attachment: proof, file }]);
      saved = save(recipe);
      if (!saved) throw Error("The request couldn’t be saved. Your entries are still here.");
      onSaved?.();
      onClose();
    } catch (problem) {
      if (proof && !saved) await deleteBudgetAttachments([proof.id]).catch(() => undefined);
      setError(problem instanceof Error ? problem.message : "Check your details.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <ServiceDialog wide={!guest} title={guest ? option.mode === "external" ? "Ask the host" : hotel ? "Request rooms" : option.kind === "aso-ebi" ? "Reserve option" : "Ask for help" : requestLabel}
    description={guest ? option.title : "Record a guest’s request that came in outside the website."} onClose={() => { if (!busy) onClose(); }}>
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
      {!guest && <Select label="Option" required value={option.id} onValueChange={id => {
        const next = options.find(item => item.id === id);
        if (next) setValue({ ...value, optionId: id, roomTypeId: next.rooms[0]?.id, arrival: "", departure: "" });
      }} options={options.map(item => ({ value: item.id, label: item.title }))} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Guest name" required maxLength={120} value={value.name} onChange={e => setValue({ ...value, name: e.target.value })} />
        {!guest && <Select label="How it came in" value={value.source} onValueChange={source => setValue({ ...value, source: source as ServiceRequestSource })} options={offlineRequestSources.map(value => ({ value, label: value }))} />}
        <Input label="Email" optional type="email" value={value.email} onChange={e => setValue({ ...value, email: e.target.value })} />
        <Input label="Phone / WhatsApp" optional type="tel" value={value.phone} onChange={e => setValue({ ...value, phone: e.target.value })} />
      </div>
      <p className="text-xs text-text-secondary">Add an email address or phone number.</p>
      {option.kind !== "aso-ebi" && <div className="grid items-start gap-4 sm:grid-cols-2">
        <Input label={hotel ? "Check-in date" : "Arrival date"} type="date" required={roomBlock} min={option.stayStart} max={option.stayEnd} value={value.arrival} onChange={e => setValue({ ...value, arrival: e.target.value })} />
        {hotel && <Input label="Check-out date" type="date" required={roomBlock} min={value.arrival || option.stayStart} max={option.stayEnd} value={value.departure} onChange={e => setValue({ ...value, departure: e.target.value })} helperText={Number.isFinite(nights) && nights > 0 ? `${nights} ${nights === 1 ? "night" : "nights"}` : undefined} />}
      </div>}
      <div className="grid gap-4 sm:grid-cols-2">
        {roomBlock && <Select label="Room type" value={value.roomTypeId} onValueChange={roomTypeId => setValue({ ...value, roomTypeId })} options={option.rooms.map(item => ({ value: item.id, label: `${item.name} · ${formatBudgetMoney(item.rate, option.currency)} / night` }))} />}
        <Input label={hotel ? "Number of rooms" : option.kind === "aso-ebi" ? "Quantity" : "Number of guests"} type="number" min="1" max={guest ? remaining ?? 999 : 999} step="1" required value={value.quantity} onChange={e => setValue({ ...value, quantity: Number(e.target.value) })} />
        {!guest && hotel && <Input label="Number of guests" optional type="number" min="1" max="999" step="1" value={value.guestCount ?? ""} onChange={e => setValue({ ...value, guestCount: e.target.value ? Number(e.target.value) : undefined })} />}
      </div>
      {!guest && <div className="grid items-start gap-4 sm:grid-cols-2">
        <Select label="Starting status" value={value.status ?? serviceStatuses[option.kind][0]} onValueChange={status => setValue({ ...value, status })} options={serviceStatuses[option.kind].map(value => ({ value, label: serviceStatusLabel(value) }))} />
        {option.kind !== "visa-travel" && <label className="grid gap-2 text-sm font-medium">Proof of payment <span className="sr-only">Optional</span>
          <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="min-w-0 rounded-lg border border-border-default p-2 text-xs" disabled={busy} onChange={e => {
            const selected = e.target.files?.[0];
            const problem = selected ? validateBudgetReceipt(selected) : "";
            setError(problem);
            setFile(problem ? undefined : selected);
            if (problem) e.target.value = "";
          }} />
          <span className="text-xs font-normal text-text-secondary">Optional receipt or transfer screenshot.</span>
        </label>}
      </div>}
      <Textarea label={option.kind === "visa-travel" ? "What help do they need?" : "Guest’s message"} optional maxLength={1000} rows={3} value={value.note} onChange={e => setValue({ ...value, note: e.target.value })} />
      {option.kind === "visa-travel" && <p className="rounded-xl border border-[#e0dced] bg-[#f7f5fc] p-3 text-xs leading-5 text-[#76678b]">Share only the travel help needed and contact details. Leave out passports and identity documents.</p>}
      {hotel && <p className="rounded-xl bg-[#f5f8f5] p-4 text-xs leading-5 text-text-secondary">{room ? `${formatBudgetMoney(room.rate, option.currency)} per room, per night. ` : ""}Guests pay the hotel directly.</p>}
      {error && <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-border-subtle pt-4"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{guest ? "Send request" : "Save request"}</Button></div>
    </form>
  </ServiceDialog>;
}
