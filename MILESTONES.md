# Milestones

## M0 Proposal

**Which story did you cut from the MVP, and why?**
The private journal was cut because it needs a sixth entity and is separate from the core support flow. Participants can report a chat, but admin transcript access was cut to preserve the rule that only participants can read messages. Admins can review report metadata and manage accounts.

## M1 Frontend prototype

**What state lives in the store and what stays inside a component? Why?**
The store holds state that several pages or the router need: the provider list with its filters, loading and error flags (so the filters survive going to a detail page and back), and the logged-in user (the route guard and the header both read it). A component keeps state that only it uses: the register form values and its touched flags, the detail page's provider, and the helpline and queue lists. Keeping local state local makes each page easier to follow and test.

**Where is a field validated?**
On the client, in `utils/validation.ts`. One pure function checks username length and characters, password length and the match with the confirmation, and the form shows each message under its field after blur or submit. The "username already taken" check needs data, so it runs against the API in the auth store. The real API will validate again with DTOs, because client checks can be bypassed.

## M4 Feature complete

M4 completes the member and volunteer chat flow, report handling, admin tools, and the provider-search stretch feature. Messages and queue state use REST polling every five seconds, as agreed for this course prototype; there are no WebSockets.

The REST endpoints are documented with Swagger UI at `/docs` and an OpenAPI JSON document at `/docs-json`.

**How does reporting preserve chat privacy?**
Only a chat participant can submit a report. Admins can see the report reason, time, status, and participant usernames, but the report endpoint does not include message bodies and admins cannot open conversations or message history.

**What does the provider-search stretch feature include?**
Visitors can combine name, province, language, provider type, free-only, and delivery filters. Results are restricted to verified providers and paginated at 10 per page.
