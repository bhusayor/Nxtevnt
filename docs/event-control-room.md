# Event Control room

The planner configures **posts on the day**, separately from crew reports.

- Summary cards count all posts, Ready to go, and Pending set-up.
- A post becomes Ready when it has a point person, a named phone contact, and an “If it goes wrong” plan. The planner can override readiness using the badge and return to automatic readiness from the post menu.
- Posts expand inline. A point person can be entered without an account or selected from the crew roster. Each post supports one backup name and up to three contacts.
- Save post commits the fields together, including a valid contact still in the inline add fields. Save failures preserve drafts. Collapsing a post preserves its draft.
- Shown/Hidden controls the crew board. Pinning and up/down controls set its order. Deleted posts retain their existing activity history.
- Public/Passcode and Link stops configure access. The default stop is midnight after the event in the event time zone. Going live requires at least one shown post name; incomplete setup does not block it.
- Saved templates copy post names, visibility, pinning and plans. They omit crew, contacts, reports and access settings. Loading appends missing posts without replacing existing event content.
- The compact setup and a sticky live mobile preview sit side by side on desktop. On smaller screens the Phone preview button opens the same board. Draft point people, contacts and plans update the preview before saving; drafts are never persisted by preview actions.
- Passcode selection reveals a code field and Generate action inline with Public/Passcode. Generated codes use cryptographic randomness and are shown for sharing, while only a salted hash is saved.
- Phone preview uses the same CrewBoard component as the crew route. Preview reports never persist.
- Fine, Watching and Help now are live reports. No status is assumed before the first check-in, and changing setup readiness never changes a report.

## Prototype boundary

Event data and templates currently use browser-local storage. Crew links only work in the browser containing that event. The local passcode gate stores a salted hash, expires with the link, and rechecks on report. It is a UI prototype, not server authentication. Cross-device sharing requires server-side access enforcement, expiry, identity/crew assignment validation, secure passcode derivation and live subscriptions before production use.

## Verification

`node tests/control-room-reference.test.cjs` covers the reference flow and local data behavior. `node tests/premium-guest-services.test.cjs` retains integration checks with the other Premium tabs.
