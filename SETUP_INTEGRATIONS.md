# Connect Firebase and MongoDB

The website can show public pages before these services are connected. Student sign-in, profiles, registrations and administrator management require both services. Use a development Firebase project and development database first; use separate credentials/databases for production.

Never paste private keys, passwords, session tokens or MongoDB connection strings into chat. Enter secrets only in `server/.env` on your computer or your hosting provider's secret settings.

## 1. Prepare the project

Open PowerShell:

```powershell
cd C:\Users\merug\SpringSpreeWebsite
npm.cmd ci
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
```

The commands preserve existing configuration. Open each `.env` in your editor; compare it with its current `.env.example` and add new settings. Do not simply replace an existing file containing credentials.

## 2. Create the Firebase web identity project

1. Open the [Firebase console](https://console.firebase.google.com/) and create a development project. Analytics is not required by this application.
2. In Project settings → General, add a **Web** app. Give it a descriptive nickname. Firebase Hosting is not required.
3. Copy only the web configuration values into `client/.env`:

```dotenv
VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=your-web-app-id
```

These identify the browser app and are public settings; they are not Admin credentials. Do not put a service account JSON, MongoDB URI or private key in any `VITE_` setting. This app imports only Firebase Authentication; do not create a Firestore database.

4. In Authentication, open Sign-in method / providers, enable **Google**, choose the support email requested by the console, and save.
5. In Authentication → Settings → Authorized domains, add your local hostnames (`localhost` and `127.0.0.1`) and later your real deployed website hostname. Enter hostnames, not paths or port numbers. Retain the Firebase-provided auth domain. Do not assume the official festival domain is available.
6. For this repository's normal local URL, open `http://127.0.0.1:5173` and use the matching server `APP_ORIGIN`. If choosing localhost instead, use it consistently and change `APP_ORIGIN` to `http://localhost:5173`.

The Google popup and provider setup follow the [official Firebase Google sign-in guide](https://firebase.google.com/docs/auth/web/google-signin). The browser keeps Firebase identity in memory only; the backend exchanges a recent ID token for a session cookie.

## 3. Configure Firebase Admin securely

1. In Firebase Project settings → Service accounts, generate an Admin SDK private key for development.
2. Save the downloaded JSON in a private directory **outside this repository**, for example `C:/Users/merug/FirebaseKeys/spring-spree-dev.json`. Do not commit or share it.
3. In `server/.env`, set:

```dotenv
FIREBASE_PROJECT_ID=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=C:/Users/merug/FirebaseKeys/spring-spree-dev.json
```

The server uses Application Default Credentials, as described in the [Firebase Admin setup guide](https://firebase.google.com/docs/admin/setup). In production, prefer a managed service identity when supported; otherwise mount the JSON through the hosting provider's secret-file feature and set its server-only path. The browser never receives this file.

4. Generate a CSRF secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated random value into `CSRF_SECRET` in `server/.env`. Keep the same value across instances of one deployment; use a different value for development and production.

Session cookies are HttpOnly, SameSite=Lax, bounded to five days and Secure in production, with `__Host-` names there. Login requires recent Google authentication, verified email and the approved domain. Every authenticated request verifies the Firebase session, including revocation. Login and mutations also require a signed CSRF token and exact Origin. See [Firebase session-cookie guidance](https://firebase.google.com/docs/auth/admin/manage-cookies).

## 4. Create a MongoDB Atlas development database

1. Open [MongoDB Atlas](https://cloud.mongodb.com/) and create a project for development. Create a replica-set deployment using a tier you deliberately select after reviewing its displayed cost. No service purchase is performed by this code.
2. In Database Access / Database Users, create a dedicated database user with a strong generated password. Grant **readWrite on the specific `spring_spree_dev` database**, rather than administrator access or access to all databases. Restrict access to the intended cluster where available. This account is separate from your Atlas website login.
3. In Network Access / IP Access List, add your current public IP for local development. For deployment, allow the application server's egress IPs or a private network. Avoid unrestricted global access.
4. In the deployment's Connect → Drivers flow, choose the Node.js driver and copy its connection string into `server/.env`, replacing placeholders locally. Include the application database name:

```dotenv
MONGODB_URI=mongodb+srv://DB_USER:URL_ENCODED_PASSWORD@CLUSTER_HOST/spring_spree_dev?retryWrites=true&w=majority
```

Replace all capitals; the shown URI is a template. Percent-encode special characters in the username/password. The `MONGODB_URI` is private and belongs only on the server.

Atlas replica-set setup, scoped users and network controls are documented in [cluster creation](https://www.mongodb.com/docs/atlas/tutorial/create-new-cluster/), [database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/) and [IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

The server checks replica-set support, creates required indexes before accepting registration traffic and reports readiness separately from process health. It does not seed, drop, merge or reset your data automatically.

### Local MongoDB alternative

Use a replica set, not a standalone MongoDB service. After installing MongoDB Community Server and mongosh, a loopback-only, single-member **development** example is:

```powershell
# Terminal 1, from the project directory; use an unused port/data directory.
New-Item -ItemType Directory -Force .local-mongo/data
mongod --dbpath .local-mongo/data --port 27018 --bind_ip localhost --replSet rs0
```

```powershell
# Terminal 2, once the process is running.
mongosh --port 27018
```

At the mongosh prompt, paste:

```javascript
rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "localhost:27018" }] })
```

Then set:

```dotenv
MONGODB_URI=mongodb://localhost:27018/spring_spree_dev?replicaSet=rs0
```

Do not run these commands against an existing production data directory or port. For the underlying deployment requirements, see [MongoDB's development replica-set guide](https://www.mongodb.com/docs/manual/tutorial/deploy-replica-set-for-testing/). Automated backend tests start their own isolated temporary replica set and do not use this database or your `.env` URI.

## 5. Set the student eligibility policy

The user confirmed that public visitors can browse all public content and only student features require the exact institutional domain:

```dotenv
STUDENT_EMAIL_DOMAINS=student.nitw.ac.in
INSTITUTIONAL_DOMAINS_APPROVED=true
ALLOW_DEV_ID_REGISTRATION=false
APP_ORIGIN=http://127.0.0.1:5173
```

The backend checks Google's verified claims, never a submitted email or a Google domain hint. Subdomains/suffix lookalikes are rejected. Additional domains must be deliberately approved before adding them. Production login is blocked if domain approval is not set.

## 6. Start and verify your own account

1. Stop an existing dev process with Ctrl+C and start `npm.cmd run dev`.
2. Open `http://127.0.0.1:5173/api/health`: the server should report `status: ok`.
3. Open `/api/ready` on the same origin: `database` and `transactions` must both be true. An unconfigured/unavailable database returns 503.
4. Open `/login`, allow the Google popup and sign in using your institutional account. The server creates or retrieves the account by **Firebase UID**.
5. Complete `/profile` with name, roll number, phone, department and year. Sign out and sign back in; the same profile should return without another record being created. Clear browser storage and repeat to verify server recovery.
6. Google/Atlas network and account policies still need to be verified with your actual projects. Automated tests cannot establish that your credentials or organisation policy permit real Google sign-in.

## 7. Grant the initial administrator

1. After signing in, open Firebase console → Authentication → Users.
2. Find the intended administrator's verified account and copy its **UID**.
3. Put that UID in the **server-only** `ADMIN_FIREBASE_UIDS` setting. Multiple authorised UIDs can be comma-separated. Do not add an email address, browser form field or a user-editable role.
4. Restart the server and refresh the website. `/admin` should appear for that account. A normal student must receive 403 from admin APIs and CSV exports.
5. Removing a UID from this setting and restarting removes administrator authorization, even if the student session remains valid.

## 8. Publish content locally and verify registration

1. At `/admin`, create a real event using approved content. It starts as a draft with registration closed.
2. Set a unique slug, individual/team mode, rules, eligibility, venue and schedule. Dates must include a timezone (for example `+05:30`). Leave capacity empty for unlimited places. An individual capacity counts students; a team capacity counts confirmed teams.
3. Enable published and registrationOpen when ready for local testing. No payment gateway is used.
4. From a complete student account, open the event and register. Check `/dashboard` for a persistent confirmation and `/wrapped` for your 1080 × 1920 PNG.
5. For team testing, every member must already have a verified account and complete profile. The leader enters the other members' emails. Each invited student accepts in their own dashboard. Only final consent confirms the team and consumes one team place. Expired/closed/full events reject final confirmation atomically.
6. Use `/admin` to view/filter records, export event-wise CSV, archive events, upload sponsor/show images and edit public content. JSON examples are shown in the dashboard. Show status `past` plus `year` creates a past-edition archive item. No confirmed past artists/sponsors have been invented.
7. `festivalDate` is ignored for countdown purposes until `dateConfirmed` is true. Choose at most six sponsors with `wrapped: true`. Use uploaded `/api/assets/...` logos for reliable same-origin PNG rendering.

## 9. Production settings, when deployment is authorised

Build with `npm.cmd run build`; provide the built client and Express server behind one HTTPS origin. Set server `NODE_ENV=production`, HTTPS `APP_ORIGIN`, a production-only `MONGODB_URI`, Admin credentials, strong shared `CSRF_SECRET`, approved domains and explicit admin UIDs. Put public `VITE_FIREBASE_*` values into the frontend build environment, then rebuild when those values change.

Set `HOST` to the hosting platform's required interface. Set `TRUST_PROXY_HOPS` to the exact trusted proxy count, with direct access to Express blocked by the deployment network. Do not use an unrestricted `trust proxy=true`. The application uses MongoDB rate-limit buckets shared by all ready instances; instances return 503 for student operations while database readiness is false. Keep clocks synchronised. No production identity bypass or Firebase emulator is allowed.

This repository does not deploy or push itself. Production infrastructure, HTTPS, secret rotation, backups, monitoring and real-account acceptance testing remain operator setup.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Google button disabled | Server Firebase configuration and `/api/ready`; browser needs all four `VITE_FIREBASE_*` fields and a Vite restart. |
| Popup blocked/closed | Allow the popup, then click sign-in again from the same browser tab. |
| Unauthorized domain | Add the current hostname to Firebase Authentication authorized domains. |
| Student-domain rejection | Choose the institutional Google account; verify the configured exact domain. A matching typed email alone is insufficient. |
| Database not ready | Atlas IP allowlist, database user/password encoding, DNS/network access, database name and replica-set support. Server deliberately does not print credentials. |
| Session expired | Sign in again. A revoked/disabled Firebase account cannot reuse its old cookie. |
| CSRF refresh message | Refresh and retry on the configured APP_ORIGIN; do not mix localhost, 127.0.0.1, HTTP and HTTPS. |
| Duplicate roll/email | Existing verified records are preserved. An administrator must investigate the actual identity conflict; do not erase records blindly. |
| Team pending | All members must accept; an unavailable final place/deadline leaves the team pending and does not consume capacity. |
| Event save conflict | Registrations or another editor changed the event revision. Refresh before editing again. |
| Missing sponsor in PNG | Use an uploaded same-origin asset. Failed external images fall back to the sponsor name. |

## Synthetic prototype data strategy

Legacy prototype records remain in `students`. Verified accounts use `verified_accounts`, uniquely keyed by Firebase UID. No email-based merging or automatic import occurs, and legacy preview cookies have no authority on authenticated routes. The old dev-only form is hidden when Firebase is configured and always unavailable in production.

Keep synthetic legacy data isolated or back it up and remove it manually only after explicit approval. Do not run a destructive reset or migrate a legacy roll/photo into a verified profile on the basis of email text alone. A student completes their new verified profile after Google login. Existing legitimate application registrations, if introduced externally, require a reviewed identity migration rather than the prototype reset strategy.
