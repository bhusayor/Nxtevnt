"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Plus, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { eventDayState } from "@/lib/event-browsing";
import { usePlannerEvents } from "@/lib/planner-events";
import { profileEventTypes, type PortfolioFolder } from "@/lib/planner-profile-types";

export function PortfolioFolderDialog({ onCreate, folders, disabled, trigger }: { onCreate: (folder: PortfolioFolder) => boolean; folders: PortfolioFolder[]; disabled?: boolean; trigger?: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("scratch");
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Wedding");
  const [city, setCity] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState("");
  const now = new Date();
  const events = usePlannerEvents().filter(event => event.stage !== "prospect" && eventDayState(event, now).status === "completed" && !folders.some(folder => folder.eventId === event.id));
  const event = events.find(event => event.id === id);

  function create(form: FormEvent) {
    form.preventDefault();
    const details = source === "event" ? event && { eventId: event.id, title: event.name, city: event.city || "", type: event.type, year: event.date.slice(0, 4) } : { title: title.trim(), city: city.trim(), type, year };
    if (!details?.title) return;
    if (!onCreate({ id: crypto.randomUUID(), ...details, description: "", cover: "", photos: [] })) { setError("This event couldn’t be added."); return; }
    setOpen(false);
    setTitle(""); setId(""); setYear(""); setCity(""); setError(""); setType("Wedding"); setSource("scratch");
  }

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>{trigger ?? <Button type="button" size="sm" disabled={disabled} leadingIcon={<Plus className="size-4" />}>Add an event</Button>}</Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
      <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6">
        <Dialog.Close className="absolute right-4 top-4 rounded-md p-2 hover:bg-background-subtle" aria-label="Close portfolio event"><X className="size-4" /></Dialog.Close>
        <Dialog.Title className="pr-9 text-lg font-semibold">Add an event to your portfolio</Dialog.Title>
        <Dialog.Description className="mt-2 text-sm text-text-secondary">Choose an event, then add the photos you want clients to see.</Dialog.Description>
        <form onSubmit={create} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2" aria-label="Event source">{[{ id: "scratch", label: "From scratch" }, { id: "event", label: "From NXTEVNT" }].map(option => <Button key={option.id} type="button" size="sm" variant={source === option.id ? "primary" : "outline"} aria-pressed={source === option.id} onClick={() => setSource(option.id)}>{option.label}</Button>)}</div>
          {source === "event" ? events.length ? <Select label="Completed event" value={id} onValueChange={setId} options={events.map(event => ({ value: event.id, label: event.name }))} /> : <p className="rounded-lg bg-background-subtle p-3 text-sm text-text-secondary">No completed events are available to add.</p> : <>
            <Input label="Event name" required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} />
            <Select label="Event type" value={type} onValueChange={setType} options={profileEventTypes.map(value => ({ label: value, value }))} />
            <div className="grid grid-cols-[2fr_1fr] gap-3"><Input label="City" maxLength={100} value={city} onChange={e => setCity(e.target.value)} /><Input label="Year" type="number" min={1900} max={now.getFullYear()} value={year} onChange={e => setYear(e.target.value)} /></div>
          </>}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <div className="flex justify-end gap-2"><Dialog.Close asChild><Button type="button" size="sm" variant="outline">Cancel</Button></Dialog.Close><Button type="submit" size="sm" disabled={source === "event" ? !event : !title.trim()}>Add event & photos</Button></div>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
