# Spring Spree '27

Historical setup snapshot of the earlier prototype migration. Use the current [README.md](../README.md) and [integration guide](../SETUP_INTEGRATIONS.md) instead.

MERN-style npm workspace repository for the NIT Warangal cultural festival website. This migration preserves the original dark/red/navy design, rotating logo and smoke effects, hamburger menu, digital ID form, student preview and downloadable PNG.

The larger website requirements are in [PROJECT_PLAN.md](PROJECT_PLAN.md). Implementation status and limitations are tracked in [PROGRESS.md](PROGRESS.md).

## Structure

```text
client/
  public/assets/          Original logo and smoke textures
  src/
    components/           Shared header and ID card
    pages/                Home, digital ID form and ID preview
    services/             Student API and session-preview storage
    styles/               Original stylesheet with migration additions
  index.html
  vite.config.js          Local same-origin API proxy
server/
  src/
    config.js             Environment configuration
    app.js                Express application and built-client serving
    index.js              Startup, database connection and shutdown
    models/               MongoDB student schema and unique indexes
    repositories/         Mongoose persistence operations
    controllers/          ID registration and private photo responses
    routes/               API routing, prototype gate and upload limits
  test/                   HTTP tests with an injected repository
scripts/dev.mjs           Cross-platform client/server dev launcher
tests/ui/                 Browser migration checks
```

## Local development

Use Node.js 22.12+ (Node 24 recommended) and npm. In PowerShell use `npm.cmd`/`npx.cmd` if execution policy blocks their `.ps1` wrappers.

```powershell
npm.cmd ci
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
npm.cmd run dev
```

Open **http://127.0.0.1:5173**. The Express server listens on **http://127.0.0.1:8080**. Both bind to loopback. Keep the hostname consistent; browser session storage and cookies are origin-dependent. Stop both processes with Ctrl+C.

Without MongoDB, public pages and the ID form still load. ID submission gives an unavailable message because the local prototype API is disabled by default. To run just the client use `npm.cmd run dev:client`; to run just the API use `npm.cmd run dev:server`.

### Exercise the local ID prototype

1. Start a local MongoDB service or configure a development MongoDB connection in `server/.env`.
2. Set `ALLOW_DEV_ID_REGISTRATION=true` in that file. Use synthetic student details only: this form does not verify ownership of an email account.
3. Restart the API. It connects to MongoDB and initialises unique email/roll-number indexes before accepting ID registrations.
4. Open `/digital-id.html`, enter a name, roll number and eligible email, and optionally a JPEG/PNG/WebP photograph of at most 2 MB.
5. Submit to reach `/id-card.html` and download `Spring-Spree-27-ID.png`.

The prototype policy defaults to `student.nitw.ac.in` to match the old form. `STUDENT_EMAIL_DOMAINS` supports a comma-separated list; confirm the official domain policy before implementing production authentication. Domain matching does **not** verify identity.

MongoDB persists IDs across restarts. A duplicate email or roll number returns 409 and never overwrites an existing record. Session storage contains the preview fields using the original `springSpreeStudent` key; the backend gives the creating browser an HttpOnly preview cookie valid for 24 hours. Photos are accessible only with that cookie and the matching student ID. Missing/expired photos use a placeholder. Clearing cookies or registering another student invalidates access to the earlier photo from that browser. Login-based recovery is future work.

This is a local prototype, not an authenticated student profile, admission credential, attendance record or event registration. The card retains the original footer wording for visual continuity. Production ID issuance must use verified identity before it can be relied on as official evidence.

## Configuration

| Location / variable | Purpose |
| --- | --- |
| server/.env: `PORT` | API port, default 8080. |
| server/.env: `MONGODB_URI` | MongoDB connection; never commit credentials. |
| server/.env: `ALLOW_DEV_ID_REGISTRATION` | Explicit local prototype opt-in; always ignored when NODE_ENV=production. |
| server/.env: `STUDENT_EMAIL_DOMAINS` | Exact allowed email domains for prototype validation. |
| client/.env: `API_PROXY_TARGET` | Dev-only API upstream; defaults to http://127.0.0.1:8080. |

All browser requests use relative `/api` URLs. There are no credentials in frontend configuration. Development uses the Vite proxy; production serves the built client through Express on the same origin. If hosting the client separately, configure a reverse proxy for `/api` and SPA fallback; do not expose private photos as static files. No access to the official festival domain is assumed.

## API contract

The original frontend's request/response shape is retained, with an optional `hasPhoto` response field. The prior server was not included in this repository; compatibility with a separately hosted backend must be verified independently.

| Method / path | Behaviour |
| --- | --- |
| GET /api/health | Process health, JSON `{ "status": "ok" }`; not a database-readiness probe. |
| POST /api/students/register | Multipart fields `name`, `rollNumber`, `email`; optional `photo` file. 201 returns `{ "student": { "id", "name", "rollNumber", "email", "hasPhoto" } }` and preview cookie. |
| GET /api/students/:id/photo | Binary image for the owning preview session; 401 without a cookie, 404 for unavailable photo or nonmatching/expired session. |

Failures return `{ "message": "..." }`. Validation/upload errors return 400, duplicate records 409, throttling 429, disabled prototype 503 and unexpected failures 500. MongoDB stores bounded photos alongside the student document for this small prototype; reconsider storage if photo usage grows. File signatures are checked; this is not a complete media sanitisation pipeline.

## Checks

```powershell
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:ui
```

Backend tests exercise real HTTP/multipart handling using an injected test repository, including duplicates, domain validation, upload limits, private photos and the production gate. They do not verify MongoDB availability or database race behaviour. UI tests mock the registration API to verify preserved pages, old URLs, form failures/retry, storage, PNG download, mobile layout and reduced motion.

To use an installed Edge browser instead of downloading Chromium, set `$env:PLAYWRIGHT_CHANNEL = 'msedge'` before `npm.cmd run test:ui`.

## Build and serve

```powershell
npm.cmd run build
$env:NODE_ENV = 'production'
npm.cmd start
```

Express serves `client/dist` and the old `/index.html`, `/digital-id.html` and `/id-card.html` bookmarks, as well as `/digital-id` and `/id-card`. This production command serves public pages; ID endpoints remain disabled until production authentication is implemented. Put Express behind a same-origin HTTPS reverse proxy when deploying. This task does not configure or publish hosting.

## Migration notes

The old HTML and imperative JavaScript are replaced by React pages/components and a student service. The old stylesheet and all three brand assets are relocated without a visual redesign; the original assets remain byte-identical. html2canvas is now a pinned npm dependency loaded only on download, replacing the external CDN script. The hidden duplicate card markup is consolidated into one ID component. Missing About/events/sponsors/team sections remain pending; their existing menu links are retained.

Google authentication, complete student profiles, event registrations, dashboards and Wrapped are separate phases. See PROGRESS.md before choosing the next task. Nothing is pushed automatically.
