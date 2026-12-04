# Spring Spree '27 implementation progress

Historical snapshot of the earlier MERN migration. For current status/setup, read [PROGRESS.md](../PROGRESS.md) and [README.md](../README.md).

Last updated: 2026-12-05 (Asia/Calcutta).

Requirements: [PROJECT_PLAN.md](PROJECT_PLAN.md). Development instructions: [AGENTS.md](AGENTS.md).

## Current status

The user authorised a MERN-style restructure while preserving the existing functionality. The migration is implemented as npm workspaces: `client/` uses React/Vite and `server/` uses Express/Mongoose. The original static entry files and imperative JavaScript have been replaced by React components, pages and services. All three original brand assets are relocated byte-for-byte, and the original CSS is retained with small accessibility/mobile additions.

Preserved: branded hero, rotating logo/smoke/neon effects, menu navigation, digital ID form, optional photo, session preview, missing-session redirect and PNG download. Legacy `.html` URLs and clean ID routes are supported. No GitHub push or hosting deployment was performed.

The new API supplies the previously absent ID persistence/photo contract as an explicitly enabled local prototype. It is disabled by default and always disabled under NODE_ENV=production until verified Google authentication is implemented. It does not implement event registration or prove student identity.

### Migration verification

- `npm test`: 7 backend HTTP tests passed with an injected repository (not a live MongoDB instance).
- `npm run build`: passed; html2canvas is lazy-loaded from the pinned npm dependency instead of a CDN.
- `PLAYWRIGHT_CHANNEL=msedge npm run test:ui`: 5 browser checks passed using installed Edge. Verified legacy URLs/menu/mobile spacing, mocked registration success, preview reload, PNG download, missing/corrupt storage, loading/error/retry states and reduced motion.
- Reviewed mobile form, desktop preview and generated PNG screenshots; corrected a mobile header/menu overlap found during review.
- Express built-client HTTP smoke checks returned 200 for `/`, `/index.html`, both legacy ID URLs, both clean ID URLs and `/api/health`.
- Combined `node scripts/dev.mjs` startup verified both servers; the Vite proxy returned 200 for health and 503 for the intentionally disabled ID endpoint. Preview processes were stopped after checking.
- Original and relocated asset Git hashes match for all three images. `git diff --check` passed. Initial dependency installation reported zero known vulnerabilities.
- Sandbox restrictions prevented Vite's parent-directory resolution; build/browser checks passed after running with the required tool escalation. The Sites installer could not fetch dependencies in the sandbox; direct npm installation succeeded with network permission and a workspace-local cache.
- MongoDB is not installed/running here. Actual persistence, database index creation and duplicate races remain unverified against a live database. Google authentication, profiles, event registrations, dashboards and Wrapped remain pending.

### Current next task

Implement Google login and backend token verification, replacing the local prototype gate with authenticated student identity. Confirm eligible domains and connect a development MongoDB instance first; verify persistent records/unique indexes with it. Reuse the migrated ID UI and the same student identity for the full profile and later event registrations.

Setup, local opt-in, configuration, API contract and checks are documented in README.md. Development instructions are updated in AGENTS.md. The audit below records the **pre-migration** source state; its original paths and absent-backend findings are historical, not the current structure.

## Repository audit

### Inventory and existing functionality

| Path | Current purpose / reusable work |
| --- | --- |
| index.html | Festival branding, animated logo hero, tagline and hamburger navigation. |
| digital-id.html | Name, roll number, institutional email and optional photo form; hidden ID markup. |
| id-card.html | Separate ID preview and PNG download button. |
| css/style.css | Shared dark/red/navy styling, mobile breakpoint, form/card styles, logo/smoke/neon animations. |
| js/script.js | Guarded menu, form submission, sessionStorage-based ID preview and html2canvas download handlers. |
| assets/ | Existing logo JPEG and two smoke textures. Logo is 4,298,768 bytes (about 4.1 MiB); smoke textures are not referenced by current source. |

- Stack: plain HTML, CSS and browser JavaScript. No framework or build tool is configured.
- One external runtime dependency is referenced: html2canvas 1.4.1 from cdnjs in id-card.html. No package manifest or dependency lockfile is present.
- No backend source, database configuration, OAuth setup, README, automated tests, CI or deployment configuration is included.
- Tracked .DS_Store files are present at the root and in assets; no .gitignore is present.
- Initial git working tree was clean; the inspected latest commit was `7cd0adf` (Updated Spring Spree website).
- Existing reuse opportunities: logo, visual palette, form/card styling, menu interaction and PNG export approach. Export suitability for Wrapped remains to be evaluated.

### Missing requirements

- Home introduction, confirmed-date countdown, featured events, shows, sponsors, registration CTA and social links.
- Event catalogue, categories/search/filtering, details, rules, eligibility, venue/schedule/deadlines and availability.
- Pro-show/talk-show content, sponsor tiers/links, About, organising team, contact and FAQ content.
- Verified Google login, backend institutional eligibility enforcement and persistent reusable student profiles. Phone, department and year fields are absent from the prototype.
- Individual/team event registrations, member eligibility, database uniqueness, atomic capacity enforcement, deadlines and confirmation records.
- Student dashboard, protected admin management, event-wise CSV exports, announcements and statistics.
- Wrapped registration summary and 1080 x 1920 PNG export. The existing ID card is a separate prototype feature and does not satisfy Wrapped.
- Production security controls, load testing, deployment and operational setup documentation.

### Findings and priorities

| Priority | Finding and evidence | Implication / planned response |
| --- | --- | --- |
| High | js/script.js posts to `http://localhost:8080/api/students/register` and loads photos from the same origin. Backend is absent. | Registration cannot be reproduced from this checkout alone. In deployment localhost points at each visitor's machine. Introduce configurable API access and document the backend contract before relying on this flow. |
| High | Email eligibility is only a form pattern in digital-id.html; the browser sends no authentication token. | Current source does not establish verified student identity. Implement verified Google identity and backend domain checks; audit any separately supplied backend. |
| High | ID fields and student ID are read from editable sessionStorage; the photo URL uses that ID. | Preview is not proof of eligibility or attendance. Server-side photo access control must be verified; backend exposure cannot be concluded from this frontend alone. |
| High | No server code is available for reviewing validation, authorisation, uniqueness, capacity, rate limits or uploads. | These controls are unverified and remain required before real student registrations. Browser image MIME checks are insufficient; server file limits and validation are needed if uploads remain. |
| Medium | Successful registration response is logged in js/script.js and student personal fields are stored in sessionStorage. | Remove unnecessary personal-data logging when updating the flow; establish a deliberate data-storage/access policy. Session data does not constitute a persistent profile. |
| Medium | Links to #about, #events, #sponsors and #team have no matching home sections. | Navigation currently reaches missing content. Add real destinations as public pages are implemented. |
| Medium | Menu toggles aria-expanded but has no Escape handling, close-on-navigation behaviour, aria-controls or changing label. CSS has continuous motion without reduced-motion handling. | Improve keyboard interaction and motion accessibility; verify focus and contrast in a browser. |
| Medium | Header/nav markup is repeated across three pages; card markup exists on both digital-ID pages; CSS contains repeated selectors and menu animation rules. | Share patterns incrementally and avoid divergent copies. These duplications alone do not justify a framework rewrite. |
| Medium | PNG export depends on a CDN script without an integrity attribute and a cross-origin student photo. | Review dependency delivery; validate CORS, image loading and failed/missing-photo behaviour before claiming PNG export works. |
| Medium | Form uses alerts, assumes a successful JSON response shape and does not disable repeat submission. | Add consistent loading/errors and response validation. Server duplicate prevention remains necessary even with a disabled button. |
| Medium | Large logo, blurred moving backgrounds and narrow mobile breakpoint coverage. | Optimise assets and profile mobile rendering; actual performance/overflow issues need browser measurement. |
| Low | No README/tooling/ignore rules; tracked OS metadata. | Add reproducible setup and repository hygiene incrementally without removing tracked files as part of this audit. |

### Audit validation and limits

- Read all three HTML pages, shared JavaScript, stylesheet, file inventory, asset sizes and git status/history.
- `node --check js/script.js`: passed.
- Source inspection confirms the four missing home anchor destinations and hardcoded localhost endpoints.
- No browser, network integration, registration, photo download, security penetration or load tests were run. Backend implementation and runtime availability are unknown. No configured build/test suite exists to run.
- No hardcoded credentials were observed in the inspected application source. This is not a secrets-history scan or a backend security certification.

## Initial architecture direction (superseded by the authorised migration)

Retain the static frontend while establishing a reproducible development baseline. Introduce a single backend and database when authentication/registration requires them; Node/Express and MongoDB are candidates from the requirements, not decisions already made. Explain the deployment, authentication and data-integrity tradeoffs before introducing them. Consider React only when concrete shared UI/state needs justify migration. Avoid microservices.

Preserve the digital ID pages. Integrate their identity data with the single authenticated profile when that system is implemented. Do not treat a downloaded ID as verified event registration or attendance.

## Initial recommended first implementation task (completed within migration)

**Phase 1: establish reproducible local development and a configurable API boundary.**

Scope:

1. Add a README with a verified static HTTP serving command, repository structure and the current digital-ID limitation.
2. Replace duplicated localhost API origins with one documented public configuration point, with local/deployment examples and no secrets in browser configuration.
3. Document the existing registration/photo request and response contract inferred from js/script.js. Clearly separate that inferred contract from a verified server implementation.
4. Give the form a clear loading/error state and safe handling of unavailable API, invalid JSON and malformed success responses; preserve the existing pages and successful redirect/preview/download path.
5. Propose the minimal backend/authentication architecture before implementing a server. Determine whether the referenced backend exists separately.

Acceptance criteria:

- A fresh checkout can serve all three pages using documented steps.
- The API origin can change in one place and no localhost URL is duplicated through request handlers.
- An unavailable backend produces a clear recoverable state and permits retry without uncaught errors; repeat submissions are disabled while pending.
- The inferred API contract and unverified backend dependency are explicit.
- Verify the menu/pages and mocked success/failure paths in a browser. Record actual backend integration as pending if the service is unavailable.
- Update this tracker with checks performed and remaining decisions. Do not claim real identity or registration security is delivered by this task.

## Implementation checklist

### Phase 1 - Foundation

- [x] Inspect repository, stack, dependencies and existing features.
- [x] Record architecture/security findings and phased roadmap.
- [x] Save supplied requirements and development instructions.
- [x] Reproducible local setup, README and configurable same-origin API boundary.
- [x] User-authorised React/Express/MongoDB repository structure, shared UI components and development/test commands.
- [x] Preserve original design, assets, legacy URLs and ID functionality in React; add local prototype API.
- [ ] Finalise production authentication architecture and verify a real MongoDB connection.
- [x] Add ignore rules and remove legacy OS metadata/empty folders after relocating application files.
- [ ] Complete the wider accessibility baseline as the remaining pages are built.

### Phase 2 - Public website

- [ ] Complete Home content and registration CTA; gate countdown on confirmed date.
- [ ] Event discovery with categories, search and filters.
- [ ] Event details with rules, eligibility, schedules, deadlines and availability.
- [ ] Shows, sponsors, About/team, contact/FAQ and social links.
- [ ] Maintainable content configuration and consistent loading/error/empty states.

### Phase 3 - Authentication

- [ ] Google login and backend verification of institutional eligibility.
- [ ] Persistent reusable student profile with all required fields.
- [ ] Public browsing remains available without login.

### Phase 4 - Registration

- [ ] Individual registration with extra event fields and confirmation.
- [ ] Teams, member eligibility, configurable sizes and duplicate rules.
- [ ] Backend/database duplicate prevention and concurrent capacity enforcement.
- [ ] Optional capacity, registration open/closed status and deadlines.

### Phase 5 - Dashboards

- [ ] Student profile, registered events, teams, confirmations and schedules.
- [ ] Authorised admin event/configuration and registration management.
- [ ] Registration search/filter, event-wise CSV and basic statistics.
- [ ] Sponsor and announcement management.

### Phase 6 - Festival Wrapped

- [ ] Student registration summary with accurate registration wording.
- [ ] Configurable sponsor branding and 1080 x 1920 PNG download.

### Phase 7 - Production readiness

- [ ] Security validation, backend input validation, access control and rate limiting.
- [ ] Registration concurrency/load testing and data-integrity verification.
- [ ] Mobile/keyboard/reduced-motion verification and image/performance optimisation.
- [ ] Deployment configuration, environment documentation and domain-independent setup.

## Pending inputs and decisions

- A local Express/Mongoose API now implements the inferred ID contract. If a previous server exists separately, review its data and contract before connecting or migrating it; none has been accessed or overwritten.
- Confirm eligible institutional domains; the prototype uses student.nitw.ac.in but the supplied requirements do not define an exact domain list.
- Confirm festival dates/timezone, event data, team rules, sponsors, artists, organiser contacts and approved brand content as those features are built.
- React/Vite, Express and MongoDB/Mongoose are selected for the requested restructure. Select the Google authentication provider and deployment target next. No official-domain access is assumed.
- Clarify whether student photos remain necessary; they are part of the existing digital ID prototype, not a required core profile field.

## Work log

- 2026-12-05: Completed source-level repository audit; copied requirements verbatim to PROJECT_PLAN.md; created AGENTS.md and this tracker. JavaScript syntax check passed. No application files changed, no commits created and nothing pushed.
- 2026-12-05: Migrated the user-authorised file structure to React client and Express/Mongoose server workspaces. Preserved branding and ID flows, added a protected local photo-preview mechanism, validation, unique indexes, disabled-by-default prototype gate, README, lockfile and backend/browser checks. Removed superseded HTML/JS entry files after verifying their React replacements. Live MongoDB integration remains pending. Nothing committed, pushed or published.
