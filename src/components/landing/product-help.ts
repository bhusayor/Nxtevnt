import { creditPacks } from "@/lib/planner-credits";

export const questions = [
  { id: "start", category: "Getting started", title: "Can I start before a client books?", answer: "Yes. Add a lead for free, keep the brief and prepare a proposal. Use an event credit when the client books and you convert the lead." },
  { id: "events", category: "Getting started", title: "What kinds of events can I plan?", answer: "Weddings, corporate events, parties and other gatherings. Choose your event type when you set up the event." },
  { id: "credits", category: "Pricing", title: "How do event credits work?", answer: "A Standard event uses one credit. Premium uses two. You can also upgrade a Standard event later with one additional credit." },
  { id: "client", category: "Planning together", title: "What can my client see?", answer: "Clients can review shared mood boards, questionnaires and decisions. They also control how much access their planner has to the guest list." },
  { id: "guests", category: "Planning together", title: "Do guests need an account to RSVP?", answer: "No. Guests open the personal invitation link sent by their host and reply from their phone." },
  { id: "vendor", category: "Planning together", title: "Can I request a quote for a specific event?", answer: "Yes. Open a vendor’s profile, choose Request quote, select the event and add the services you need." },
  { id: "nimi", category: "Getting started", title: "Can I use Nimi yet?", answer: "Nimi is in development. Try the examples to see how it could help with a brief, a checklist or a venue question." },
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
  { terms: /\b(nimi|ai|planning assistant)\b/, reply: faq("nimi", "#nimi", "Try the Nimi preview") },
  { terms: /\b(credit[s]?|pricing|premium|standard|subscription|plan cost|how much .*nxtevnt)\b/, reply: reply(`${questions[2].answer} A single credit is ₦${creditPacks[0].price.toLocaleString("en-NG")} and credit packs are available in the planner workspace.`, "#pricing", "See pricing") },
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

export function answerProductQuestion(question: string, previous?: HelpReply): HelpReply {
  const query = question.toLowerCase().replace(/[’‘]/g, "'").trim();
  if (previous?.links.length && /^(where (do|can) i (find|see|open) (it|that|this)|where is (it|that)|show me|tell me more)[?.! ]*$/.test(query)) {
    return { answer: "You can find more in the related section below.", links: previous.links };
  }
  const match = topics.find(topic => topic.terms.test(query));
  if (match && !/\b(api key|ios app|android app|refund|integration|outage|my account balance|my payment|my password is|download.*app)\b/.test(query)) return match.reply;
  return { answer: "I don’t have a reliable answer to that yet. I can help with features covered here, such as credits, proposals, guests, vendors and event budgets. Try asking about one of those.", links: [] };
}
