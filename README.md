# Spring Spree '27

React/Vite + Express/Mongoose festival website for NIT Warangal. Everyone can browse public events, past shows, sponsors, About/team and Contact/FAQ. Student features require a verified Google identity at the approved exact `student.nitw.ac.in` domain.

## Run locally

Node.js 22.12+ and npm are required; verification used Node 24. In PowerShell:

```powershell
cd C:\Users\merug\SpringSpreeWebsite
npm.cmd ci
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. Ctrl+C stops the app. `npm.cmd` avoids PowerShell's blocked `npm.ps1` wrapper. Individual commands are `npm.cmd run dev:client` and `npm.cmd run dev:server`.

Without external services, public pages show labelled draft examples and empty states; student features show configuration-required messages. Compare existing `.env` files with the updated examples; they are not overwritten automatically.

**Enable student functionality using [SETUP_INTEGRATIONS.md](SETUP_INTEGRATIONS.md)**. It covers Firebase Google sign-in, browser settings, private Admin credentials, MongoDB Atlas/local replica set, administrator UID and acceptance checks. Never share credentials in chat or put them in React configuration.

## Implemented features

- Home with existing animated branding, introduction, featured events, shows, sponsors, announcements and student CTA. Countdown requires an explicitly confirmed date.
- Poster-inspired navy, ivory and maroon styling across existing pages, system serif/sans typography (no font downloads), responsive desktop/mobile navigation, restrained textile detailing and reduced-motion support. Shared UI styles live in `client/src/styles/festival.css`; the original logo animation remains in `style.css`.
- Local heritage artwork decorates selected homepage margins through CSS masks using existing brand colours: a lantern, a lotus divider, and the user's pavilion illustration converted to a transparent monochrome outline for Featured events. The pavilion uses an optimised lossless WebP with a retained PNG source; mobile reduces its size. The earlier botanical SVG remains available as an unused asset.
- A transparent peacock extracted from the supplied textile reference sits partially beneath the Pro-shows card. The second placement beside the team section was removed at the user's request.
- Additional user references were converted to transparent monochrome linework before use: hanging lanterns across Spree Spirit, a dancer behind the event cards, minaret towers centred behind “for the campus,” and an ornate horse above the footer aligned to the website's right edge. Source PNGs and optimised WebPs are local; generation prompts are in `docs/cultural-additions-prompts.txt`.
- Homepage outlines share one background layer beneath all cards. The lantern group preserves its natural proportions behind the left introduction heading, and the dancer sits behind Featured events. A browser pixel comparison verifies that decorative artwork cannot paint over opaque card interiors.
- The approved Unslop polish keeps this identity while standardising card/control spacing, readable metadata, desktop navigation rows and page-heading hierarchy. Existing line art is softened locally behind text; About/Contact and empty states use quieter surfaces. No additional dependencies or features. Method credit: [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), CC BY 4.0.
- Event search/category/status filters, detailed rules/eligibility/venue/schedule/deadline and registration type.
- Past/announced/draft pro-show/talk-show archive, sponsor tiers, About/team, Contact/FAQ and configurable social links.
- Firebase Google login exchanged for bounded server cookies; backend identity/domain verification, CSRF/Origin checks, explicit administrator UIDs, logout and revoked/expired-session handling.
- Persistent student profile completion/editing/recovery: name, unique roll number, verified email, phone, department, year and optional private photo.
- Individual registrations and consent-based teams with existing eligible accounts, validated extra fields, deadlines, optional capacity, persistent confirmations and retry protection.
- Student dashboard with invitations, registrations, schedules, rules and venues. Admin dashboard with event create/edit/archive, registration controls, search/filter, CSV exports, statistics and public-content/image management.
- Backend-authorised Wrapped and 1080 x 1920 PNG pages; four events per image preserve readability for many events. Long names, empty collections, six selected sponsor logos and failed-image fallback are supported.
- Existing profile-card PNG export and legacy `.html` URLs. Authenticated cards ignore legacy storage. All cards distinguish profiles/previews from registration or attendance.

Real artists, past shows, sponsors, contacts, team and dates have not been invented. Add approved content using `/admin`; the archive capability is implemented but real archive entries are awaiting content.

## Structure

```text
client/public/assets/          Original assets and optimised logo variants
client/src/auth/               Firebase browser sign-in and session context
client/src/components/         Header, footer, cards and loading/page states
client/src/pages/              Public pages, profile, dashboards, Wrapped, legacy ID
client/src/services/           Same-origin API, CSRF and PNG rendering
client/src/styles/             Preserved original CSS plus festival UI
server/src/middleware/         Firebase authorization, CSRF, shared rate limiting
server/src/models/             Profiles, events, registrations, unique participation
server/src/services/           Transactions, content, event editing, readiness
server/src/routes/             Public, auth, profile and protected admin APIs
server/test/                   HTTP and real temporary MongoDB integration tests
tests/ui/                      Browser tests with mocked identity/API responses
scripts/dev.mjs                Combined development launcher
docs/                          Historical migration documentation
```

## Configuration and security

Browser/build settings in `client/.env` are public: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`. `API_PROXY_TARGET` configures only the local proxy. Private settings belong in `server/.env`: `MONGODB_URI`, `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS`, `CSRF_SECRET`, `ADMIN_FIREBASE_UIDS` and server origin/domain/proxy policy. Requests use relative `/api` URLs through a same-origin proxy/server.

- Verified accounts live in `verified_accounts`, separate from unverified prototype `students`. UID/email are unique; incomplete profiles use a partial unique roll-number index. No email-based legacy linking occurs.
- Sessions are HttpOnly, SameSite=Lax, five days, Secure with `__Host-` names in production, checked for revocation. Recent Google authentication and signed CSRF/Origin checks protect login. Every mutation is CSRF-protected. Production cannot enable the prototype or Firebase emulator.
- Admin permissions come only from the server UID allowlist. Protected profiles/photos, teams, dashboards, Wrapped and exports enforce server identity/ownership.
- Replica-set transactions atomically commit confirmation, unique event/student participation and capacity updates, using a conditional event write and database time. Request keys and hashes support retry/lost-response recovery. Pending teams reserve no places; capacity counts students for individual events and teams for team events.
- Revision-checked event edits cannot reduce capacity below confirmations or alter registration schema after history exists. Archive events instead of deleting history.
- Photos and admin assets have byte/pixel bounds, are decoded/resized/re-encoded and stripped of metadata. Ready instances use shared MongoDB rate-limit buckets. Set proxy hops precisely and block direct Express access behind a proxy.
- CSV exports require admin authorization, quote values, neutralise spreadsheet formulas and stream a cursor. No personal-data/token logging, payments, Firestore application database or extra manager roles are introduced.

The Firebase npm umbrella includes unused Firestore packages transitively; this application does not use Firestore. A root gRPC override selects a patched release because that upstream unused client dependency pins an old minor. Retain the lockfile and verify dependency changes with clean install/build/tests.

## Checks

```powershell
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:ui
```

Alternatively use installed Edge: set `$env:PLAYWRIGHT_CHANNEL = 'msedge'` before `npm.cmd run test:ui`.

Backend tests start an isolated **real MongoDB replica set** in `spring_spree_test` using mongodb-memory-server; the first run can download a binary to ignored `.test-mongodb/`. Tests do not use/reset your `.env` database. They verify indexes, concurrency, capacity, duplicates, overlapping teams, rollback, consent, deadlines, profile recovery/uniqueness and access control. Firebase verification is explicitly injected/mocked in tests, with no runtime bypass.

Browser tests mock APIs while exercising guest/student/admin flows, mobile layouts, errors, expiry, legacy PNG and Wrapped dimensions. These tests do not verify live Firebase/Atlas credentials. See [PROGRESS.md](PROGRESS.md) for exact results and remaining acceptance work.

## Production serving

```powershell
npm.cmd run build
$env:NODE_ENV = 'production'
npm.cmd start
```

Configure HTTPS `APP_ORIGIN`, strong shared CSRF secret, production database and private Firebase credentials first. Express serves `client/dist` and app routes. `/api/health` reports process health; `/api/ready` returns 200 only when database/transaction/index readiness is established. Database failures leave student APIs unavailable; public draft fallback remains available. Deployment requires proper TLS/proxy settings, secret handling, backups, monitoring and real-account acceptance testing. Nothing is published or pushed automatically.

Requirements: [PROJECT_PLAN.md](PROJECT_PLAN.md). Instructions: [AGENTS.md](AGENTS.md). Setup: [SETUP_INTEGRATIONS.md](SETUP_INTEGRATIONS.md). History: [docs/MIGRATION_HISTORY.md](docs/MIGRATION_HISTORY.md).
