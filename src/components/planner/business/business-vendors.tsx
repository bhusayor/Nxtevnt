"use client";
import { useState } from "react";
import { bookVendorReplyQuote, useSavedEventQuotes } from "@/lib/event-quote-store";
import { assembleEventQuotes, quoteStatusLabels, replyQuoteId } from "@/lib/event-quotes";
import { Check, LayoutGrid, List, Plus, Star, Store, UsersRound, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { usePlannerEvents } from "@/lib/planner-events";
import { useBudgetStore, budgetContext, budgetToday, currencies } from "@/lib/planner-budget";
import { usePlannerVendorReplies, respondToVendorReply, type PlannerVendorReply } from "@/lib/planner-vendor-replies";
import { useBusinessWorkspace, saveBusinessVendor, type SavedVendor } from "@/lib/planner-business-workspace";
import { plannerVendorDirectory, plannerVendors, type VendorWithEvents } from "@/lib/planner-vendors";
import { QuoteChangeNotice, type QuoteNotice } from "@/components/planner/budget/quote-change-notice";
import { ServiceDialog } from "../guest-services/service-ui";
import { VendorReplyDialog } from "../vendor-reply-dialog";
import { TableIdentity, BusinessBadge, BusinessEmpty, BusinessHeader, CountCard, BusinessPagination, BusinessTabs, businessPanel } from "./business-ui";
import { cn } from "@/lib/utils/cn";
import { emptyVendorFilters, filterVendorRows, type VendorFilters } from "@/lib/vendor-presentation";
import { VendorFiltersDialog } from "./vendor-filters";
import { VendorCard } from "./vendor-card";
import { VendorProfile } from "./vendor-profile";
import { resolveVendorProfile } from "@/lib/vendor-profile";
import { useVendorRequests } from "@/lib/planner-vendor-requests";
import { VendorRequestsList } from "./vendor-requests-list";
import { VendorQuoteRequestDialog } from "./vendor-event-dialogs";
import { VendorRating, VendorReviews } from "./vendor-reviews";
const initials = (value: string) => value.split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
export function BusinessVendors() {
  const events = usePlannerEvents(), budget = useBudgetStore(), replies = usePlannerVendorReplies(), store = useBusinessWorkspace(), requests = useVendorRequests();
  const [tab, setTab] = useState("mine"), [view, setView] = useState("cards"), [query, setQuery] = useState(""), [filters, setFilters] = useState<VendorFilters>({ ...emptyVendorFilters }), [page, setPage] = useState(0);
  const [editing, setEditing] = useState<SavedVendor | null>(null), [details, setDetails] = useState<VendorWithEvents | null>(null), [reply, setReply] = useState<PlannerVendorReply | null>(null), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [requestVendor, setRequestVendor] = useState<SavedVendor | null>(null);
  const savedQuotes = useSavedEventQuotes();
  const [bookingNotice, setBookingNotice] = useState<QuoteNotice | null>(null);
  const quoteEventIds = new Set([...savedQuotes, ...requests, ...replies].map(quote => quote.eventId));
  const today = budgetToday();
  const eventQuotes = new Map(events.filter(event => quoteEventIds.has(event.id)).flatMap(event => assembleEventQuotes(event,
    budgetContext([event], budget, event.id, event.currency || "NGN").items, savedQuotes, requests, replies, today,
  ).map(quote => [quote.id, quote] as const)));
  const otherReplies = replies.filter(item => !requests.some(request => request.id === item.requestId));
  const mine = plannerVendors(store.vendors, store.vendorReviews, budget.items, budget.groups, events, today);
  const directory: VendorWithEvents[] = plannerVendorDirectory.map(vendor => ({ ...vendor, eventIds: [], reviewCount: 0 }));
  const isDirectory = tab === "directory";
  const base = isDirectory ? directory : mine, categories = [...new Set(base.flatMap(vendor => vendor.categories))].sort(), cities = [...new Set(base.map(vendor => vendor.city).filter(Boolean))].sort();
  const filtered = filterVendorRows(base, query, filters);
  function changeFilters(value: VendorFilters) { setFilters(value); setPage(0); }
  const activeFilters = [...filters.categories.map(label => ({ label, clear: () => changeFilters({ ...filters, categories: filters.categories.filter(value => value !== label) }) })), ...filters.cities.map(label => ({ label, clear: () => changeFilters({ ...filters, cities: filters.cities.filter(value => value !== label) }) })), ...(!isDirectory && filters.current ? [{ label: "On current events", clear: () => changeFilters({ ...filters, current: false }) }] : []), ...(filters.preferred ? [{ label: "Preferred vendors", clear: () => changeFilters({ ...filters, preferred: false }) }] : [])];
  const safePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 10) - 1));
  const selectedEvent = events.find(event => event.id === reply?.eventId && event.stage !== "prospect" && !event.cancelledAt);
  const selectedBudget = selectedEvent ? budgetContext(events, budget, selectedEvent.id, selectedEvent.currency || "NGN") : { groups: [], items: [] };
  const rated = mine.filter(vendor => vendor.plannerRating || vendor.clientRating);
  const averageRating = rated.length ? rated.reduce((sum,vendor)=>sum+(vendor.plannerRating || vendor.clientRating || 0),0)/rated.length : null;
  const countCards = [
    { label:"Vendors in your list",value:mine.length,Icon:UsersRound,tone:"bg-[#edf3f9] text-[#4c738f]",detail:"Show all vendors",pressed:false,onClick:()=>{chooseTab("mine");changeFilters({...emptyVendorFilters});} },
    { label:"On current events",value:mine.filter(v=>v.eventIds.length>0).length,Icon:Store,tone:"bg-[#e8f2e9] text-[#3c6b4f]",detail:"Show vendors on events",pressed:tab==="mine"&&filters.current,onClick:()=>{chooseTab("mine");changeFilters({...filters,current:!filters.current,rated:false});} },
    { label:"Average rating",value:averageRating === null ? "—" : `${averageRating.toFixed(1)} ★`,Icon:Star,tone:"bg-[#fbf1dd] text-[#93671f]",detail:"Show rated vendors",pressed:tab==="mine"&&Boolean(filters.rated),onClick:()=>{chooseTab("mine");changeFilters({...filters,rated:!filters.rated,current:false});} },
  ];
  function openReply(item: PlannerVendorReply) { setDetails(null); setReply(item); setError(""); }
  function savedContact(vendor: VendorWithEvents) {
    return store.vendors.find(item => item.id === vendor.id || item.directoryProfileId === vendor.id || item.name.trim().toLowerCase() === vendor.name.trim().toLowerCase());
  }
  function addToMyVendors(vendor: VendorWithEvents) {
    if (savedContact(vendor)) return;
    const selected = resolveVendorProfile(vendor, mine);
    const contact = plannerVendorDirectory.find(profile => profile.id === vendor.id);
    try {
      saveBusinessVendor({ id: selected.id, name: selected.name, categories: contact?.categories ?? selected.categories, city: selected.city, phone: selected.phone, email: selected.email, instagram: selected.instagram, currency: selected.currency, price: selected.price ?? contact?.price, preferred: selected.preferred, directory: false, directoryProfileId: vendor.id });
      setError(""); setNotice(`${vendor.name} added to My Vendors.`);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save this vendor."); setNotice(""); }
  }
  function chooseTab(value: string) { setTab(value); setPage(0); setFilters({ ...emptyVendorFilters }); setQuery(""); setNotice(""); setError(""); }
  return <div className="mx-auto max-w-7xl space-y-5"><BusinessHeader title="Vendors" description="Your trusted people, the services they bring, and the events you’re planning together." action={<Button size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => setEditing({ id: crypto.randomUUID(), name: "", categories: [], city: "", phone: "", email: "", instagram: "", currency: "NGN", preferred: false })}>Add vendor</Button>} /><dl aria-label="Vendor summary" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">{countCards.map(({ Icon, ...metric }) => <CountCard key={metric.label} {...metric} icon={<Icon className="size-4" />} />)}</dl><BusinessTabs value={tab} onChange={chooseTab} items={[{ value: "mine", label: "My Vendors" }, { value: "directory", label: "NXTEVNT Vendors" }, { value: "quotes", label: "Quote Requests", count: requests.length + otherReplies.length }, { value: "reviews", label: "Reviews" }]} />
    {error && <p role="alert" className="text-sm text-error">{error}</p>}{notice && <p role="status" className="text-sm text-success">{notice}</p>}
    {tab === "quotes" ? <div className="space-y-5">{requests.length > 0 && <section><h2 className="mb-3 text-sm font-semibold">Requests you’ve made</h2><VendorRequestsList requests={requests} replies={replies} quotes={eventQuotes} onReviewReply={openReply} /></section>}{otherReplies.length ? <div className={cn(businessPanel, "divide-y divide-border-subtle")}>{otherReplies.map(item => <button key={item.id} type="button" onClick={() => openReply(item)} className="flex w-full flex-wrap items-center gap-3 p-5 text-left hover:bg-[#fafbf8]"><span className="flex size-10 items-center justify-center rounded-xl bg-[#edf2e6] text-sm font-semibold text-brand-primary">{initials(item.vendor)}</span><div className="min-w-44 flex-1"><p className="text-sm font-semibold">{item.vendor}</p><p className="mt-1 text-sm text-text-tertiary">{item.subject} · {events.find(event => event.id === item.eventId)?.name || "Event unavailable"}</p></div><BusinessBadge tone={item.decision === "accepted" ? "green" : item.decision === "declined" ? "neutral" : "gold"}>{eventQuotes.has(replyQuoteId(item)) && eventQuotes.get(replyQuoteId(item))!.status !== "received" ? quoteStatusLabels[eventQuotes.get(replyQuoteId(item))!.status] : "Reply received"}</BusinessBadge><span className="text-sm font-semibold text-brand-primary">Review quote →</span></button>)}</div> : !requests.length ? <BusinessEmpty title="Quotes will land here" detail="Vendor replies to your event quote requests remain connected to the event’s budget." /> : null}</div> : tab === "reviews" ? <VendorReviews reviews={store.vendorReviews} vendors={mine} events={events} /> : <>
      <div className="flex flex-wrap items-center gap-3"><div className="min-w-52 flex-1"><Input aria-label="Search vendors" placeholder="Search by name, service or city" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} /></div><div className="w-44"><Select ariaLabel="Vendor summary filter" value={filters.current?"current":filters.rated?"rated":"all"} onValueChange={value=>{chooseTab("mine");changeFilters({...filters,current:value==="current",rated:value==="rated"});}} options={[{value:"all",label:"All vendors"},{value:"current",label:"On current events"},{value:"rated",label:"Rated vendors"}]} /></div><VendorFiltersDialog categories={categories} cities={cities} value={filters} onChange={changeFilters} count={filtered.length} showCurrent={!isDirectory} /><div className="flex gap-1 rounded-lg border border-border-subtle bg-white p-1" aria-label="Vendor view">{[{ id: "cards", label: "Cards", Icon: LayoutGrid }, { id: "list", label: "List", Icon: List }].map(({ id, label, Icon }) => <button key={id} type="button" aria-label={`${label} view`} aria-pressed={view === id} onClick={() => setView(id)} className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm", view === id ? "bg-[#edf3ed] font-semibold text-brand-primary" : "text-text-secondary")}><Icon className="size-3.5" />{label}</button>)}</div></div>
      <div className="flex flex-wrap items-center gap-2"><span className="mr-auto text-sm text-text-tertiary">{filtered.length} {filtered.length === 1 ? "vendor" : "vendors"}</span>{activeFilters.map(filter => <button key={filter.label} type="button" onClick={filter.clear} aria-label={`Remove ${filter.label} filter`} className="inline-flex items-center gap-1.5 rounded-full border border-[#dce5d9] bg-[#f0f5ed] px-2.5 py-1 text-sm text-brand-primary">{filter.label}<X className="size-3" /></button>)}{activeFilters.length > 0 && <button type="button" onClick={() => changeFilters({ ...emptyVendorFilters })} className="px-2 text-sm font-medium text-text-secondary underline underline-offset-2">Clear all</button>}</div>{tab === "directory" && <p className="text-sm text-text-tertiary">Directory preview · explore example profiles and save them to your list.</p>}
      {filtered.length ? view === "cards" ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filtered.slice(safePage * 10, safePage * 10 + 10).map(vendor => <VendorCard key={vendor.id} vendor={vendor} onOpen={() => setDetails(vendor)} />)}</div> : <div className={cn(businessPanel, "overflow-x-auto")}><table className="planner-data-table w-full min-w-[900px] text-left text-sm">
        <thead className="bg-[#f5f8f4] text-sm uppercase text-text-tertiary"><tr>{["Vendor name", "Category", "Location", "Preferred", "Instagram", ...(isDirectory ? ["Planner rating", "Client rating"] : ["Current events"]), "Actions"].map(label => <th key={label} scope="col" className="p-3 font-medium">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-border-subtle">{filtered.slice(safePage * 10, safePage * 10 + 10).map(vendor => {
          const added = isDirectory && Boolean(savedContact(vendor));
          return <tr key={vendor.id}>
            <td className="p-3"><button type="button" className="text-left font-semibold text-brand-primary hover:underline" onClick={() => setDetails(vendor)}><TableIdentity name={vendor.name} /></button></td>
            <td className="p-3">{vendor.categories.join(", ") || "—"}</td>
            <td className="p-3">{vendor.city || "—"}</td>
            <td className="p-3"><Star aria-label={vendor.preferred ? "Preferred" : "Not preferred"} weight={vendor.preferred ? "fill" : "regular"} className="size-4 text-[#ab8945]" /></td>
            <td className="p-3">{vendor.instagram || "—"}</td>
            {isDirectory ? <><td className="whitespace-nowrap p-3"><VendorRating score={vendor.plannerRating} /></td><td className="whitespace-nowrap p-3"><VendorRating score={vendor.clientRating} /></td></> : <td className="p-3">{vendor.eventIds.length}</td>}
            <td className="p-3"><div className="flex flex-wrap items-center gap-1.5">
              {isDirectory && (added ? <span className="inline-flex items-center gap-1 px-2 text-sm font-medium text-success"><Check className="size-3.5" />In My Vendors</span> : <Button type="button" size="xs" variant="outline" onClick={() => addToMyVendors(vendor)}>Add to My Vendors</Button>)}
              <Button type="button" size="xs" variant="outline" onClick={() => { setError(""); setNotice(""); setRequestVendor(resolveVendorProfile(vendor, mine)); }}>Send quote request</Button>
            </div></td>
          </tr>;
        })}</tbody>
      </table></div> : <BusinessEmpty title={mine.length || tab === "directory" ? "No vendors match" : "Your people, in one place"} detail="Add a trusted vendor, or attach one to an event budget. Both will appear here." />}<BusinessPagination count={filtered.length} page={safePage} setPage={setPage} />
    </>}
    {editing && <VendorEditor initial={editing} onClose={() => setEditing(null)} />}
    {details && <VendorProfile vendor={resolveVendorProfile(details, mine)} reviews={store.vendorReviews} events={events} items={budget.items} groups={budget.groups} onReviewReply={openReply} onClose={() => setDetails(null)} />}
    {requestVendor && <VendorQuoteRequestDialog vendor={requestVendor} events={events} onClose={() => setRequestVendor(null)} onSaved={() => {
      setRequestVendor(null); chooseTab("quotes"); setNotice("Quote request added.");
    }} />}
    <QuoteChangeNotice notice={bookingNotice} onChange={setBookingNotice} />
    <VendorReplyDialog reply={reply} event={selectedEvent} groups={selectedBudget.groups} items={selectedBudget.items} vendorContact={mine.find(vendor => vendor.name.trim().toLowerCase() === reply?.vendor.trim().toLowerCase())} error={error} onClose={() => setReply(null)} onDecline={() => { if (!reply) return; try { respondToVendorReply(reply, "declined", "Thank you for your quote. We won’t be proceeding with this booking."); setReply(null); setNotice("Quote declined. The conversation is updated."); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not decline quote."); } }} onSendMessage={(body, channels) => { if (reply) respondToVendorReply(reply, "message", body, channels); }} onAddQuote={(destination, replace) => {
      if (!reply || !selectedEvent) throw Error("The event is no longer available.");
      const undo = bookVendorReplyQuote(reply, destination, replace);
      setReply(null);
      setBookingNotice({ message: "Vendor booked and added to the event budget.", undo }); }} />
  </div>;
}
function VendorEditor({ initial, onClose }: { initial: SavedVendor; onClose: () => void }) { const [vendor, setVendor] = useState(initial), [categories, setCategories] = useState(initial.categories.join(", ")), [error, setError] = useState(""); return <ServiceDialog title={initial.name ? "Vendor details" : "Add vendor"} description="Keep the details you need when planning and requesting a quote." onClose={onClose}><form className="space-y-4" onSubmit={e => { e.preventDefault(); try { saveBusinessVendor({ ...vendor, categories: categories.split(","), directory: false }); onClose(); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save vendor."); } }}><Input label="Vendor name" required maxLength={100} value={vendor.name} onChange={e => setVendor({ ...vendor, name: e.target.value })} /><Input label="Categories" value={categories} placeholder="Decor, Florals" onChange={e => setCategories(e.target.value)} /><div className="grid gap-3 sm:grid-cols-2"><Input label="City" value={vendor.city} onChange={e => setVendor({ ...vendor, city: e.target.value })} /><Input label="Phone / WhatsApp" type="tel" value={vendor.phone} onChange={e => setVendor({ ...vendor, phone: e.target.value })} /><Input label="Email" type="email" value={vendor.email} onChange={e => setVendor({ ...vendor, email: e.target.value })} /><Input label="Instagram" value={vendor.instagram} onChange={e => setVendor({ ...vendor, instagram: e.target.value })} /><Select label="Currency" value={vendor.currency} onValueChange={value => setVendor({ ...vendor, currency: value })} options={currencies.map(item => ({ value: item.code, label: item.code }))} /><Input label="Price from" type="number" min="0" value={vendor.price ?? ""} onChange={e => setVendor({ ...vendor, price: e.target.value === "" ? undefined : Number(e.target.value) })} /></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vendor.preferred} onChange={e => setVendor({ ...vendor, preferred: e.target.checked })} />Preferred vendor</label>{error && <p role="alert" className="text-sm text-error">{error}</p>}<Button type="submit">Save vendor</Button></form></ServiceDialog>; }
