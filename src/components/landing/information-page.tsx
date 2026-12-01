import Link from "next/link";
import { PublicPageShell } from "./public-page-shell";
import styles from "./information-page.module.css";

type Document = { title: string; description: string; sections: { title: string; text: string[] }[] };
const documents: Record<string, Document> = {
  privacy: {
    title: "Privacy notice", description: "How information is used when people plan and attend events with NXTEVNT.",
    sections: [
      { title: "Who this notice covers", text: ["This proposed notice covers the NXTEVNT website and workspaces for planners, clients, vendors, staff and guests. The legal operator’s name, address and privacy contact must be added before this notice takes effect.", "For account administration, NXTEVNT determines how account information is used. When an organiser adds guest information or runs an event, the organiser may also have independent privacy responsibilities. The final notice and organiser agreement will explain those roles."] },
      { title: "Information used to run an event", text: ["Depending on the features you use, information may include your name, email, phone number, business profile, event details, guest list, RSVPs, seating, messages, proposals, invoices and payment records. Technical information may include device, browser and security logs.", "Only provide information you are entitled to share. Tell guests how you will use their details. Take extra care with children’s details, dietary information and other sensitive information. Visa and travel requests must not include passports or identity documents."] },
      { title: "Why information is used", text: ["The proposed purposes are to provide accounts and event tools, manage access, deliver requested communications, keep records, resolve support requests and protect the service. The applicable legal basis will depend on the purpose: performance of a contract, legal obligations, consent, or a justified legitimate interest.", "Optional marketing and non-essential tracking must have an appropriate choice. Withdrawing consent should be as straightforward as giving it. The final notice must map each actual processing activity to its legal basis."] },
      { title: "Who can see it", text: ["Event information is shared according to the roles, permissions and links used for that event. A public directory profile is intended to be visible to visitors. Before sharing a guest website, document or crew link, check its access settings.", "Service providers may process information to operate hosting, messaging, payments or support. The final notice must identify the providers or categories involved, their purposes, processing locations and any safeguards for transfers outside Nigeria. Information may also be disclosed where law requires it."] },
      { title: "Nimi and previews", text: ["The homepage Nimi demonstrations use sample content. Editing or approving a sample does not create an event or send a message. The homepage question box uses prepared product answers.", "Before a live AI service processes event information, the final notice must explain the provider, what is sent, retention and any use for model training. Avoid putting sensitive personal information into demonstrations."] },
      { title: "Storage, retention and security", text: ["Some prototype features store data in your browser. Shared devices may expose locally saved information to other users. Clearing browser storage can remove local drafts.", "The final service must publish retention periods or criteria for accounts, event records, communications and backups. It must also explain deletion and any records retained for legal reasons. No fixed retention period or security certification is claimed by this draft."] },
      { title: "Your choices and rights", text: ["Subject to applicable conditions, Nigerian data protection law provides rights to information, access, correction, erasure, restriction, objection and portability, and protections concerning certain automated decisions. You may also withdraw consent and raise a complaint with the Nigeria Data Protection Commission.", "A working privacy contact and identity-check process are required before launch. For guest details controlled by your organiser, contact the organiser as well. Do not send identity documents through the homepage demonstrations."] },
      { title: "Changes to this notice", text: ["The approved notice will carry an effective date. Material changes should be explained before they take effect where required, with fresh consent where needed. This draft is dated 25 November 2026 and is not an active privacy policy."] },
    ],
  },
  terms: {
    title: "Terms of use", description: "A proposed agreement for using the NXTEVNT workspace.",
    sections: [
      { title: "About these terms", text: ["These draft terms describe the proposed relationship between NXTEVNT and the person or business using the service. The operator’s legal name, address, contact details and effective date must be confirmed before acceptance is requested.", "Nothing in these terms is intended to remove rights or remedies that cannot lawfully be excluded, including applicable consumer protections."] },
      { title: "Accounts and permissions", text: ["Use accurate details and keep your sign-in credentials secure. If you act for a business or event organiser, you must have authority to do so. Invite people only to the information and tasks they need, and remove access when it is no longer appropriate.", "Guests may access invitations without creating an account. Account eligibility and any arrangements for minors must be confirmed in the final terms."] },
      { title: "What NXTEVNT provides", text: ["NXTEVNT provides tools to organise event plans, proposals, budgets, guests and collaboration. A listing, estimate or verification indicator does not guarantee availability, quality or a successful event. Check the scope of any verification shown on a profile.", "A planner, client and vendor should agree their own service scope, prices, payment dates, cancellation rules and responsibilities. Those agreements are separate from the use of the NXTEVNT platform."] },
      { title: "Credits, prices and payments", text: ["All prices and credit rules currently labelled demo are illustrative. They are not an offer to sell credits. The homepage does not take payment.", "Before a real purchase, the service must show the full price, applicable taxes or fees, credit use and expiry, upgrade rules and cancellation or refund terms. It must clarify who pays when a planner and client share an event. A recorded payment is a record, not proof that NXTEVNT has transferred or safeguarded funds."] },
      { title: "Your content and other people’s information", text: ["You retain your rights in the content you provide. The proposed licence to NXTEVNT is limited to hosting, processing and displaying that content as necessary to provide the service and follow your sharing instructions.", "You must have permission to use uploaded images, documents and personal information. Do not upload unlawful material, impersonate others, send spam, publish misleading reviews, bypass access controls or interfere with the service."] },
      { title: "AI assistance and estimates", text: ["Review Nimi’s output before relying on it, approving a draft or sharing it with another person. Suggestions and cost estimates can be incomplete or wrong and do not replace supplier quotes or professional advice.", "Homepage demonstrations do not create bookings, approve real proposals or send notifications. Live actions should explain their effect before you confirm them."] },
      { title: "Problems, access and cancellation", text: ["A support channel and escalation process must be published before launch. The final terms should explain how to close an account, export available records, report harmful content and challenge restrictions.", "Access may need to be restricted to protect users, address unlawful activity or meet legal obligations. Where appropriate, the user should receive a reason and an opportunity to resolve the problem. Retention, paid access and refunds must be addressed fairly."] },
      { title: "Changes and disputes", text: ["The approved terms should explain notice for material changes and what happens to existing paid services. Governing law, dispute handling and the operator’s responsibilities require legal review. No liability cap, mandatory arbitration clause or blanket waiver is established by this draft."] },
    ],
  },
  cookies: {
    title: "Cookies & browser storage", description: "What to know about information saved on your device.",
    sections: [
      { title: "Browser storage in this prototype", text: ["Some NXTEVNT prototype features use browser storage to keep local preferences and drafts between visits. This can include event and workspace information. Data saved locally may remain on a shared device until it is cleared.", "The homepage’s Nimi draft and RSVP demonstration use temporary page state. They reset when the page is reloaded and do not send an event draft or RSVP."] },
      { title: "Essential and optional storage", text: ["The final cookie notice must distinguish storage needed for requested functions from optional analytics, advertising and personalisation. It must list the actual providers, purposes and durations after a technical audit.", "Non-essential tracking should remain off until an appropriate choice is made where required. This draft does not assert that an analytics or advertising service is active, or that a consent system has already been implemented."] },
      { title: "Your controls", text: ["You can inspect or clear site data in your browser settings. Clearing it may delete locally saved drafts, preferences or sign-in state. Save or export anything important first.", "A live service’s cookie preferences and privacy contact must be added when its storage inventory and consent requirements are confirmed."] },
    ],
  },
  beta: {
    title: "Beta programme", description: "Trying NXTEVNT while the product is still taking shape.",
    sections: [
      { title: "What to expect", text: ["Features and layouts may change during beta. Availability and reliability may vary. Keep your own copies of important event records and confirm essential arrangements directly with the people involved."] },
      { title: "What is a demonstration", text: ["Examples labelled sample, demo or preview are for exploring the experience. Sample prices are not final. Homepage approvals and RSVP replies do not create real bookings or send messages."] },
      { title: "Sharing feedback", text: ["Report what you were trying to do, what happened and the device or browser you used. Remove guest details, passwords, payment information and private documents from screenshots.", "A dedicated feedback address, response expectations and beta eligibility will be added before enrolment opens. You retain ownership of your feedback; the final programme terms should explain permission to use suggestions."] },
      { title: "Before the beta changes", text: ["The approved programme terms must state how participants will be notified of price changes, the beta’s end, feature removal and any export or deletion window. Joining a preview does not authorise an undisclosed future charge."] },
    ],
  },
};

export function InformationPage({ kind }: { kind: keyof typeof documents }) {
  const document = documents[kind];
  return <PublicPageShell currentPage="information"><article className={styles.document}>
    <header><p className={styles.eyebrow}>NXTEVNT / Information</p><h1>{document.title}</h1><p className={styles.lead}>{document.description}</p></header>
    <aside className={styles.notice}><strong>Draft for review · 25 November 2026</strong><p>This is proposed copy, not an effective policy or agreement. Business details, operational practices and legal review must be completed before publication as final terms.</p></aside>
    <nav aria-label="On this page" className={styles.contents}>{document.sections.map((section, index) => <a key={section.title} href={`#section-${index + 1}`}>{section.title}</a>)}</nav>
    {document.sections.map((section, index) => <section id={`section-${index + 1}`} key={section.title}><h2>{section.title}</h2>{section.text.map(text => <p key={text}>{text}</p>)}</section>)}
    <aside className={styles.sources}><h2>Drafting references</h2><a href="https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf">Nigeria Data Protection Act 2023</a><a href="https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/">FCCPC consumer rights guidance</a><p>These sources inform the draft. They do not confirm NXTEVNT’s implementation or compliance.</p></aside>
    <nav className={styles.related} aria-label="Related information"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cookies">Cookies</Link><Link href="/beta">Beta programme</Link><Link href="/contact">Contact &amp; help</Link></nav>
  </article></PublicPageShell>;
}

export function ContactPage() {
  return <PublicPageShell currentPage="information"><article className={styles.document}><header><p className={styles.eyebrow}>Contact &amp; help</p><h1>Let’s find the next step.</h1><p className={styles.lead}>Help with your account, your event or getting started.</p></header>
    <div className={styles.helpGrid}>{[
      { title: "New to NXTEVNT?", text: "Browse common questions about planning, guests and demo pricing.", href: "/#questions", action: "Explore FAQs" },
      { title: "Can’t sign in?", text: "Reset your password using the email address on your account.", href: "/forgot-password", action: "Reset your password" },
      { title: "Looking for an invitation?", text: "Your host’s invitation link takes you to the right event. Ask them to resend it if it’s missing.", href: "/#guest-help", action: "Guest invitation help" },
      { title: "Need a planner or vendor?", text: "Explore profiles and choose the right people for your event.", href: "/directory", action: "Browse the directory" },
    ].map(item => <section key={item.title}><h2>{item.title}</h2><p>{item.text}</p><Link href={item.href}>{item.action}</Link></section>)}</div>
    <aside className={styles.notice}><strong>Direct contact details are being confirmed.</strong><p>A support email, privacy contact and official social links will be added here. This preview does not send support requests. Please don’t enter sensitive information into the homepage demos.</p></aside>
  </article></PublicPageShell>;
}
