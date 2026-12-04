# Development instructions

## Project context

- Build the official Spring Spree '27 cultural festival website for NIT Warangal.
- Treat PROJECT_PLAN.md as the requirements source. Read PROGRESS.md for the current audit, implementation checklist, known issues and next task.
- The repository now uses npm workspaces: `client/` (React/Vite) and `server/` (Express/Mongoose). The original static prototype was migrated at the user's request. Preserve its branding, navigation, digital ID registration, preview and PNG download behaviour.
- The new backend supports an explicitly enabled local-only ID prototype. It is not verified Google authentication or event registration. Do not enable unauthenticated registration in production.

## Working process

- Before application changes, inspect the current repository, dependencies, relevant code and git status. Reuse existing working features and brand assets.
- Explain significant architectural decisions before implementing them. Prefer the existing stack where suitable; React, Node/Express, MongoDB and Google OAuth/Firebase are candidates, not mandated choices.
- Work in small, testable phases. Prioritise a working MVP before advanced effects. Avoid wholesale rewrites, unnecessary dependencies and microservices.
- Do not delete existing functionality without the user's approval. The user has authorised changing the original file structure and migrating functionality to MERN; preserve the digital ID flow in React and the legacy `.html` URLs.
- Do not push to GitHub without the user's approval.
- Update PROGRESS.md after meaningful work with completed items, validation results, pending work and known issues. Mark work complete only when verified; distinguish source inspection from runtime verification.
- Keep README setup instructions current. Use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`. Keep credentials in environment variables; never commit secrets or log student personal data.

## Product and design

- Keep public information browsable without login.
- Reuse the supplied Spring Spree logo and assets. Do not invent official branding, confirmed artists, dates, sponsors or organiser details. Label unconfirmed content clearly.
- Build mobile-first, accessible pages with reusable UI, consistent loading/error/empty states, optimised assets and performance-conscious motion. Respect reduced-motion preferences.
- Use a single Google authentication system and one reusable student profile containing name, roll number, institutional email, phone, department and year of study.
- Support individual and team registrations, configurable team sizes, deadlines, open/closed registration and optional capacity. Most events are free and unlimited.
- Do not add payments unless explicitly requested. Initially support authorised administrators only; do not introduce club/event-manager account systems.
- Wrapped must export a 1080 x 1920 PNG with student name, registered events, count and configurable sponsor branding. Describe registrations accurately; do not imply attendance or participation.
- Keep application configuration independent of access to springspree.nitw.ac.in.

## Backend and data integrity

- Verify authentication and authorisation on the backend for every protected operation. Browser storage and client email patterns are not proof of identity.
- Validate the verified institutional email domain on the backend. Confirm the eligible domain policy before implementing it; the prototype's student.nitw.ac.in pattern alone is not an authoritative policy.
- Validate backend input and team-member eligibility. Enforce duplicate prevention at database level and capacity/duplicate rules atomically under simultaneous requests.
- Protect administrator routes and exports. Rate-limit sensitive endpoints, handle errors consistently and optimise database queries.
- If retaining photo uploads, validate file content/type and size on the server and protect student photo access. Do not trust browser MIME checks.

## Validation

- Run checks appropriate to the change and report limitations. `npm test` runs backend HTTP tests with an injected test repository; these do not verify real MongoDB behaviour. `npm run build` builds the client. `npm run test:ui` runs Chromium migration checks; install its browser with `npx playwright install chromium` if necessary.
- Keep the npm lockfile current. A clean checkout uses `npm ci`. Do not add another package manager or a separate lockfile per workspace.
- For UI changes, verify navigation, mobile layouts, keyboard use, reduced motion and failure states. For identity/registration changes, verify unauthorised access, domain rejection, duplicates, deadlines and concurrent capacity enforcement.
- Never describe the digital ID or PNG flow as end-to-end working until the actual backend and browser behaviour have been exercised.
