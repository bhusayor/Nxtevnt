import type { PlannerEvent, EventItem } from "./planner-events";
import type { PlannerClient } from "./planner-clients";
import type { PlannerTeamMember } from "./planner-team";
import type { PlannerInvoice } from "./planner-invoices";
import type { FeePayment } from "./planner-prospects";
import type { BudgetGroup, BudgetItem } from "./planner-budget";
import type { PlannerInquiry } from "./planner-business";
import type { PlannerVendorReply } from "./planner-vendor-replies";
import type { BusinessWorkspace, SavedVendor, StaffCheckIn, StaffDetail } from "./planner-business-workspace";
import type { PlannerBankAccount, ProfileReview } from "./planner-profile-types";
import type { QuestionnaireTemplate } from "./questionnaires";

export const businessDemoPrefix = "business-demo:";
const id = (value: string) => `${businessDemoPrefix}${value}`;
export const collectReviewEventId = id("event-collect-review");
export const reviewExpiryEventId = id("event-corporate");
export const reviewBookingItemId = id("budget-item-0");
export const reviewUnbookedItemId = id("budget-unbooked-installment");
export const reviewBookingPhone = "+12025550127";
export const reviewGeneralBudgetGroupName = "Vendors & guest experience";
export const reviewGeneralBudgetGroupId = (eventId: string) => id(`budget-${eventId}`);

export function reviewUnbookedPayment(group: BudgetGroup, paymentDate: string): BudgetItem {
  return {
    id: reviewUnbookedItemId, groupId: group.id, eventId: group.eventId, name: "Welcome signage deposit",
    vendor: "", vendorStatus: "sourcing", budgeted: 120_000, invoiced: 0, paid: 0,
    status: "upcoming", currency: group.currency, paymentDate, installments: [], attachments: [], payments: [],
    notes: "Deposit due while the print supplier is being confirmed.", createdAt: group.createdAt,
  };
}

export function reviewEventExpiry(eventDate: string) {
  const expiry = new Date(`${eventDate}T12:00:00Z`);
  if (!Number.isFinite(expiry.getTime())) return undefined;
  expiry.setUTCDate(expiry.getUTCDate() + 60);
  return expiry.toISOString().slice(0, 10);
}

export function buildBusinessDemoContent(today: string) {
  const anchor = new Date(`${today}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || !Number.isFinite(anchor.getTime()) || anchor.toISOString().slice(0, 10) !== today) throw Error("Choose a valid sample-content date.");
  const year = today.slice(0, 4), thisMonth = Number(today.slice(5, 7)), thisDay = Number(today.slice(8));
  const date = (offset: number) => { const value = new Date(anchor); value.setUTCDate(value.getUTCDate() + offset); return value.toISOString().slice(0, 10); };
  const paidOn = (month: number, day = 12) => `${year}-${String(Math.min(month, thisMonth)).padStart(2, "0")}-${String(Math.min(day, month >= thisMonth ? thisDay : 28)).padStart(2, "0")}`;
  const at = (day: string) => `${day}T09:00:00.000Z`;
  const createdAt = at(date(-90));
  const clients: PlannerClient[] = [
    ["adaeze", "Adaeze Okonkwo"], ["zenith", "Zenith Capital"], ["reni", "Reni Williams"], ["damilola", "Damilola Adeyemi"], ["okoro", "Mrs Okoro"], ["ngozi", "Ngozi Nwankwo"], ["daniel", "Daniel Akinwale"], ["favour", "Favour Adeyemi"], ["amina", "Amina Bello"],
  ].map(([key, name]) => ({ id: id(`client-${key}`), name, email: `${key}@client.example`, phone: "", createdAt }));
  const members: PlannerTeamMember[] = [
    ["ada", "Ada Nwosu"], ["tunde", "Tunde Bakare"], ["kemi", "Kemi Adeyemi"], ["emeka", "Emeka Obi"], ["chioma", "Chioma Eze"],
  ].map(([key, name]) => ({ id: id(`staff-${key}`), name, createdAt: at(date(key === "chioma" ? -10 : -180)) }));
  const staff: Record<string, StaffDetail> = {};
  members.forEach((person, index) => { const role: StaffDetail["role"] = index === 0 ? "Lead planner" : index === 1 || index === 3 ? "Coordinator" : "Assistant"; staff[person.id] = { role, email: `${person.name.toLowerCase().replace(/ /g, ".")}@team.example`, salary: [350000, 280000, 200000, 240000, 180000][index], currency: "NGN", permissions: role === "Lead planner" ? ["Manage events", "Manage budgets", "Manage guests", "Manage vendors", "Manage tasks"] : role === "Coordinator" ? ["Manage events", "Manage guests", "Manage vendors", "Manage tasks"] : ["Manage tasks"] }; });
  members.forEach((person,index)=>{ staff[person.id].payroll={status:index===4?"invited":"joined",nimiWeeklyLimit:index===2?0:index===1?0.5:0.25,frequency:index===2?"fortnightly":index===3?"contract":"monthly",nextPayDate:index===4?undefined:date(index===3?30:3),contractEnd:index===3?date(30):undefined,...(index<3?{bank:{name:["GTBank","Access Bank","Kuda"][index],holder:person.name,last4:["4821","7890","0937"][index]}}:{})}; });
  function invoice(key: string, number: number, amount: number, sent: boolean, due: string, issue = paidOn(1, 1)): PlannerInvoice { return { id: id(`invoice-${key}`), number: `INV-${year}-${String(number).padStart(3, "0")}`, title: key.includes("balance") ? "Planning fee · final balance" : "Event planning & coordination", amount, currency: "NGN", issuedOn: issue, dueOn: due, createdAt: at(issue), ...(sent ? { sharedToken: id(`invoice-link-${key}`), sentAt: at(issue) } : {}) }; }
  const weddingInvoices = [invoice("wedding-deposit", 1, 1200000, true, date(-5)), invoice("wedding-balance", 2, 800000, true, date(14), paidOn(thisMonth, 1))];
  const corporateInvoices = [invoice("corporate", 3, 1500000, true, date(7), paidOn(7, 1))];
  const partyInvoices = [invoice("birthday", 4, 650000, true, date(-50))];
  const pastInvoices = [invoice("white-wedding", 5, 1500000, true, date(-120))];
  const anniversaryInvoices = [invoice("anniversary", 6, 600000, true, date(21), paidOn(thisMonth, 1))];
  const prospectInvoices = [invoice("ngozi-deposit", 7, 400000, false, date(30), today), invoice("ngozi-balance", 8, 600000, false, date(60), today)];
  const payment = (key: string, amount: number, month: number, invoiceId: string): FeePayment => ({ id: id(`fee-${key}`), amount, date: paidOn(month), invoiceId, reference: "Sample bank transfer" });
  function makeEvent(key: string, name: string, clientKey: string, offset: number, type: string, fee: number, invoices: PlannerInvoice[], feePayments: FeePayment[], lead: number, prospect = false): PlannerEvent {
    const client = clients.find(client => client.id === id(`client-${clientKey}`))!;
    const past = offset < 0, eventDate = date(offset);
    const tasks: EventItem[] = [
      { id: id(`${key}-venue`), title: "Confirm the venue and guest flow", status: "completed", assignee: members[lead].id, dueDate: date(-8), priority: "high" },
      { id: id(`${key}-proposal`), title: "Confirm the final client brief", detail: "Check the guest experience, priorities and final scope together.", status: past ? "completed" : "in-progress", assignee: members[lead].id, dueDate: date(-2), priority: "high" },
      { id: id(`${key}-timeline`), title: "Share the final vendor timeline", status: past ? "completed" : "todo", assignee: members[(lead + 1) % members.length].id, dueDate: date(7), priority: "medium" },
      { id: id(`${key}-guests`), title: "Review guest numbers and access needs", status: past ? "completed" : "todo", assignee: members[2].id, dueDate: date(3), priority: "medium" },
    ];
    return { id: id(`event-${key}`), name, type, date: eventDate, startTime: "16:00", endTime: "22:00", location: type === "Corporate" ? "Eko Hotel & Suites, Victoria Island" : "The Balmoral, Federal Palace", city: "Lagos", currency: "NGN", planningFeeCurrency: "NGN", timeZone: "Africa/Lagos", clientId: client.id, clientName: client.name, guestCount: type === "Corporate" ? "250" : "350", budget: "15000000", targetBudget: "15000000", assignedTeamMember: members[lead].id, tier: "premium", stage: prospect ? "prospect" : "event", eventTypeCategory: type === "Wedding" ? "wedding" : type === "Corporate" ? "corporate" : "party", description: "A thoughtfully planned celebration with a clear brief, an experienced team and a warm guest experience.", image: type === "Corporate" ? "/images/auth/lagos-conference.jpg" : type === "Party" ? "/images/auth/gala-dinner.jpg" : "/images/auth/wedding-reception.jpg", createdAt, accessRole: "owner", guestTabInitialized: true, visibleTabs: ["guests", "agenda", "website", "aso-ebi", "accommodation", "visa-travel", "control-room"], notes: "", noteEntries: [{ id: id(`note-${key}`), title: "Client priorities", body: "Keep the day warm, personal and well paced. The client values thoughtful communication, reliable vendors and a calm experience for their guests.", author: "Planner", createdAt, pinned: true }], questionnaires: [], plannerInvoices: invoices,
      prospect: { status: prospect ? "in-talks" : "booked", pendingDate: eventDate, clientEmail: client.email || "", clientPhone: "", fee, feePayments, foundVia: "Referral", inviteClient: false, followUp: prospect ? { title: "Share the revised planning proposal", date: date(3) } : { title: "", date: "" } },
      sections: { tasks: prospect ? [] : tasks, expenses: [], proposal: [], moodboard: [], agenda: [], decisions: [], files: [] },
    };
  }
  const events: PlannerEvent[] = [
    makeEvent("traditional", "Adaeze & Tobi — Traditional Wedding", "adaeze", 28, "Wedding", 2000000, weddingInvoices, [payment("wedding-first", 600000, 1, weddingInvoices[0].id), payment("wedding-second", 600000, 9, weddingInvoices[0].id)], 0),
    { ...makeEvent("corporate", "Zenith Capital — End-of-year Dinner", "zenith", 14, "Corporate", 1500000, corporateInvoices, [payment("corporate-first", 400000, 7, corporateInvoices[0].id), payment("corporate-second", 600000, 11, corporateInvoices[0].id)], 1), expiresAt: reviewEventExpiry(date(14)) },
    makeEvent("birthday", "Reni at 40 — Garden Celebration", "reni", -45, "Party", 650000, partyInvoices, [payment("party-first", 300000, 3, partyInvoices[0].id), payment("party-second", 350000, 6, partyInvoices[0].id)], 3),
    makeEvent("white-wedding", "Damilola & Kehinde — White Wedding", "damilola", -110, "Wedding", 1500000, pastInvoices, [payment("past-first", 750000, 2, pastInvoices[0].id), payment("past-second", 750000, 5, pastInvoices[0].id)], 0),
    makeEvent("anniversary", "The Okoros — Anniversary Dinner", "okoro", 42, "Party", 600000, anniversaryInvoices, [], 2),
    makeEvent("ngozi", "Ngozi — Traditional Wedding", "ngozi", 55, "Wedding", 1000000, prospectInvoices, [], 0, true),
    { ...makeEvent("collect-review", "Amina’s Garden Party", "amina", 49, "Party", 0, [], [], 2), tier: "standard", visibleTabs: ["guests", "agenda"], guestCount: "100", budget: "", targetBudget: "" },
  ];
  const vendors: SavedVendor[] = [
    ["eden", "Eden Bloom Styling", "Decor,Florals", "Lagos", 900000], ["ndudi", "Ndudi Kitchen", "Catering,Small chops", "Enugu", 9500], ["sugar", "Sugar Lane", "Cake,Desserts", "Lagos", 280000], ["frame", "Frame & Story", "Photography,Video", "Lagos", 850000], ["hall", "The Grand Hall", "Venue,Rentals", "Lagos", 1800000], ["bar", "Classic Bar Co.", "Drinks,Bar", "Abuja", 450000], ["sound", "SoundCraft AV", "Sound,Lighting", "Lagos", 650000], ["guest", "GuestPath Ushers", "Ushers,Guest experience", "Lagos", 180000], ["mc", "Bayo the MC", "MC,Entertainment", "Ibadan", 250000], ["print", "Inkspot Press & Stationery", "Stationery,Invitations", "Lagos", 95000],
  ].map(([key, name, categories, city, price], index) => ({ id: id(`vendor-${key}`), name: String(name), categories: String(categories).split(","), city: String(city), price: Number(price), currency: "NGN", phone: "", email: `hello@${key}.example`, instagram: "", preferred: index < 4 }));
  const groups: BudgetGroup[] = [];
  function budgetGroup(eventId: string, name: string) {
    const key = `${reviewGeneralBudgetGroupId(eventId)}:${name.toLowerCase().replace(/[^a-z]+/g, "-")}`;
    const existing = groups.find(group => group.id === key);
    if (existing) return existing;
    const group = { id: key, name, eventId, currency: "NGN", createdAt };
    groups.push(group);
    return group;
  }
  const items = [
    { name: "Reception styling & florals", group: "Decor & Styling", amount: 1200000 },
    { name: "Guest catering package", group: "Catering & Drinks", amount: 1600000 },
    { name: "Celebration cake & dessert table", group: "Catering & Drinks", amount: 350000 },
    { name: "Photography and event film", group: "Photography & Video", amount: 950000 },
    { name: "Venue hire & furniture", group: "Venue & Rentals", amount: 2200000 },
    { name: "Bar service & welcome drinks", group: "Catering & Drinks", amount: 650000 },
    { name: "Sound, stage & lighting", group: "Music & Entertainment", amount: 850000 },
  ].map(({ name, group, amount }, index): BudgetItem => {
    const event = events[index % 2], vendor = vendors[index], paid = index < 3 ? amount * .5 : 0;
    return {
      id: id(`budget-item-${index}`), groupId: budgetGroup(event.id, group).id, eventId: event.id, name, vendor: vendor.name,
      vendorContact: { name: vendor.name, phone: index === 0 ? reviewBookingPhone : "", whatsapp: index === 0 ? reviewBookingPhone : "", email: vendor.email },
      vendorStatus: "booked", currency: "NGN", budgeted: amount, invoiced: amount, paid, status: paid ? "partially-paid" : "upcoming",
      paymentDate: date(5 + index), installments: [], attachments: [],
      payments: paid ? [{ id: id(`vendor-payment-${index}`), amount: paid, date: date(-12), method: "bank-transfer", reference: "Sample vendor deposit", note: "", createdAt: at(date(-12)) }] : [],
      notes: "Scope agreed. Confirm setup timings on the final vendor call.", createdAt,
    };
  });
  items.push(reviewUnbookedPayment(budgetGroup(events[0].id, "Stationery & Printing"), date(4)));
  const vendorReviews = vendors.map((vendor, index) => {
    const event = events[index % 3 === 0 || index > 3 ? 3 : 2];
    return { id: id(`vendor-review-${index}`), vendorId: vendor.id, eventId: event.id, eventName: event.name,
      rating: index % 4 === 0 ? 4 : 5, note: ["Beautiful attention to detail. The team understood the brief and kept us updated from setup to handover.", "Reliable, well organised and lovely with our guests. We would happily work together again.", "The quality was excellent. A little more notice on arrival time would make the next booking even smoother."][index % 3],
      createdAt: at(date(-30 - index * 4)),
    };
  });
  const checkIns: StaffCheckIn[] = [];
  const ratings: StaffCheckIn["rating"][] = ["Outstanding", "Strong", "Steady", "Needs support"];
  members.forEach((member, index) => {
    for (let month = Math.max(1, thisMonth - 5); month <= thisMonth; month++) {
      if (index === 4 || month === thisMonth && index === 3) continue;
      const rating = month === thisMonth ? (["Outstanding", "Needs support", "Strong", "Steady"] as const)[index] : ratings[(index + month) % 3];
      checkIns.push({ id: id(`check-in-${index}-${month}`), memberId: member.id, month: `${year}-${String(month).padStart(2, "0")}`, rating, note: index === 0 ? "Ada kept the client calm, led the vendor check-ins and caught a timing clash before it reached the final schedule. Keep giving her ownership of the larger celebrations." : index === 1 ? "Tunde is strong with guests and vendors, but two follow-ups slipped this month. Agree a short end-of-day checklist and review it together next month." : index === 2 ? "Kemi handled the guest updates carefully and kept the seating changes organised. Give her the next guest-desk briefing with support from Ada." : "Emeka communicated clearly with the production teams and flagged risks early. Next month, work on documenting the final handover notes.", updatedAt: at(today) });
    }
  });
  const profileReviews: ProfileReview[] = [
    { id: id("client-review-damilola"), eventId: events[3].id, eventName: events[3].name, eventDate: events[3].date, eventType: "Wedding", status: "Verified by planner", services: ["Full planning", "Event-day coordination"], ratings: { "Value": 5, "Quality": 5, "On time": 5, "Communication": 5, "Professionalism": 5 }, author: "Damilola Adeyemi", rating: 5, body: "From our first conversation to the last dance, everything felt considered. We could be present with our families because the team had every detail in hand.", createdAt: at(date(-105)) },
    { id: id("client-review-reni"), eventId: events[2].id, eventName: events[2].name, eventDate: events[2].date, eventType: "Party", status: "Pending", services: ["Full planning", "Event-day coordination"], ratings: { "Value": 5, "Quality": 5, "On time": 5, "Communication": 5, "Professionalism": 5 }, author: "Reni Williams", rating: 5, body: "My birthday felt so personal. The room was beautiful, the food was wonderful and I never had to chase a single vendor. Thank you for making it such a joyful day.", createdAt: at(date(-40)) },
    { id: id("client-review-okoro"), eventId: events[4].id, eventName: events[4].name, eventDate: events[4].date, eventType: "Party", status: "Verified by planner", services: ["Full planning", "Event-day coordination"], ratings: { "Value": 4, "Quality": 4, "On time": 4, "Communication": 4, "Professionalism": 4 }, author: "Mrs Okoro", rating: 4, body: "A thoughtful and dependable team. They listened to our family and made the celebration feel like us. We are looking forward to working together again.", createdAt: at(date(-75)) },
  ];
  const inquiries: PlannerInquiry[] = [
    { id: id("quote-daniel"), name: "Daniel Akinwale", email: "daniel@client.example", subject: "Quote for our company dinner", message: "We are planning a year-end dinner for 200 guests. We need full planning, vendor coordination and support on the day. Could you share your planning fee and what is included?", createdAt: at(date(-2)), status: "open", senderType: "client", eventType: "Corporate", eventDate: date(60), location: "Victoria Island, Lagos", guestCount: 200, budgetMax: 12000000, currency: "NGN", services: ["Full planning", "Event-day coordination"], receivedVia: "Website", requestDetail: "Planning fee quote" },
    { id: id("quote-favour"), name: "Favour Adeyemi", email: "favour@client.example", subject: "Planning quote for our engagement party", message: "We would love an intimate garden celebration for about 100 guests. We have a venue in mind and would like help bringing the styling, food and guest experience together.", createdAt: at(date(-1)), status: "open", senderType: "client", eventType: "Party", eventDate: date(75), location: "Lekki, Lagos", guestCount: 100, budgetMax: 6500000, currency: "NGN", receivedVia: "Referral", requestDetail: "Planning quote" },
  ];
  const replies: PlannerVendorReply[] = [
    { id: id("vendor-reply-eden"), eventId: events[0].id, vendor: vendors[0].name, subject: "Reception styling & florals", message: "Thank you for the brief. Our proposal includes the reception florals, stage styling, guest table centrepieces and full setup. The palette is warm ivory with soft blush accents. We can hold your date for seven days.", createdAt: at(date(-2)), status: "unread", category: "Decor", requestedService: "Reception styling & florals", originalRequest: "Please quote for the reception design for 350 guests, including flowers, stage and tables.", quotedAmount: 1200000, acceptedRequest: true, email: vendors[0].email },
    { id: id("vendor-reply-frame"), eventId: events[1].id, vendor: vendors[3].name, subject: "Photography and event film", message: "Our package covers six hours of photography, a highlight film and edited images delivered through a private gallery. A two-person crew will arrive one hour before guest registration.", createdAt: at(date(-1)), status: "unread", category: "Photography", requestedService: "Photography and event film", quotedAmount: 950000, acceptedRequest: true, email: vendors[3].email },
  ];
  const accounts: PlannerBankAccount[] = [
    { id: id("account-gtbank"), currency: "NGN", bank: "GTBank", name: "AMARA & CO EVENTS · DEMO", number: "0000004821", verification: "verified", isDefault: true },
    { id: id("account-kuda"), currency: "NGN", bank: "Kuda", name: "AMARA & CO EVENTS · DEMO", number: "0000000937", verification: "pending", isDefault: false },
    { id: id("account-usd"), currency: "USD", bank: "Wise", name: "AMARA & CO EVENTS · DEMO", number: "DEMOUSD00004821", verification: "pending", isDefault: false },
  ];
  const questionnaire: QuestionnaireTemplate = { id: id("questionnaire"), title: "Our wedding priorities", category: "Wedding", custom: true, sections: [{ id: id("questions-vision"), title: "The feeling of the day", questions: [{ id: id("question-vision"), label: "What three words describe the celebration you want?", type: "short", required: true }, { id: id("question-moment"), label: "Which moment are you looking forward to most?", type: "short", required: true }] }, { id: id("questions-guests"), title: "Your guests", questions: [{ id: id("question-needs"), label: "Are there any guest needs we should plan around?", type: "short", required: false }] }] };
  const business: BusinessWorkspace = { vendors, vendorReviews, staff, checkIns, reviewRequests: [{ id: id("review-request"), token: id("review-link-amina"), clientId: id("client-amina"), clientName: "Amina Bello", eventId: "", createdAt: at(date(-5)) }], lessons: ["create", "client", "budget", "invoice"] };
  return { events, clients, members, business, profileReviews, accounts, groups, items, inquiries, replies, questionnaire, blockedDates: [date(9), date(10), date(35)] };
}
