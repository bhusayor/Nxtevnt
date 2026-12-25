"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Clock3, ChevronDown, Eye, EyeOff, GripVertical, Pin, Plus, Smartphone, UsersRound } from "@/components/ui/icons";
import { OverviewMetricCard } from "./overview-metric-card";
import { Select } from "@/components/ui/select";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { assertAreaEdit, getAreaAccess } from "@/lib/event-access";
import { controlCrewOnBoard, controlDayActive, controlGatePost, controlPostContacts, controlPostPoint, controlPostReady, controlRoomLive, endControlRoom, eventControlRoom, moveControlPost, patchControlPost, pauseControlRoom, removeControlArea, renameControlPost, setUpControlRoom, shareControlRoom, type ControlStatus } from "@/lib/event-control-room";
import { controlRoomPreview, type ControlPostDraft } from "@/lib/control-room-preview";
import { cn } from "@/lib/utils/cn";
import { usePlannerTeam } from "@/lib/planner-team";
import { useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { availableGateData } from "@/lib/control-room-gate";
import type { GuestWorkspaceData } from "@/lib/event-guests";
import { addGuestWalkIn, setGuestArrival } from "@/lib/guest-checkin";
import { ControlAddPosts } from "./control-room/control-add-posts";
import { CrewBoard } from "./control-room/crew-board";
import { ControlCrewDialog } from "./control-room/control-crew-dialog";
import { ControlDayReviewPanel } from "./control-room/control-day-review";
import { ControlLiveBoard } from "./control-room/control-live-board";
import { ControlPostTitle } from "./control-room/control-post-title";
import { ControlPostEditor } from "./control-room/control-post-editor";
import { ControlLinkPanel } from "./control-room/control-link-panel";
import { ControlTemplateDialog } from "./control-room/control-template-dialog";
import { AreaAccessCard } from "./event-access/area-access";
import { ServiceDialog } from "./guest-services/service-ui";

export function EventControlRoom({ event }: { event: PlannerEvent }) {
  const room = eventControlRoom(event);
  const [postFilter,setPostFilter]=useState("all");
  const access = getAreaAccess(event, "planner", "control-room");
  const [crewOpen, setCrewOpen] = useState(false), [previewOpen, setPreviewOpen] = useState(false), [addOpen, setAddOpen] = useState(false);
  const [template, setTemplate] = useState<"save" | "load" | null>(null);
  const [editingSetup, setEditingSetup] = useState(false);
  const [endToken, setEndToken] = useState<string>();
  const [endError, setEndError] = useState("");
  const [previewGate, setPreviewGate] = useState<GuestWorkspaceData>();
  const [previewVersion, setPreviewVersion] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 15000);
    return () => window.clearInterval(timer);
  }, []);
  const members = usePlannerTeam(), { staff } = useBusinessWorkspace();
  const team = members.map(member => ({ id: `team:${member.id}`, name: member.name, phone: staff[member.id]?.phone || "", company: staff[member.id]?.role || "Team" }));
  const zone = event.timeZone || "Africa/Lagos";
  const disabled = Boolean(event.cancelledAt || event.stage === "prospect" || event.tier !== "premium");
  const activeDay = !disabled && controlDayActive(room);
  const review = !disabled && !activeDay ? room.dayReview : undefined;
  const live = activeDay && controlRoomLive(room, now || undefined);
  const paused = Boolean(room.pausedAt && (!room.stopsAt || Date.parse(room.stopsAt) > now));
  const setupVisible = editingSetup || (!activeDay && !review);
  const gatePost = controlGatePost(room), gateData = availableGateData(event);
  const operator = members.find(member => member.isOwner)?.name || "Planner";
  const [expanded, setExpanded] = useState<string[]>([]), [previewCrew, setPreviewCrew] = useState("");
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [drafts, setDrafts] = useState<Record<string, ControlPostDraft>>({});
  const previewPost = useCallback((post: ControlPostDraft) => setDrafts(current => ({ ...current, [post.id]: post })), []);
  const [overrides, setOverrides] = useState<Record<string, { status: ControlStatus; note: string; source?: string }>>({});
  const rosterRoom = { ...room, crew: [...room.crew.filter(person => !team.some(member => member.id === person.id)), ...team] };
  const readyCount = room.areas.filter(post => controlPostReady(rosterRoom, post)).length;
  const allExpanded = room.areas.length > 0 && room.areas.every(post => expanded.includes(post.id));
  const draftRoom = controlRoomPreview(rosterRoom, drafts);
  const previewRoom = { ...draftRoom, areas: draftRoom.areas.map(post => overrides[post.id] && overrides[post.id].source === post.updatedAt ? { ...post, ...overrides[post.id], updatedBy: "Preview only" } : post) };
  const availableCrew = draftRoom.crew.filter(person => controlCrewOnBoard(draftRoom, person));
  const previewId = availableCrew.some(person => person.id === previewCrew) ? previewCrew : availableCrew[0]?.id || "";
  function save(recipe: (event: PlannerEvent) => PlannerEvent, showError: (message: string) => void = setError) {
    try {
      if (!getPlannerEventById(event.id)) throw Error("Event unavailable.");
      updatePlannerEvent(event.id, current => {
        assertAreaEdit(current, "planner", "control-room");
        return recipe(current);
      });
      setError(""); setNotice(""); return true;
    }
    catch (problem) { showError(problem instanceof Error ? problem.message : "Could not save the control room."); return false; }
  }
  function pauseLink() {
    if (save(pauseControlRoom)) setEditingSetup(false);
  }
  function resumeLink() {
    save(current => {
      if (!eventControlRoom(current).pausedAt) throw Error("This crew link is no longer paused.");
      return shareControlRoom(current, true);
    });
  }
  function confirmEnd() {
    if (!save(current => {
      if (eventControlRoom(current).token !== endToken) throw Error("The crew link changed. Reopen the menu and try again.");
      return endControlRoom(current);
    }, setEndError)) return;
    setEndToken(undefined);
    setEditingSetup(false);
    window.requestAnimationFrame?.(() => document.getElementById("control-day-review-title")?.focus());
  }
  function previewReport(id: string, status: ControlStatus, note: string) {
    setOverrides(current => ({ ...current, [id]: { status, note, source: room.areas.find(post => post.id === id)?.updatedAt } }));
    return true;
  }
  function resetPreview() {
    setOverrides({}); setPreviewGate(undefined); setPreviewCrew(""); setPreviewVersion(version => version + 1);
  }
  const previewData = previewGate ?? gateData;
  const previewBoard = <CrewBoard key={`${event.id}:${previewVersion}`} eventName={event.name} date={event.date} room={previewRoom} crewId={previewId} onCrewChange={setPreviewCrew} zone={zone} preview onReport={previewReport} eventId={event.id}
    gate={gateData && previewData ? { data: previewData, run: action => {
      if (action.kind === "support") return gatePost ? previewReport(gatePost.id, "help-now", "Gate support requested") : false;
      try {
        setPreviewGate(action.kind === "check-in" ? setGuestArrival(previewData, action.ids, true, "Preview only") : addGuestWalkIn(previewData, action, "Preview only"));
        setError(""); return true;
      } catch (problem) { setError(problem instanceof Error ? problem.message : "Check the preview entry."); return false; }
    } } : undefined} />;
  if (access === "none") return null;
  if (access === "view") return <div className="space-y-4">
    <h2 className="text-xl font-semibold tracking-tight">Control room</h2>
    <AreaAccessCard event={event} area="control-room" />
    <section className="space-y-3">
      <h3 className="text-base font-semibold">Posts on the day</h3>
      {room.areas.length ? room.areas.map(post => <article key={post.id} className="rounded-xl border border-border-subtle bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">{post.title}</h4>
          <span className="text-sm text-text-secondary">{post.shown === false ? "Hidden" : "Shown on crew board"}</span>
        </div>
        {(post.plan || post.detail) && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-5 text-text-secondary">{post.plan ?? post.detail}</p>}
      </article>) : <p className="rounded-xl border border-border-subtle bg-white p-4 text-sm text-text-secondary">No posts have been set up yet.</p>}
    </section>
  </div>;
  return <div className="space-y-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Control room</h2>
        {setupVisible && <p className="mt-1 text-sm leading-5 text-text-secondary">Set up each post, choose who’s on it and add the numbers your crew can call.</p>}
      </div>
      {setupVisible && <div className="flex flex-wrap gap-2">
        {(activeDay || review) && <Button size="sm" variant="outline" onClick={() => setEditingSetup(false)}>{review ? "Back to day in review" : live ? "Back to live board" : "Back to board"}</Button>}
        <Button size="sm" variant="outline" disabled={disabled} leadingIcon={<UsersRound className="size-4" />} onClick={() => setCrewOpen(true)}>Manage crew</Button>
        <Button size="sm" variant="outline" className="xl:hidden" leadingIcon={<Smartphone className="size-4" />} onClick={() => setPreviewOpen(true)}>Phone preview</Button>
      </div>}
    </header>
    <AreaAccessCard event={event} area="control-room" />
    {(error || notice) && <p role={error ? "alert" : "status"} className={cn("rounded-xl px-4 py-3 text-sm", error ? "bg-error-soft text-error" : "bg-success-soft text-success")}>{error || notice}</p>}
    {activeDay && !setupVisible && <ControlLiveBoard event={event} operator={operator} save={save} status={live ? "live" : paused ? "paused" : "expired"}
      onSetup={() => setEditingSetup(true)} onPreview={() => setPreviewOpen(true)} onPause={pauseLink} onResume={resumeLink}
      onEnd={() => { setEndError(""); setEndToken(room.token); }} />}
    {review && !setupVisible && <ControlDayReviewPanel key={review.id} event={event} review={review} operator={operator} save={save} onNewDay={() => setEditingSetup(true)} />}
    <div className={setupVisible ? "grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_320px]" : "hidden"}><div className="min-w-0 space-y-4"><div className="grid gap-3 sm:grid-cols-3">
      <OverviewMetricCard label="Posts total" value={room.areas.length} icon={UsersRound} tone="blue" detail="Show all posts" pressed={false} onClick={()=>setPostFilter("all")} />
      <OverviewMetricCard label="Ready to go" value={readyCount} icon={CheckCircle2} tone="sage" detail="Show ready posts" pressed={postFilter==="ready"} onClick={()=>setPostFilter(postFilter==="ready"?"all":"ready")} />
      <OverviewMetricCard label="Pending set-up" value={room.areas.length-readyCount} icon={Clock3} tone="amber" detail="Show pending posts" pressed={postFilter==="pending"} onClick={()=>setPostFilter(postFilter==="pending"?"all":"pending")} />
    </div>
    <div className="max-w-64"><Select ariaLabel="Post readiness filter" value={postFilter} onValueChange={setPostFilter} options={[{value:"all",label:"All posts"},{value:"ready",label:"Ready to go"},{value:"pending",label:"Pending set-up"}]} /></div>
    <ControlLinkPanel key={`${event.id}:${room.dayReview?.id || "initial"}`} event={event} save={save} disabled={disabled} onGoLive={() => setEditingSetup(false)} onPause={pauseLink} />
    <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-base font-semibold">Posts on the day</h3><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!room.areas.length} leadingIcon={<ChevronDown className={cn("size-4 transition", allExpanded && "rotate-180")} />} onClick={() => setExpanded(allExpanded ? [] : room.areas.map(post => post.id))}>{allExpanded ? "Collapse all" : "Expand all"}</Button><Button size="sm" variant="outline" disabled={disabled || !room.areas.length} onClick={() => setTemplate("save")}>Save as template</Button><Button size="sm" variant="outline" disabled={disabled} onClick={() => setTemplate("load")}>Load template</Button><Button size="sm" disabled={disabled} leadingIcon={<Plus className="size-4" />} onClick={() => setAddOpen(true)}>Add post</Button></div></div>
      <p className="max-w-5xl text-sm leading-5 text-text-tertiary">{room.areas.filter(post => controlPostPoint(rosterRoom, post).name.trim()).length} have a point person · {room.areas.filter(post => !controlPostContacts(post).some(contact => contact.name.trim() && contact.phone.trim())).length} missing contacts. Ready needs a point person, a contact and a plan. Tap a badge to override. You can go live with just names.</p>
      {!room.areas.length && <div className="rounded-2xl border border-dashed border-border-strong bg-white p-7"><h4 className="text-lg font-semibold">Start with the essentials</h4><p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">Guests and gate, venue and power, food and drinks, security, seating and ushers, and vendor arrivals. Add or hide posts to suit your day.</p><Button className="mt-5" disabled={disabled} leadingIcon={<Plus className="size-4" />} onClick={() => save(setUpControlRoom)}>Set up control room</Button></div>}
      {room.areas.length>0 && postFilter!=="all" && !room.areas.some(post=>postFilter==="ready"?controlPostReady(rosterRoom,post):!controlPostReady(rosterRoom,post)) && <p role="status" className="rounded-xl bg-white p-5 text-sm text-text-secondary">No posts match this filter. <button type="button" className="font-semibold text-brand-primary" onClick={()=>setPostFilter("all")}>Show all posts</button></p>}
      <div className="space-y-2">{room.areas.filter(post=>postFilter==="all"||(postFilter==="ready"?controlPostReady(rosterRoom,post):!controlPostReady(rosterRoom,post))).map((post) => {
        const index=room.areas.findIndex(entry=>entry.id===post.id);
        const ready = controlPostReady(rosterRoom, post), open = expanded.includes(post.id), shown = post.shown !== false;
        return <article key={post.id} className={cn("overflow-hidden rounded-xl border border-border-subtle bg-white", post.pinned && "bg-[#f7f7f8]")}><header className="flex flex-wrap items-center gap-2 px-3 py-2.5"><span className="shrink-0 text-text-tertiary" title={post.pinned ? "Pinned post" : "Use the arrows to reorder"}>{post.pinned ? <Pin className="size-4" /> : <GripVertical className="size-4" />}</span>
          <button type="button" role="switch" aria-checked={shown} aria-label={`Show ${post.title} on crew board`} disabled={disabled} onClick={() => save(current => patchControlPost(current, post.id, { shown: !shown }))} className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-wide text-brand-primary"><span className={cn("flex h-6 w-11 items-center rounded-full p-0.5 shadow-inner transition", shown ? "bg-brand-primary" : "bg-border-strong")}><span className={cn("flex size-5 items-center justify-center rounded-full bg-white transition-transform", shown && "translate-x-5")}>{shown ? <Eye className="size-3 text-brand-primary" /> : <EyeOff className="size-3 text-text-tertiary" />}</span></span>{shown ? "SHOWN" : "HIDDEN"}</button>
          <ControlPostTitle title={post.title} disabled={disabled} onRename={(title, showError) => save(current => renameControlPost(current, post.id, title), showError)} />
          <button type="button" disabled={disabled} aria-label={`Mark ${post.title} ${ready ? "Pending" : "Ready"}`} title="Tap to change setup readiness" onClick={() => save(current => patchControlPost(current, post.id, { readyOverride: !ready }))} className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium", ready ? "border-[#afe1c5] bg-[#effaf3] text-[#18815b]" : "border-[#efd590] bg-[#fff9e9] text-[#aa681e]")}><span className={cn("size-1.5 rounded-full", ready ? "bg-[#1eab78]" : "bg-[#e7a12c]")} />{ready ? "Ready" : "Pending"}<ArrowUpDown className="size-3 opacity-50" /></button>
          <div className="ml-auto flex items-center gap-1">{!post.pinned && <><button type="button" disabled={disabled || index === 0 || room.areas[index - 1]?.pinned} aria-label={`Move ${post.title} up`} onClick={() => save(current => moveControlPost(current, post.id, -1))} className="rounded-lg p-2 text-text-secondary hover:bg-background-subtle disabled:opacity-25"><ArrowUp className="size-4" /></button><button type="button" disabled={disabled || index === room.areas.length - 1} aria-label={`Move ${post.title} down`} onClick={() => save(current => moveControlPost(current, post.id, 1))} className="rounded-lg p-2 text-text-secondary hover:bg-background-subtle disabled:opacity-25"><ArrowDown className="size-4" /></button></>}
          <ActionMenu label={`Actions for ${post.title}`} items={[{ label: post.pinned ? "Unpin post" : "Pin post", disabled, onSelect: () => save(current => patchControlPost(current, post.id, { pinned: !post.pinned })) }, ...(post.readyOverride !== undefined ? [{ label: "Use automatic readiness", disabled, onSelect: () => save(current => patchControlPost(current, post.id, { readyOverride: undefined })) }] : []), { label: "Delete post", disabled, destructive: true, onSelect: () => { if (save(current => removeControlArea(current, post.id))) setNotice("Post deleted. Previous crew reports remain in activity."); } }]} />
          <button type="button" aria-label={`${open ? "Collapse" : "Expand"} ${post.title}`} aria-expanded={open} aria-controls={`post-${post.id}`} onClick={() => setExpanded(current => open ? current.filter(id => id !== post.id) : [...current, post.id])} className="rounded-lg p-2 hover:bg-background-subtle"><ChevronDown className={cn("size-4 transition", open && "rotate-180")} /></button></div>
        </header><div id={`post-${post.id}`} hidden={!open}><ControlPostEditor event={event} post={post} save={save} disabled={disabled} team={team} onPreview={previewPost} /></div></article>;
      })}</div>
    </section>
    </div><aside id="control-room-preview" className="sticky top-5 hidden min-w-0 self-start xl:block"><div className="mb-3 flex items-center justify-between gap-2"><p className="flex items-center gap-1.5 text-sm font-medium text-text-secondary"><Smartphone className="size-3.5" />Live mobile preview</p><button type="button" onClick={resetPreview} className="text-sm font-semibold text-brand-primary">Reset</button></div><div className="mx-auto max-w-[320px] overflow-hidden rounded-[2.25rem] border-[6px] border-[#26342e] bg-[#26342e] p-1 shadow-[0_12px_28px_rgba(32,54,42,.12)]"><div className="mx-auto mb-2 mt-1 h-2 w-16 rounded-full bg-[#101e17]" /><div className="max-h-[min(690px,72dvh)] overflow-y-auto rounded-[1.5rem]">{previewBoard}</div></div><p className="mt-3 px-1 text-sm leading-5 text-text-tertiary">Updates as you set up your posts. Try a status here without changing the live board.</p></aside></div>
    {crewOpen && <ControlCrewDialog event={event} save={save} team={team} onClose={() => setCrewOpen(false)} />}
    {template && <ControlTemplateDialog event={event} mode={template} save={save} onClose={() => setTemplate(null)} />}
    {addOpen && <ControlAddPosts event={event} save={save} onAdded={ids => { if (ids.length === 1) setExpanded(current => [...current, ids[0]]); }} onClose={() => setAddOpen(false)} />}
    {activeDay && endToken && <ServiceDialog title="End the day?" description="The link closes for everyone and you’ll get the day in review."
      onClose={() => setEndToken(undefined)} bodyClassName={endError ? "px-4 py-3 sm:px-6" : "hidden"}
      footer={<div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => setEndToken(undefined)}>Keep going</Button>
        <Button onClick={confirmEnd}>End the day</Button>
      </div>}>
      {endError && <p role="alert" className="text-sm text-error">{endError}</p>}
    </ServiceDialog>}
    {previewOpen && <ServiceDialog title="What your crew sees" description="Try Fine, Watching and Help now. Preview updates do not change your live board." onClose={() => setPreviewOpen(false)}><div className="mx-auto max-w-[340px] rounded-[2.5rem] border-[7px] border-[#26372c] bg-[#26372c] p-1 shadow-lg"><div className="mx-auto mb-2 mt-1 h-2 w-20 rounded-full bg-[#111d15]" /><div className="max-h-[60dvh] overflow-y-auto rounded-[1.8rem]">{previewBoard}</div></div><div className="mt-4 text-center"><Button size="sm" variant="ghost" onClick={resetPreview}>Reset preview</Button></div></ServiceDialog>}
  </div>;
}
