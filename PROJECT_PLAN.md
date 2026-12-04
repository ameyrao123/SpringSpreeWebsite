# Spring Spree ’27 — Website Development Plan

## 1. Project Overview

Build a modern, responsive official festival website for Spring Spree ’27, the cultural festival of NIT Warangal.

The website should serve as a central platform for festival information, event discovery, student registrations, sponsorship visibility and registration management.

The system should be scalable, secure and easy to maintain without unnecessary architectural complexity.

## 2. Development Instructions

Before writing any code:

- Analyse the existing repository, technology stack, folder structure, dependencies and implemented features.
- Identify reusable components and incomplete functionality.
- Preserve existing working features.
- Identify security issues and architectural problems.
- Prepare a phased implementation plan.
- Avoid rewriting the entire project unless technically necessary.
- Do not introduce unnecessary dependencies or microservices.

## 3. Public Website Pages

### Home
- Animated Spring Spree ’27 branding.
- Festival introduction.
- Countdown to the festival.
- Featured events.
- Pro-show and talk show highlights.
- Sponsor logos.
- Registration call-to-action.
- Social media links.

### Events
- Browse all available events.
- Categories, search and filtering.
- Individual event details.
- Rules, eligibility, venue, schedule and registration deadline.
- Individual and team registration support.
- Registration availability status.

### Pro-Shows and Talk Shows
- Artist and guest announcements.
- Promotional images and descriptions.
- Schedule and venue details.
- Content that can be updated without major code changes.

### Sponsors
- Title sponsors.
- Associate sponsors.
- Event partners.
- Brand logos and website links.

### About
- About Spring Spree.
- About NIT Warangal.
- Organising team information.

### Contact and FAQ
- Organiser contact information.
- Frequently asked questions.
- Social media links.

## 4. Authentication and Student Profiles

Implement a single authentication system with a reusable student profile.

- Google authentication.
- Restrict student event registrations to eligible NIT Warangal institutional email addresses.
- Validate the institutional email domain on the backend.
- Create the profile only once.
- Reuse student information across all event registrations.

Student profile fields:

- Full name
- Roll number
- Institutional email
- Phone number
- Department
- Year of study

Public visitors should be able to browse the website without logging in.

## 5. Event Registration System

Support both individual and team registrations.

### Individual Registration
- One-click registration using the existing student profile.
- Additional event-specific fields where required.
- Prevent duplicate registrations.
- Registration confirmation.

### Team Registration
- Team leader creates and registers the team.
- Team name and member details.
- Configurable minimum and maximum team size.
- Validate member eligibility.
- Prevent duplicate participation in the same event where applicable.

### Registration Rules
- Most events will be free and will not require participation limits.
- Support optional registration capacity limits.
- Support opening and closing registrations.
- Handle simultaneous registration requests safely.
- Enforce registration limits and duplicate checks on the backend.

Do not implement a payment gateway unless explicitly required later.

## 6. Student Dashboard

Provide each authenticated student with a personal dashboard containing:

- Profile information.
- Registered events.
- Team registration details.
- Upcoming event schedules.
- Registration confirmation status.
- Event rules and venue information.

## 7. Spring Spree Wrapped

Create a shareable, aesthetically designed festival registration summary inspired by Spotify Wrapped.

- Available to every registered student.
- Include student name, registered events and total registration count.
- Include Spring Spree branding and configurable sponsor logos.
- Generate a downloadable PNG image.
- Instagram Story dimensions: 1080 × 1920.
- Use visually engaging layouts and typography.
- Clearly distinguish registration from actual attendance or participation.

## 8. Admin Dashboard

Build a simple, protected admin dashboard. Do not overengineer it.

Admin capabilities:

- Create, edit and delete events.
- Configure registration deadlines and capacity.
- Configure individual or team registration.
- Enable or disable registrations.
- View registered students.
- View registered teams.
- Search and filter registration records.
- Export event-wise registration data as CSV.
- Manage sponsor logos.
- Manage announcements.
- View basic registration statistics.

Initially, only authorised administrators require management access. Separate club or event manager accounts are not required.

## 9. Design Requirements

The website must feel like a premium cultural festival website rather than a generic college management portal.

- Mobile-first responsive design.
- Consistent Spring Spree branding.
- Strong visual hierarchy.
- Modern typography.
- Smooth, performance-conscious animations.
- Accessible colour contrast.
- Optimised images and assets.
- Reusable UI components.
- Consistent loading, error and empty states.

Use the existing Spring Spree logo and brand assets wherever available. Do not invent official branding or confirmed artist information.

## 10. Technical Requirements

Prefer the existing repository's technology stack if suitable.

If essential components are missing, consider:

- Frontend: React
- Backend: Node.js and Express
- Database: MongoDB
- Authentication: Google OAuth or Firebase Authentication

Technical priorities:

- Secure authentication and authorisation.
- Backend input validation.
- Database-level duplicate prevention.
- Safe concurrent registrations.
- Environment variables for credentials.
- No hardcoded secrets.
- Optimised database queries.
- Proper error handling.
- Rate limiting on sensitive endpoints.
- Deployment configuration.
- Clear README and setup instructions.

Do not assume access to the official springspree.nitw.ac.in domain. Domain configuration must remain independent of the application.

## 11. Implementation Phases

**Phase 1 — Foundation**
- Repository audit.
- Local development setup.
- Architecture review.
- Shared components and design system.

**Phase 2 — Public Website**
- Home page.
- Event discovery.
- Event details.
- Sponsors, pro-shows and other informational pages.

**Phase 3 — Authentication**
- Google login.
- Institutional email validation.
- Reusable student profiles.

**Phase 4 — Registration**
- Individual registrations.
- Team registrations.
- Capacity and deadline management.

**Phase 5 — Dashboards**
- Student dashboard.
- Admin dashboard.
- Registration exports.

**Phase 6 — Festival Wrapped**
- Shareable registration summary.
- Sponsor branding.
- Image generation and download.

**Phase 7 — Production Readiness**
- Security testing.
- Registration load testing.
- Mobile responsiveness.
- Performance optimisation.
- Deployment.

## 12. Working Instructions for Codex

Act as a senior full-stack engineer collaborating with me throughout development.

- Explain significant architectural decisions before implementation.
- Work in small, testable phases.
- Maintain an implementation checklist.
- Track pending features and known issues.
- Do not delete existing functionality without approval.
- Do not push changes to GitHub without my approval.
- Keep the architecture simple and maintainable.
- Prioritise a working MVP before advanced visual effects.

Start by inspecting the existing repository. Report what is already implemented, what is missing, what needs improvement and the recommended next development step. Do not immediately rewrite or modify the codebase.
