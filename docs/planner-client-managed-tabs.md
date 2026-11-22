# Client-managed event tabs

The planner views of Website, Aso ebi, Accommodation and Visa & Travel are read-only. The client owns creation, editing, publishing, availability, confirmations and payment records. Adding a tab to the planner workspace only changes navigation; it does not create or publish a client service.

For this review, all four planner tabs display labelled example content and local images. Examples are constructed in memory by `plannerClientServicePreview`, never written to the event, Client Hub, guest pages, budgets or invoices. Existing saved content is preserved and is not mixed with example totals. Opening option details, viewing requests, filtering and previewing the website cannot save changes. Planner add/edit/request/payment dialogs are not mounted. Client Hub keeps its existing creation components, including cloth image uploads, for the client-side implementation.

## Linked-client flow to implement with Client Hub

1. Link the event to the authenticated client's account. A client name or a planner-created contact alone must not grant access or indicate a completed account link.
2. The client adds Website, Aso ebi, Accommodation or Visa & Travel to that event and chooses what to share. Draft content stays in Client Hub. Planner tab visibility and client content sharing are separate settings.
3. The planner sees shared content on the same event record. Show the responsible client and the last client update. No planner create, edit, publish, book, confirm or payment-recording action is offered in this phase.
4. Guest requests belong to the client's service workflow. Planner summaries and request details show the client's latest statuses for coordination. Requests, held rooms, money received and external bookings remain distinct. Keep currencies separate; hide room availability when there is no real allocation.
5. If the event is not linked, explain that client content will appear after linking. If linked but nothing is shared, show a client-owned empty state. If sharing is withdrawn, stop showing the content; never silently substitute sample records for real content. An explicitly selected sample preview may remain available for team review.
6. Website is a planner preview of the client's existing website. Do not redesign, publish or expose a public link before the client has shared a published website. Keep the existing client website design flow intact.

Authenticated account linking, cross-device sync and sharing permissions are future work. Current planner samples intentionally do not claim that any of these are connected. Control room remains planner-owned and is unaffected.
