"use client";

import { useState } from "react";
import { Building2, CalendarDays, Camera, Check, Cloud, Heart, Lightbulb, Microphone, Music2, Plus, Search, ShieldCheck, Truck, UsersRound, UtensilsCrossed, Wallet } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addControlPosts, controlPostSuggestions, eventControlRoom, hasControlPost } from "@/lib/event-control-room";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import type { ServiceSave } from "../guest-services/service-option-dialog";
import { ServiceDialog } from "../guest-services/service-ui";

const icons: Record<string, typeof Plus> = {
  gate: UsersRound, venue: Building2, food: UtensilsCrossed, security: ShieldCheck,
  seating: UsersRound, vendors: Truck, programme: Microphone, family: Heart, transport: Truck,
  cash: Wallet, photo: Camera, music: Music2, decor: Heart, lighting: Lightbulb, weather: Cloud,
  "first-aid": Plus,
};
const searchable = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export function ControlAddPosts({ event, save, onClose, onAdded }: { event: PlannerEvent; save: ServiceSave; onClose: () => void; onAdded?: (ids: string[]) => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, showCustom] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const room = eventControlRoom(event);
  const visible = controlPostSuggestions.filter(post => searchable(post.title).includes(searchable(query.trim())));
  const available = visible.filter(post => !hasControlPost(room, post));
  const allSelected = available.length > 0 && available.every(post => selected.includes(post.id));
  const count = controlPostSuggestions.filter(post => selected.includes(post.id) && !hasControlPost(room, post)).length + Number(custom && Boolean(title.trim()));

  return <ServiceDialog title="Add a post" description="What needs a point person on the day?" onClose={onClose} contentClassName="max-w-xl" bodyClassName="p-4 sm:p-6"
    footer={<div className="flex items-center justify-end gap-2">
      <Button type="button" size="sm" variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="control-add-posts" size="sm" disabled={!count}>{count ? `Add ${count} ${count === 1 ? "post" : "posts"}` : "Add posts"}</Button>
    </div>}>
    <form id="control-add-posts" className="space-y-4" onSubmit={submit => {
      submit.preventDefault();
      if (!count) return;
      try {
        addControlPosts(event, selected, custom ? title : "");
        let added: string[] = [];
        if (save(current => {
          const before = new Set(eventControlRoom(current).areas.map(post => post.id));
          const next = addControlPosts(current, selected, custom ? title : "");
          added = eventControlRoom(next).areas.filter(post => !before.has(post.id)).map(post => post.id);
          return next;
        })) {
          onAdded?.(added);
          onClose();
        } else setError("Could not add these posts. Try again.");
      } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not add these posts."); }
    }}>
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-3 z-10 size-4 text-text-tertiary" /><Input aria-label="Search suggested posts" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search posts" className="pl-9" /></div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-text-secondary">Suggested posts</h3>
        {available.length > 0 && <button type="button" className="rounded text-xs font-semibold text-brand-primary underline-offset-4 hover:underline" onClick={() => setSelected(previous => {
          const ids = available.map(post => post.id);
          return allSelected ? previous.filter(id => !ids.includes(id)) : [...new Set([...previous, ...ids])];
        })}>{allSelected ? "Clear selection" : query.trim() ? "Select all results" : "Select all"}</button>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {visible.map(post => {
          const added = hasControlPost(room, post), checked = added || selected.includes(post.id), Icon = icons[post.id] ?? CalendarDays;
          return <label key={post.id} className={cn("flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2 text-xs", added ? "border-border-subtle bg-background-subtle text-text-secondary" : checked ? "cursor-pointer border-brand-primary/40 bg-success-soft text-brand-primary" : "cursor-pointer border-border-subtle hover:bg-background-subtle")}>
            <Icon className="size-4 shrink-0 text-brand-primary" />
            <span className="min-w-0 flex-1 font-medium">{post.title}</span>
            {added ? <span className="flex shrink-0 items-center gap-1 text-[11px]"><Check className="size-3" />Added</span> :
              <input type="checkbox" checked={checked} className="size-4 shrink-0 accent-brand-primary" onChange={e => setSelected(previous => e.target.checked ? [...previous, post.id] : previous.filter(id => id !== post.id))} />}
          </label>;
        })}
        {!visible.length && <p className="py-3 text-sm text-text-secondary sm:col-span-2">No matching posts. You can add a custom one below.</p>}
      </div>
      <div className="border-t border-border-subtle pt-3">
        <Button size="sm" type="button" variant="ghost" aria-expanded={custom} leadingIcon={<Plus className="size-4" />} onClick={() => showCustom(!custom)}>Other / custom post</Button>
        {custom && <div className="mt-2"><Input label="Post name" maxLength={100} placeholder="e.g. Gifts & card table" value={title} onChange={e => setTitle(e.target.value)} /></div>}
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  </ServiceDialog>;
}
