# Navigation and business pages

Plan contains Overview, Events, Notes, Budget and Tasks. Business contains Profile, Bookings, Invoices, Vendors, Clients, Templates and Team. Guide and Settings remain at the bottom, including in the collapsed and mobile navigation. Avatar links open Profile; Settings has a separate destination.

Availability redirects to Bookings. Both legacy questionnaire-library routes redirect to Templates → Questionnaires. Existing event/questionnaire links remain valid.

## Connected data

- **Invoices / Earnings:** invoices remain on their lead or event. Earnings reads fee payments once, rather than adding invoice receipts to those same payments a second time. Currencies are kept separate. Invoices show billed outstanding; Earnings shows total fee outstanding. Pre-invoice fee credit is applied to an invoice only by the planner’s explicit action. Allocation preserves total money received and is idempotent.
- **Quote requests:** incoming client inquiries requesting quotes appear on Invoices. Reply with invoice opens creation against a matching client lead/event’s agreed fee. When no record exists, a short inline step creates a free lead with the agreed fee, without using an event credit. Existing client plans without a fee link back to their fee editor. Sharing a linked invoice removes that request from the waiting-to-invoice list. This does not close the wider client inquiry or create a second event.
- **Payment accounts:** Settings uses the profile’s existing account collection. Lists mask the number and support one default per currency, filtering and removal. Newly entered details are always pending verification. Shared invoices expose payment details only for a verified default account in the matching currency. No bank/BVN checks or payments are simulated as verified.
- **Vendors:** preserve My Vendors, NXTEVNT Vendors, Quote Requests and Reviews. My Vendors includes saved contacts and budget vendors, with Cards/List views, category chips and current-event filtering. Current means booked on an upcoming, non-cancelled event. Directory profiles are identified as illustrative previews. Received quotes use the existing accept-to-budget and conversation flows.
- **Clients:** client contacts and linked event records stay connected. Reviews use the existing profile review collection and average. Personal review requests accept one response and then close; submitted reviews appear on the public profile. Inquiries live in Bookings/Overview; quote-to-invoice actions live in Invoices.
- **Templates:** Event, Questionnaire, Budget, Milestone and Agenda types share one home. Existing template stores and starters are reused. An edited questionnaire saves as a copy. Event/budget/milestone choices prefill the existing creation flow without discarding client/date fields. Applying agenda rows is additive and makes that tab visible.
- **Team:** existing member IDs and assignments are preserved. Staff details include roles, planning permission configuration and monthly pay records. Monthly performance notes have a rating and note; only the owner can write them. Shared read views contain only notes explicitly shared with the selected lead planner. Downgrading or removing a lead revokes those shared notes without deleting the owner’s history.
- **Guide:** fourteen linked journey steps and fifteen lessons across Basics, Next level and Pro. Event-specific links use the selected event. Completion is an explicit, reversible action saved in the workspace.

## Invoice actions and vendor presentation

Invoice rows expose Record payment, View and a portalled overflow menu. Mark as paid opens a reviewable payment form with the remaining balance. Create updated version retains earlier invoice fields in version history, keeps the invoice identity and shared link, and preserves receipts. Duplicate opens an unsaved draft without payments or public links; its amount remains limited to the uninvoiced agreed fee. Receipts include the recorded invoice payments. Download PDF opens a printable document with the browser’s Save as PDF option; document text is escaped.

Vendor cards use locally stored photography and original illustrative sample logos. Sources are recorded in `public/images/vendors/ATTRIBUTION.md`. Services, locations, current-event and preferred-vendor filters share one searchable dialog. Multiple options combine with OR within services/locations and AND between filter types. Active selections can be removed individually or cleared together; Cards and List use the same results.

## Vendor profiles and video lessons

View profile opens a centred modal with Overview, Gallery, Reviews and Your events. Contact and pricing actions remain available beside the content. Event bookings read the vendor’s existing budget items, balances and dated payments, with links to the relevant event budget. The repeated “Keep the booking connected” shortcut has been removed; budget links remain in Your events. Reviews can be written without leaving the profile. Preferred-vendor changes persist, and directory profiles resolve to existing saved vendors by name to avoid duplicates. Only known sample vendors have illustrative galleries; other contacts receive an honest empty state. Vendor profile information is read-only for planners. Contact links require valid saved details, and reserved sample email domains are not used for email actions.

The Guide shows compact level summaries and expands only the selected level’s five lessons. Each lesson opens a player with only that level’s playlist; Previous/Next never jumps directly into a different level. Saving the fifth completed lesson opens a level-completion modal. Continue to Next level/Pro is explicit, while Stay here keeps the planner on the completed level. Skipped lessons must be completed before this transition; failed progress saves cannot show a false completion. Completed levels can be reviewed again.

The current approved prototype uses labelled interactive previews with three lesson-specific process screens, play/pause, replay and step controls. Final videos can be configured in `src/lib/planner-guide-media.ts`, including caption and poster URLs; configured recordings use the native video player with captions. A failed recording falls back to the preview. Try it now/yourself links target the relevant page and selected event. Playback completion prompts practice or the next lesson; progress is recorded only through the explicit completion action and remains reversible. Moving between lessons never silently marks skipped lessons complete.

## Vendor requests, bookings and sharing

- **Request quote:** select an upcoming active event, search/group services with multiple selections, add scope notes and choose notification preferences. Requests persist separately from budgets and appear both in the profile’s Quotes tab and the workspace’s Quote Requests tab. In the local vendor preview, Prepare quote creates a reply tied to that request and event. The planner can then use the existing accept-to-budget flow. Quote currency is retained and checked against the event. In-app preview responses work locally; email/SMS transport is not connected and WhatsApp remains coming soon.
- **Book for an event:** record a booking already agreed with the vendor. Choose an existing compatible budget item or a new item/group, enter the agreed event-currency total and an optional payment date. One budget write marks the vendor Booked while preserving existing invoices, payments, receipts and schedules. Repeated operation IDs do not duplicate bookings; another vendor’s item cannot be overwritten. Leads, cancelled/past events, stale currencies and amounts below recorded invoice/payment totals are rejected. This records the planner’s agreement without charging money or claiming external vendor confirmation.
- **Share profile:** copy a link or open WhatsApp, Email, Facebook or X with a prepared share. A portable public summary at `/vendors/[id]` travels in the URL fragment, so the recipient does not need the sender’s local storage. Only the vendor name, services, city, currency and starting price are encoded; display images are derived from the illustrative catalogue. Contacts, private reviews, preferences, event IDs, notes and balances are excluded. This is a snapshot of the shared details, not a hosted live vendor-directory record.

`tests/vendor-profile-actions.test.cjs` covers booking preservation, idempotency and failed writes; quote requests and vendor replies; service search and notification validation; profile action wiring; and Unicode-safe portable sharing with an explicit public-data allowlist.

## Prototype boundaries

Workspace records are browser-local. Role configuration and owner/lead performance projections are implemented in the UI and local mutation layer; production authentication and server authorization are not connected. Review and invoice links work with data stored in that browser. There is no live bank verification, vendor-directory API, payroll transfer or outgoing email/SMS delivery.

## Review content

Business-page visits populate the prototype once with linked sample events, clients, invoices, fee receipts, vendors, bookings, reviews, staff, private monthly check-ins, payment accounts and questionnaire content. The examples include ₦4,350,000 in received planning fees and ₦1,900,000 in outstanding shared invoices. Dates are relative to the first visit; received payments never land in the future.

Population is additive, preserves existing records and bank defaults, and uses no credits or outgoing messages. A completion marker prevents duplicates and keeps deleted samples from reappearing. Invalid existing storage aborts population; failed writes roll back. Sample bank accounts remain pending verification. Set `NEXT_PUBLIC_BUSINESS_DEMO_CONTENT=off` to disable automatic population. `tests/business-demo-content.test.cjs` checks reconciliation, date boundaries, preservation, privacy, collisions, rollback and repeat visits.

## Validation

`tests/business-pages.test.cjs` exercises fee reconciliation, credit allocation, currency separation, account defaults/masking/status, vendor grouping, private note access/revocation, review closure, invoice creation, guide progress and questionnaire copies. Existing prospect, questionnaire, create-event, sidebar and Premium integration tests are retained.

Vendor galleries show three photos across the full profile width, with larger collections capped at four columns. Each photo opens a large preview with previous/next controls, arrow-key navigation, mobile swipe and focus restored to the clicked photo on close. The shared profile uses the same gallery.
