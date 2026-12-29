// Exercise the event quote flow through the existing browser stores.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const React = require("react");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const originalLoad = Module._load;
Module._load = function (id, parent, main) {
  if (id === "next/image") return { default: props => React.createElement("img", props) };
  if (id === "@/components/ui/icons") return new Proxy({}, {
    get: (_, icon) => () => ["Camera", "Palette", "UtensilsCrossed"].includes(icon)
      ? React.createElement("svg", { "data-icon": icon }) : null,
  });
  if (id === "@radix-ui/react-dialog") {
    const dialog = originalLoad.call(this, id, parent, main);
    return { ...dialog, Portal: ({ children }) => children, Overlay: () => null };
  }
  return originalLoad.call(this, id.startsWith("@/") ? path.join(root, "src", id.slice(2)) : id, parent, main);
};
for (const ext of [".ts", ".tsx"]) Module._extensions[ext] = (module, file) => {
  module._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: 1, target: 9, jsx: 4 } }).outputText, file);
};
React.useSyncExternalStore = (_, read) => read();
const storage = new Map();
let failure = "";
global.window = {
  localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem(key, value) { if (key === failure) throw Error("Storage unavailable"); storage.set(key, value); },
    removeItem: key => storage.delete(key),
  },
  dispatchEvent() {},
};

const { saveProspect, emptyLeadDraft } = require("../src/lib/planner-prospects.ts");
const { updatePlannerEvent, getPlannerEventById } = require("../src/lib/planner-events.ts");
const { budgetToday, getEventBudgetContext } = require("../src/lib/planner-budget.ts");
const { createVendorRequest, replyToVendorRequest, readVendorRequests } = require("../src/lib/planner-vendor-requests.ts");
const { readVendorReplies, vendorReplyStorageKey } = require("../src/lib/planner-vendor-replies.ts");
const { addEventQuoteEntry, bookEventQuote, bookVendorReplyQuote, confirmQuoteStatus, saveEventQuote, saveQuoteWithItem, useSavedEventQuotes, validateQuotePrice } = require("../src/lib/event-quote-store.ts");
const { assembleEventQuotes, eventQuotesHref, requestQuoteId, quoteValue, quoteTerms, waitingAge, nearExpiry, readQuoteDraft } = require("../src/lib/event-quotes.ts");
const { budgetWorkspaceTab } = require("../src/lib/event-workspace-navigation.ts");
const id = saveProspect({ ...emptyLeadDraft(), name: "Launch party" }).id;
updatePlannerEvent(id, event => ({ ...event, stage: "planning", date: "2099-12-01", currency: "NGN" }));
const event = getPlannerEventById(id);
const vendor = { id: "photo", name: "Lens & Light", phone: "+2348012345678", email: "", categories: ["Photography"] };
const plan = { itemId: "new", service: "Photography", name: "Photography", groupName: "Photography & Video", budget: "500000" };
const today = budgetToday();
const now = new Date();
const earlier = new Date(now - 60_000).toISOString();
const quotes = (day = budgetToday()) => assembleEventQuotes(event, getEventBudgetContext(event).items, useSavedEventQuotes(), readVendorRequests(), readVendorReplies(), day);
const price = { amount: 550000, currency: "NGN", includes: "Coverage and album", deposit: 50, depositUnit: "percent" };
saveQuoteWithItem(event, "manual", plan, record => ({
  ...record, vendor: "Frames by Tobe", entries: [{ id: "manual-price", kind: "reply", at: earlier, body: "Full day coverage", channel: "WhatsApp", price }],
}));
const item = getEventBudgetContext(event).items[0];
assert.equal(item.quoteService, "Photography");
assert.equal(quotes()[0].item.id, item.id);
const request = createVendorRequest(vendor, { id: "request-1", eventId: id, services: ["Photography"], methods: ["in-app"], notes: "Include an album", budgetItemId: item.id });
const requestId = requestQuoteId(request.id);
assert.equal(quotes().find(quote => quote.id === requestId).status, "waiting");
assert.equal(waitingAge(request.createdAt, today), "Today");
assert.equal(new URL(eventQuotesHref(id, requestId), "https://example.test").searchParams.get("quote"), requestId);
assert.equal(budgetWorkspaceTab("budget", "quotes"), "quotes");
replyToVendorRequest(request.id, 480000, "Includes a hardcover album");
let received = quotes().find(quote => quote.id === requestId);
assert.equal(received.status, "received");
assert.equal(received.price.amount, 480000);
assert.equal(received.entries.length, 2, "The reply belongs to the same thread as the request");
const future = new Date(Date.parse(received.reply.createdAt) + 1).toISOString();
const revise = saveEventQuote(id, requestId, record => ({ ...record, entries: [...record.entries, {
  id: "revised", kind: "reply", channel: "Email", at: future, body: "Earlier coverage start", price: { ...price, amount: 495000, validUntil: today },
}] }));
received = quotes().find(quote => quote.id === requestId);
assert.equal(received.previous.amount, 480000);
assert.equal(received.price.amount, 495000);
assert(nearExpiry(received, today));
revise();
received = quotes().find(quote => quote.id === requestId);
assert.equal(received.price.amount, 480000);
assert.equal(received.previous, undefined);
failure = vendorReplyStorageKey;
assert.throws(() => bookEventQuote(id, requestId, item, received.price, false), /Storage unavailable/);
failure = "";
assert.equal(getEventBudgetContext(event).items[0].budgeted, 500000);
assert.equal(quotes().find(quote => quote.id === "manual").status, "received");
const undoBooking = bookEventQuote(id, requestId, item, received.price, false);
assert.equal(getEventBudgetContext(event).items[0].vendor, vendor.name);
assert.equal(getEventBudgetContext(event).items[0].budgeted, 480000);
assert.equal(readVendorReplies()[0].decision, "accepted");
assert.equal(quotes().find(quote => quote.id === requestId).status, "booked");
assert.equal(quotes().find(quote => quote.id === "manual").status, "not-chosen");
undoBooking();
assert.equal(getEventBudgetContext(event).items[0].budgeted, 500000);
assert.equal(readVendorReplies()[0].decision, undefined);
assert.equal(quotes().find(quote => quote.id === requestId).status, "received");
assert.equal(quotes().find(quote => quote.id === "manual").status, "received");
const undoPopupBooking = bookVendorReplyQuote(received.reply, { groupId: item.groupId, groupName: "", itemId: item.id, itemName: "", amount: 475000 }, false);
assert.equal(quotes().find(quote => quote.id === requestId).price.amount, 475000);
assert.equal(quotes().find(quote => quote.id === "manual").status, "not-chosen");
undoPopupBooking();
assert.equal(quotes().find(quote => quote.id === requestId).price.amount, 480000);
const undoNewItemBooking = bookVendorReplyQuote(received.reply, { groupId: "new", groupName: "Extras", itemId: "new", itemName: "Extra photography", amount: 480000 }, false);
assert.equal(getEventBudgetContext(event).items.length, 2);
assert.equal(quotes().find(quote => quote.id === requestId).item.name, "Extra photography");
undoNewItemBooking();
assert(!getEventBudgetContext(event).groups.some(group => group.name === "Extras"));
assert.equal(getEventBudgetContext(event).items.length, 1);
const oldPrice = quotes().find(quote => quote.id === requestId);
const entry = { id: "concurrent-revision", kind: "reply", at: future, body: "Updated scope", price: { amount: 479000, currency: "NGN" } };
const undoEntry = addEventQuoteEntry(event, oldPrice, entry);
assert.throws(() => addEventQuoteEntry(event, oldPrice, { ...entry, id: "stale-revision" }), /price or budget item changed/);
undoEntry();
const far = new Date(now.getTime() + 91 * 86_400_000).toISOString().slice(0, 10);
assert.equal(quotes(far).find(quote => quote.id === "manual").status, "inactive");
assert.equal(quoteValue({ amount: 540, currency: "USD", rate: 1500, rateCurrency: "NGN" }, "NGN"), 810000);
assert.equal(quoteValue({ amount: 540, currency: "USD" }, "NGN"), undefined);
assert.throws(() => validateQuotePrice({ amount: 99, currency: "USD", deposit: 100 }, "NGN"), /deposit/);
assert.deepEqual(readQuoteDraft("Vendor: Lens & Light\nNew price: ₦420,000"), { vendor: vendor.name, amount: "420000", currency: "NGN" });
assert.deepEqual(readQuoteDraft("Vendor: Lens & Light\nNew price: ₦420,000\nValid until: 2099-12-12\nDeposit: 50%\nScope: One photographer\nWhat changed: No album"), {
  vendor: vendor.name, amount: "420000", currency: "NGN", validUntil: "2099-12-12",
  deposit: "50", depositUnit: "percent", includes: "One photographer", changes: "No album",
});
assert.deepEqual(readQuoteDraft("Lens & Light\nPhotography estimate\nSubtotal NGN 410,000\nGrand total (NGN)\n420,000.50\nValid until: 4 Dec 2099", ["Lens & Light", "Frame & Story"]), {
  vendor: "Lens & Light", amount: "420000.50", currency: "NGN", validUntil: "2099-12-04",
});
assert.equal(readQuoteDraft("Grand total: 300\nGrand total: 600").amount, undefined);
assert.equal(readQuoteDraft("Subtotal: 500\nDeposit: 50%\nValid until: 31 Feb 2099").validUntil, undefined);
assert.equal(readQuoteDraft("Subtotal: 500\nDeposit: 50%").amount, undefined);


const later = replyToVendorRequest(request.id, 465000, "Adjusted coverage window", "revision-from-vendor");
assert.equal(replyToVendorRequest(request.id, 470000, "Retry", "revision-from-vendor").id, later.id);
const updated = quotes().find(quote => quote.id === requestId);
assert.equal(updated.price.amount, 465000);
assert.equal(updated.previous.amount, 480000);
assert.equal(updated.entries.length, 3);
saveEventQuote(id, "manual", record => ({ ...record, status: "declined" }));
assert.equal(quotes().find(quote => quote.id === "manual").status, "declined");
saveEventQuote(id, "manual", record => ({ ...record, status: undefined, restoredAt: new Date().toISOString() }));
assert.equal(quotes().find(quote => quote.id === "manual").status, "received");

assert.throws(() => validateQuotePrice({ amount: 500, currency: "NGN", deposit: 101, depositUnit: "percent" }, "NGN"), /percentage/);
const reviseManual = saveEventQuote(id, "manual", record => ({ ...record, email: "studio@example.test", entries: [...record.entries,
  { id: "updated", at: future, kind: "reply", body: "Changed amount", receivedBy: "Amaka Okafor", price: { amount: 450000, currency: "NGN" } },
  { id: "waiting", at: new Date(Date.parse(future) + 500).toISOString(), kind: "asked", body: "Can we add prints?", channel: "Call" },
] }));
let manual = quotes().find(quote => quote.id === "manual");
assert.equal(manual.email, "studio@example.test");
assert.equal(manual.status, "received");
assert(manual.waitingSince);
assert.equal(quoteTerms(manual).includes, "Coverage and album");
assert.equal(quoteTerms(manual).deposit.deposit, 50);
assert.equal(quoteTerms(manual).lastHeard, future);
const closeWait = saveEventQuote(id, "manual", record => ({ ...record, entries: [...record.entries, {
  id: "close-wait", at: new Date(Date.parse(future) + 1000).toISOString(), kind: "closed", body: "",
}] }));
manual = quotes().find(quote => quote.id === "manual");
assert.equal(manual.waitingSince, undefined);
assert.equal(manual.price.amount, 450000);
assert.equal(manual.status, "received");
closeWait();

const { renderToStaticMarkup } = require("react-dom/server");
const { EventQuotesWorkspace } = require("../src/components/planner/budget/event-quotes-workspace.tsx");
const list = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event, ...getEventBudgetContext(event) }));
for (const label of ["Quotes in", "Items still to book", "Lens &amp; Light", "Frames by Tobe", "Archived", "Revised",
  "Quotes by budget item", "Add quote"]) {
  assert(list.includes(label), `Missing ${label} on the event’s Quotes view`);
}
assert(list.includes('aria-haspopup="dialog"') && !list.includes("The story so far"));
assert(!list.includes("View sample quotes") && !list.includes("View event quotes"));
assert(list.includes("Quote layout for") && list.includes(">List<") && list.includes(">Cards<"), "Each item offers list and card layouts");
assert(!list.includes("Side by side"), "The old side-by-side comparison remains removed");
assert(list.includes("Shortlist")&&list.includes(">Book<")&&list.includes("Reply pending"), "Priced actions and waiting status stay visible");
assert(!list.includes("I asked for a quote"), "Both new quote states use Add quote");
const { EventQuoteForm } = require("../src/components/planner/budget/event-quote-form.tsx");
const addForm = renderToStaticMarkup(React.createElement(EventQuoteForm, { event, ...getEventBudgetContext(event), mode: "add", quotes: quotes(), vendorNames: [], onClose() {}, onSaved() {} }));
for (const label of ["Review with Nimi", "nimi-character.webp", "Drop a screenshot or PDF here", "Search budget items or groups", "I have the quote", "Still waiting for it", "Price and terms"]) assert(addForm.includes(label), `Missing ${label} from Add quote`);
assert(addForm.indexOf("Review with Nimi") < addForm.indexOf("Vendor details"));
const { QuoteBudgetItemPicker } = require("../src/components/planner/budget/quote-budget-item-picker.tsx");
const picker = renderToStaticMarkup(React.createElement(QuoteBudgetItemPicker, {
  items: [{ ...item, id: "booked", name: "Booked coverage", vendorStatus: "booked" }, { ...item, name: "Still choosing photography", budgeted: 500000, vendorStatus: "sourcing" }],
  groups: [{ id: item.groupId, name: "Photography & Video" }],
  value: item.id, onSelect() {},
}));
assert(picker.indexOf("Still to book") < picker.indexOf("Booked coverage"));
assert(picker.includes("Photography &amp; Video") && picker.includes('data-icon="Camera"') && picker.includes("Budget ₦500,000"));
const detail = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event, ...getEventBudgetContext(event), initialQuoteId: requestId }));
assert(detail.includes('role="dialog"') && detail.includes("Active quotes"));
for (const label of ["The story so far", "Include an album", "Adjusted coverage window", "New price", "I asked", "They replied", "Note"]) {
  assert(detail.toLowerCase().includes(label.toLowerCase()), `Missing ${label} in the quote history`);
}

const { QuoteComparison } = require("../src/components/planner/budget/event-quote-display.tsx");
const comparison = renderToStaticMarkup(React.createElement(QuoteComparison, { quotes: quotes(), item, currency: "NGN", onBook() {} }));
for (const label of ["Lowest", "Coverage and album", "50%", "Not added"]) assert(comparison.includes(label), `Missing ${label} in comparison`);
assert(!comparison.includes("Deposit?") && !comparison.includes("Valid until?"));
reviseManual();

const beforeStatus = quotes().find(quote => quote.id === "manual");
const undoDecline = confirmQuoteStatus(id, beforeStatus, "decline");
assert.equal(quotes().find(quote => quote.id === "manual").status, "declined");
assert.throws(() => confirmQuoteStatus(id, beforeStatus, "archive"), /changed/);
const undoRestore = confirmQuoteStatus(id, quotes().find(quote => quote.id === "manual"), "restore");
assert.equal(quotes().find(quote => quote.id === "manual").status, "received");
undoRestore();
undoDecline();
assert.equal(quotes().find(quote => quote.id === "manual").status, beforeStatus.status);
const undoFormRevision = saveQuoteWithItem(event, beforeStatus.id, { ...plan, itemId: item.id }, record => ({
  ...record, entries: [...record.entries, { ...entry, at: new Date().toISOString(), price: { amount: 410000, currency: "NGN" } }],
}), beforeStatus);
assert.equal(quotes().find(quote => quote.id === "manual").price.amount, 410000);
undoFormRevision();
assert.equal(quotes().find(quote => quote.id === "manual").price.amount, beforeStatus.price.amount);
const undoNewQuote = saveQuoteWithItem(event, "temporary-quote", { ...plan, groupName: "Backup quote group" }, record => ({ ...record, vendor: vendor.name }));
assert(quotes().some(row => row.id === "temporary-quote"));
undoNewQuote();
assert(!quotes().some(row => row.id === "temporary-quote"));
assert(!getEventBudgetContext(event).groups.some(row => row.name === "Backup quote group"));

const { eventQuoteSamples, sampleQuoteListId, eventQuoteListId, sampleQuotePrefix } = require("../src/lib/event-quote-samples.ts");
const storageBeforeSample = [...storage];
const emptyEvent = { ...event, id: "empty-event", currency: "USD" };
const demo = eventQuoteSamples(emptyEvent.id, "2026-12-03");
assert.equal(demo.items.length, 3);
assert.equal(demo.quotes.filter(quote => quote.waitingSince && quote.status !== "closed").length, 2);
assert.equal(demo.quotes.find(quote => quote.id === sampleQuotePrefix + "table-thyme").status, "booked");
assert.equal(demo.quotes.find(quote => quote.id === sampleQuotePrefix + "lens-light").previous.amount, 520000);
assert(demo.quotes.some(quote => nearExpiry(quote, "2026-12-03")));
const sampleList = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event: emptyEvent, items: [], groups: [] }));
for (const label of ["Quotes by budget item", "Add quote", "Lens &amp; Light Studio", "Marigold Event Décor", "Table &amp; Thyme Catering", "Archived", "Waiting 5 days"]) {
  assert(sampleList.includes(label), `Missing ${label} in the sample list`);
}
assert(!sampleList.includes("Sample quotes") && !sampleList.includes("Read-only examples for review"));
for (const icon of ["Camera", "Palette", "UtensilsCrossed"]) {
  assert(sampleList.includes(`data-icon="${icon}"`), `Missing ${icon} budget icon`);
}
const sampleThread = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event: emptyEvent, items: [], groups: [], initialQuoteId: sampleQuotePrefix + "bloomhouse" }));
assert(sampleThread.includes('role="dialog"') && sampleThread.includes("Bloomhouse floral quote.pdf") && sampleThread.includes("Sample quote · Reception décor"));
assert(!sampleThread.includes(">Edit details<") && !sampleThread.includes(">They replied<"));
const forcedRealList = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event: emptyEvent, items: [], groups: [], initialQuoteId: eventQuoteListId }));
assert(forcedRealList.includes("No quotes yet") && !forcedRealList.includes("Marigold Event Décor"));
const linkedList = renderToStaticMarkup(React.createElement(EventQuotesWorkspace, { event, ...getEventBudgetContext(event), initialQuoteId: sampleQuoteListId }));
assert(linkedList.includes("Marigold Event Décor") && linkedList.includes("Add quote") && linkedList.includes("Adjusted coverage window"));
assert.deepEqual([...storage], storageBeforeSample);

const { formatBudgetAmountInput } = require("../src/components/planner/budget/budget-amount-input.tsx");
const { makeQuotePrice, priceDraft } = require("../src/components/planner/budget/event-quote-form.tsx");
assert.equal(formatBudgetAmountInput("520000.50"), "520,000.50");
assert.equal(makeQuotePrice({ ...priceDraft("NGN"), amount: "520,000.50", deposit: "120,000", depositUnit: "amount" }, "NGN").amount, 520000.5);

console.log("PASS: event quote links, requests, replies, revisions, undo, booking and rollback, archive status, currency conversion, and isolated quote samples.");

// Confirmed example actions become real event quotes; opening a preview never writes.
const {applyQuoteExampleAction}=require('../src/lib/event-quote-store.ts');
const {visibleQuoteExamples}=require('../src/lib/event-quote-samples.ts');
const workingExamples=eventQuoteSamples(event.id,budgetToday());
const existingContext=getEventBudgetContext(event);
assert(!visibleQuoteExamples(workingExamples,existingContext.items,existingContext.groups).items.some(item=>item.id==='sample-item:photo'),'Hide duplicate photography examples');
const waitingExample=workingExamples.quotes.find(quote=>quote.vendor==='Marigold Event Décor');
const followUp={id:'example-follow-up',kind:'asked',at:new Date().toISOString(),body:'Could you send the quote?',channel:'WhatsApp'};
const undoExampleNudge=applyQuoteExampleAction(event,waitingExample,quote=>addEventQuoteEntry(event,quote,followUp));
const workingWaiting=quotes().find(quote=>quote.vendor===waitingExample.vendor);
assert(workingWaiting&&workingWaiting.id.startsWith('example-quote:'));
assert(workingWaiting.entries.some(entry=>entry.id===followUp.id));
assert(!visibleQuoteExamples(workingExamples,getEventBudgetContext(event).items,getEventBudgetContext(event).groups).items.some(item=>item.id===waitingExample.item.id),'An activated example does not render a duplicate group');
undoExampleNudge();
assert.deepEqual(getEventBudgetContext(event),existingContext,'Undo removes the example budget item without changing existing items');
const pricedExample=workingExamples.quotes.find(quote=>quote.vendor==='Bloomhouse NG');
const undoExampleBook=applyQuoteExampleAction(event,pricedExample,quote=>bookEventQuote(event.id,quote.id,quote.item,quote.price,false));
const workingBooked=quotes().find(quote=>quote.vendor===pricedExample.vendor);
assert.equal(workingBooked.status,'booked');
assert.equal(workingBooked.item.vendor,pricedExample.vendor);
assert.equal(workingBooked.item.paid,0);
undoExampleBook();assert.deepEqual(getEventBudgetContext(event),existingContext);
assert.throws(()=>applyQuoteExampleAction(event,waitingExample,()=>{throw Error('Fixture action failed');}),/Fixture action failed/);
assert.deepEqual(getEventBudgetContext(event),existingContext,'Failed actions roll back example adoption');
assert(!quotes().some(quote=>quote.id.startsWith('example-quote:')));
console.log('PASS: duplicate photography suppression, enabled example booking and follow-up, safe action rollback and Undo without changing existing finances.');

const legacyBookedItem={...item,vendor:'Historical Vendor',vendorStatus:'booked',budgeted:500000,sourceVendorReplyId:undefined};
const legacyRecord={id:'historical-booking',eventId:event.id,itemId:item.id,vendor:'Historical Vendor',entries:[{id:'price',kind:'reply',at:new Date().toISOString(),body:'Historical quote',price:{amount:500000,currency:'NGN'}}]};
assert.equal(assembleEventQuotes(event,[legacyBookedItem],[legacyRecord],[],[],budgetToday())[0].status,'booked');
assert.equal(assembleEventQuotes(event,[legacyBookedItem],[{...legacyRecord,vendor:'Another vendor'}],[],[],budgetToday())[0].status,'received');
const {QuotePricedCard,QuoteRow,QuoteWaitingLine}=require('../src/components/planner/budget/event-quote-display.tsx');
const receivedWithFollowUp=workingExamples.quotes.find(quote=>quote.vendor==='Bloomhouse NG');
for(const Component of [QuotePricedCard,QuoteRow]){
 const html=renderToStaticMarkup(React.createElement(Component,{quote:receivedWithFollowUp,currency:'NGN',today:budgetToday(),onOpen(){},onAction(){}}));
 assert(!html.includes('>Nudge<'),'A received quote never shows Nudge');
 assert(!html.includes('Waiting 3 days'),'A received quote never looks like an unreceived request');
}
const waitingHtml=renderToStaticMarkup(React.createElement(QuoteWaitingLine,{quote:waitingExample,today:budgetToday(),onOpen(){},onAction(){}}));
assert(waitingHtml.includes('>Nudge<')&&!waitingHtml.includes('disabled=""'),'Waiting quotes have an enabled Nudge');
const bookedHtml=renderToStaticMarkup(React.createElement(QuotePricedCard,{quote:workingBooked,currency:'NGN',today:budgetToday(),onOpen(){},onAction(){}}));
assert.equal((bookedHtml.match(/>Booked</g)||[]).length,1,'Exactly one Booked label');
console.log('PASS: historical booking status, no Nudge on received quotes, enabled waiting Nudge and one Booked label.');
