# Spring Spree '27 progress

Updated 2026-12-05 (Asia/Calcutta). Base revision: `4b061a3`; working tree was clean before implementation. No push, deployment, purchase or destructive database migration was performed.

Requirements: [PROJECT_PLAN.md](PROJECT_PLAN.md) and the user's full implementation request. Setup: [SETUP_INTEGRATIONS.md](SETUP_INTEGRATIONS.md). The previous migration audit is preserved in [docs/MIGRATION_HISTORY.md](docs/MIGRATION_HISTORY.md) as historical context.

## Current implementation

The application is implemented across public pages, Firebase session integration, verified profiles, individual/team registration, dashboards/admin management and Wrapped. External service credentials and approved programme content remain manual setup. Live Google sign-in and the user's Atlas deployment have not been verified.

The user confirmed that everyone can browse public pages and only student features require the exact `student.nitw.ac.in` domain. The server's policy is configurable; server/.env.example records that approval. No complete institutional address is hardcoded into authorization.

- [x] Preserve MERN foundation, existing branding/assets, animations, reduced motion, legacy URLs and profile-card PNG.
- [x] Public Home, event catalogue/filtering/details, past/announced/draft shows, sponsor tiers, About/team, Contact/FAQ/social links and announcements. All navigation destinations exist.
- [x] Structured public content plus protected admin editing/image uploads. Unconfirmed facts stay empty or clearly draft; countdown requires a confirmed date.
- [x] Google browser sign-in and Firebase Admin verification; recent auth, verified email/provider/domain, bounded HttpOnly cookies, production Secure policy, CSRF/Origin checks and sign-out/revocation.
- [x] Backend UID-based administrator authorization; no user-editable roles or production bypass.
- [x] Persistent unique UID/email profiles with partial unique roll index, completion/editing, private photo and recovery after cleared storage/lost login responses.
- [x] Separate legacy/verified collections with no email-only promotion. Remove misleading official-participant preview wording; authenticated cards ignore sessionStorage identity.
- [x] Server-only MongoDB connection, readiness separate from health, replica-set validation, index establishment and graceful shutdown.
- [x] Individual/team registrations, extra fields, existing eligible complete members, in-app consent, pending-team decline/cancel and persistent confirmations.
- [x] Atomic availability/capacity/participation/confirmation writes; unique event/student participation; idempotency key/hash replay safety; transaction retries. Team capacity counts teams; pending teams reserve nothing.
- [x] Student dashboard with invitations, confirmations, rules, venues and schedules.
- [x] Admin event create/edit/archive, revision/history protection, capacity/schema validation, registration search/filter/pagination, event-wise formula-safe CSV, statistics and content management.
- [x] Authorised Wrapped summary and 1080 x 1920 PNG pages, four events per page, long text, empty state, selected sponsors and image-failure fallback. Registration wording never implies attendance.
- [x] Bounded decoded/re-encoded photos/assets, shared rate limits, safe errors, documented reverse proxy policy and optimised logo variants.
- [x] Beginner integration guide, environment examples, README and current development instructions.

## Verification record

- Final backend run: **22 passed**. Real temporary MongoDB replica-set tests cover identity/profile indexes, simultaneous duplicate requests, final-place competition, overlapping members, rollback, consent, deadlines, recovery, auth rejection, ownership, decoded/private images, capacity reductions and admin/CSV authorization. A complete HTTP route workflow verifies profile → event → confirmation → dashboard → Wrapped → safe export. Firebase verification is mocked through explicit test injection, not an environment bypass.
- Final browser run: **12 passed** using installed Edge. Mocked APIs cover public/guest/student/admin pages, legacy storage rejection, profile editing, registration/consent, expiry, controls, error/retry, old PNG and exact Wrapped dimensions.
- Production frontend build passed; Firebase and html2canvas are lazy chunks.
- Built Express smoke test: 19 app/public API routes returned 200; database readiness correctly returned 503 without a configured database. `git diff --check` passed (only normal Windows line-ending notices).
- Reviewed mobile home, ID/profile and Wrapped screenshots plus exported PNG. Refined long-text word wrapping after review.
- Original logo retained (4,298,768 bytes); active 256px/640px WebP variants are 24,538 / 102,208 bytes.
- Dependency review upgraded Firebase browser/Admin and sharp; regenerated the lockfile with patched gRPC resolution. A repeat **npm ci passed**, and final **npm audit reported zero vulnerabilities**.
- Final review refined pending-team capacity checks, deterministic insertion order, streamed CSV, safe JSON errors and word wrapping. The concurrency suite found a duplicate retry that could see its own newly full event; recovery now runs inside each transaction snapshot as well as before it. All affected backend/browser checks passed afterward.

## Awaiting user configuration/content

- [ ] Create Firebase project/web app, enable Google and authorize local/deployment hostnames; enter public web values in client/.env.
- [ ] Enter Firebase Admin credentials privately on the server; configure a strong shared CSRF secret.
- [ ] Create an Atlas/local development replica set, scoped database user/network permissions and enter private MONGODB_URI.
- [ ] Verify actual institutional Google sign-in and profile recovery; configure the initial admin's Firebase UID server-side.
- [ ] Verify live Atlas persistence, real revocation, production HTTPS/cookies/proxy and cross-device behavior after services are configured.
- [ ] Enter approved event programme, past shows, artists, sponsors, contacts, social links, team and confirmed dates through admin.
- [ ] Establish production hosting, backups, monitoring and deployment load/acceptance checks. Local concurrency tests are not a production capacity benchmark.

## Scope and limits

- No payments, Firestore application database, extra manager accounts, invented official facts, automatic production seed or destructive reset.
- Pending teams can decline/cancel. Confirmed withdrawal is not offered by the current MVP. In-app invitations do not send email/messages.
- All team members must already have verified accounts and complete profiles. Pending proposals may overlap; unique participation permits only one conflicting confirmation.
- Events with history can be archived; mode/team-size/extra-field schema changes require a new event. No history is deleted.
- Public-content management uses a validated JSON editor with examples and bounded image uploads for a simple admin implementation.
- Catalogue queries are bounded to 200 entries; student records/admin events to 500; admin records paginate by 100. CSV streams all event records. Revisit catalogue/student pagination if programme size exceeds these bounds.
- Synthetic legacy `students` records are isolated and untrusted. Their private preview cookie has no authority on verified routes; no records were deleted or promoted.

## Work log

- 2026-12-05: Continued from the user's committed MERN migration, implemented the full website in place, confirmed the student-domain policy, exercised real local MongoDB transactions/concurrency with mocked identity and browser flows, and wrote the external integration guide. Actual service credentials and approved content remain with the user.
