import { demoPricing } from "./public-demo-pricing";

export const questions = [
  { id: "start", category: "Getting started", title: "When does a planner use a credit?", answer: "Add a lead for free, keep the brief and prepare a proposal. Use an event credit when the client books and you convert the lead." },
  { id: "events", category: "Getting started", title: "Does it work for other events, not just weddings?", answer: "Weddings, conferences, parties, concerts and other gatherings. Choose your event type when you set up the event." },
  { id: "credits", category: "Pricing", title: "How do event credits work?", answer: demoPricing.answer },
  { id: "client", category: "Planning together", title: "What can my client see?", answer: "Clients can review shared mood boards, questionnaires and decisions. They also control how much access their planner has to the guest list." },
  { id: "guests", category: "Planning together", title: "Do guests need an account to RSVP?", answer: "No. Guests open the personal invitation link sent by their host and reply from their phone." },
  { id: "vendor", category: "Planning together", title: "Can I request a quote for a specific event?", answer: "Yes. Open a vendor’s profile, choose Request quote, select the event and add the services you need." },
  { id: "expiry", category: "Pricing", title: "How long do credits last?", answer: `${demoPricing.validity} This is a preview rule. Final expiry, refund and active-event terms will be shown before a purchase.` },
  { id: "client-pricing", category: "Pricing", title: "Do clients need to pay?", answer: "In this pricing demo, clients can create Standard events for free. Premium uses 1 credit. Who pays when a planner and client work together will be clarified in the final pricing terms." },
  { id: "vendor-access", category: "Planning together", title: "Can a vendor see my whole budget?", answer: "Vendors see the information shared with them for their quotes, tasks and bookings, rather than the full event budget." },
  { id: "phone", category: "Getting started", title: "Can I use NXTEVNT on my phone?", answer: "You can open the website in your phone’s browser. Guests use their invitation link to RSVP. A native mobile app is not included in this preview." },
  { id: "nimi", category: "Getting started", title: "Can I use Nimi yet?", answer: "Nimi is in development. Try the examples to see how it could help with a brief, a checklist or a venue question." },
];

export const costGuideQuestions = [
  {
    id: "cost-ranges", title: "Where do the figures come from?",
    answer: "The guide starts with NXTEVNT’s planner budget templates and applies illustrative adjustments for event type, city and service level. Confirm prices with the people you plan to book.",
    terms: /\b(where.*(figures|numbers|estimates|ranges)|quote or estimate|is (this|it) a quote|current (prices|rates)|estimate.*calculat)/,
    href: "#cost-estimate", label: "Open the calculator",
  },
  {
    id: "cost-guests", title: "What changes when I add guests?",
    answer: "Items marked PG scale with your guest count. The table shows the total for your guests. Fixed costs, such as venue hire and photography, stay the same when you move the slider.",
    terms: /\b(pg|per guest|add(ing)? (more )?guests|more guests|guest count|per person)\b/,
    href: "#compare-levels", label: "See the level comparison",
  },
  {
    id: "cost-extras", title: "What else should I budget for?",
    answer: "Check taxes, transport, setup, overtime and your planner’s fee. You can add a reserve for changes under Planning & contingency in the worksheet.",
    terms: /\b(what else.*(budget|allow)|contingency|taxes|planner.?s fee|hidden costs|overtime)\b/,
    href: "#budget-worksheet", label: "Open the worksheet",
  },
  {
    id: "cost-download", title: "Can I download my estimate?",
    answer: "Use Download starting budget to get a CSV of the estimate. Open the worksheet first if you want to replace the example amounts and download your own figures.",
    terms: /\b(download|save|export|csv|spreadsheet|worksheet)\b/,
    href: "#cost-estimate", label: "Go to the estimate",
  },
  {
    id: "cost-quotes", title: "How should I compare quotes?",
    answer: "Give each vendor the same scope, quantities and hours. Check what their price covers, when payments are due and what happens if the date or guest count changes.",
    terms: /\b(compar\w* (vendor )?(quote|cost|price)s?|vendor (quote|price)s?|when.*payment.*due)\b/,
    href: "/directory", label: "Browse the directory",
  },
];

export type HelpReply = { answer: string; links: { href: string; label: string }[] };
type Topic = { terms: RegExp; reply: HelpReply };

function reply(answer: string, href: string, label: string): HelpReply {
  return { answer, links: [{ href, label }] };
}

function faq(id: string, href: string, label: string) {
  return reply(questions.find(question => question.id === id)!.answer, href, label);
}

const topics: Topic[] = [
  { terms: /\b(expir\w*|how long.*credit|credit.*last|validity)\b/, reply: faq("expiry", "#pricing", "See demo credit rules") },
  { terms: /\b(client.*(pay|free|cost)|free.*client)\b/, reply: faq("client-pricing", "#pricing", "See demo pricing") },
  { terms: /\b(vendor.*(see|access).*budget)\b/, reply: faq("vendor-access", "#clients", "Planning with your client") },
  { terms: /\b(phone|mobile|tablet)\b/, reply: faq("phone", "#nimi", "Explore NXTEVNT") },
  { terms: /\b(nimi|ai|planning assistant)\b/, reply: faq("nimi", "#nimi", "Try the Nimi preview") },
  { terms: /\b(credit[s]?|pricing|premium|standard|subscription|plan cost|how much .*nxtevnt)\b/, reply: reply(demoPricing.answer, "#pricing", "See demo pricing") },
  { terms: /\b(lead[s]?|prospect[s]?|enquir(y|ies)|client books|free to start)\b/, reply: faq("start", "#pricing", "See what’s included") },
  { terms: /\b(rsvp[s]?|invite[s]?|invitation[s]?|guest (site|website|account|link)|dress code)\b/, reply: faq("guests", "#guests", "Explore the guest website") },
  { terms: /\b(quote[s]?|quotations?|book a vendor|assign .*vendor)\b/, reply: faq("vendor", "/directory", "Browse the directory") },
  { terms: /\b(directory|find (a |my )?(planner|vendor)|florists?|caterers?)\b/, reply: reply("The Directory lets you browse planner and vendor profiles. Search by name, service or city and open a profile to see their work.", "/directory", "Open Directory") },
  { terms: /\b(budget[s]?|cost guide|estimate[s]?|cost breakdown|how much .*event)\b/, reply: reply("In an event budget, you can track estimates, invoices, recorded payments and upcoming instalments. The Cost guide has an editable worksheet and questions to ask before you book.", "/cost-guide", "Open Cost guide") },
  { terms: /\b(mood ?boards?|decisions?|questionnaire[s]?|client (access|portal)|what can .*client see)\b/, reply: faq("client", "#clients", "Explore the client workspace") },
  { terms: /\b(check[ -]?in|event day|control room|crew|timeline[s]?)\b/, reply: reply("Use the guest list for check-in and the event timeline to keep everyone in step. The Premium Control room gives the crew a shared phone board for updates on the day.", "#event-journey", "Walk through event day") },
  { terms: /\b(proposal[s]?)\b/, reply: reply("You can prepare a proposal while the event is still a prospect. Share the scope and costs with your client so they can review the plan.", "#event-journey", "Explore the event walkthrough") },
  { terms: /\b(invoice[s]?|receipts?|earnings|payout accounts?)\b/, reply: reply("In the planner workspace, Invoices tracks drafts, sent invoices and recorded payments. Earnings shows your revenue. Payment accounts are under Settings.", "/login", "Open your workspace") },
  { terms: /\b(templates?)\b/, reply: reply("Templates is in the Business section of the planner workspace. It brings event, budget, milestone, agenda and questionnaire templates together.", "/login", "Open your workspace") },
  { terms: /\b(accommodation|hotel rooms?|visa|airport transfers?|aso ebi)\b/, reply: reply("The client manages Aso ebi, Accommodation and Visa & Travel. In a Premium event, planners can add those tabs to see what the client has shared.", "#pricing", "See what’s included in Premium") },
  { terms: /\b(files?|storage|uploads?)\b/, reply: reply("Use Files in an event workspace to organise event documents and see how much storage is used. Premium includes 2 GB of event storage.", "#pricing", "Compare event tiers") },
  { terms: /\b(event types?|weddings?|corporate|part(y|ies)|kinds of events)\b/, reply: faq("events", "#planners", "Explore the planner workspace") },
  { terms: /\b(sign ?up|register|create an account|get started|start planning)\b/, reply: reply("Create an account and choose the role that fits you. If you’re attending an event as a guest, use the invitation link from your host.", "/signup", "Create an account") },
  { terms: /\b(log ?in|sign ?in|password)\b/, reply: reply("Use the Log in page to access your workspace. If you’ve forgotten your password, you can reset it there.", "/login", "Log in") },
  { terms: /\b(vendors?|suppliers?|vendor profile)\b/, reply: reply("Vendors can create a profile with their services and gallery, share it and receive event-specific quote requests.", "#vendors", "Explore the vendor workspace") },
  { terms: /\b(guests?|attendees?)\b/, reply: faq("guests", "#guests", "Explore the guest website") },
  { terms: /\b(client[s]?)\b/, reply: faq("client", "#clients", "Explore the client workspace") },
  { terms: /\b(planner[s]?|what is nxtevnt|what does nxtevnt do|who is .* for)\b/, reply: reply("NXTEVNT is a workspace for planning events with your clients, vendors and guests. Planners can keep enquiries, proposals, budgets, tasks and guest details with each event.", "#planners", "Explore the planner workspace") },
];

export function answerProductQuestion(question: string, previous?: HelpReply, context?: "cost-guide"): HelpReply {
  const query = question.toLowerCase().replace(/[’‘]/g, "'").trim();
  if (previous?.links.length && /^(where (do|can) i (find|see|open) (it|that|this)|where is (it|that)|show me|tell me more)[?.! ]*$/.test(query)) {
    return { answer: "You can find more in the related section below.", links: previous.links };
  }
  if (context === "cost-guide") {
    const match = costGuideQuestions.find(item => item.terms.test(query));
    if (match && !/\b(my account|my payment|my password|ios app|android app)\b/.test(query)) return reply(match.answer, match.href, match.label);
  }
  const match = topics.find(topic => topic.terms.test(query));
  if (match && !/\b(api key|ios app|android app|refund|integration|outage|my account balance|my payment|my password is|download.*app)\b/.test(query)) return match.reply;
  return { answer: "I don’t have a reliable answer to that yet. I can help with features covered here, such as credits, proposals, guests, vendors and event budgets. Try asking about one of those.", links: [] };
}
