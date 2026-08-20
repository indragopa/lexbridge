# LexBridge Legal Services Platform

A full stack web platform for a legal services practice that offers research papers, moot
court memorials, book writing, dissertation and topic specific legal research, drafting,
editing and related academic and professional legal work.

Clients sign up, submit work requests with file uploads, chat with the professional inside
each request, track status, receive deliverables and pay invoices online. The admin gets an
instant in app notification (plus email) the moment a client submits a request or sends a
message, and manages everything from a dedicated console.

Built from the two specification documents in `uploads/` (master prompt and AI agent build
handoff).

---

## Demo accounts

| Role    | Email                | Password       |
| ------- | -------------------- | -------------- |
| Admin   | admin@lexbridge.in   | `Admin@12345`  |
| Client  | client@lexbridge.in  | `Client@12345` |
| Client  | rohan.iyer@example.com | `Rohan@12345` |

The database is seeded with the full service catalog, two sample requests (one in progress
with an open invoice, one completed and paid), sample documents, message threads and
notifications, so every screen has real content on first login.

---

## Quickstart

Requirements: Node.js 18.17 or newer.

```bash
npm install
npm run seed     # creates the database, admin account, services and demo content
npm run build    # production build
npm start        # serves on http://localhost:3000
```

For development with hot reload:

```bash
npm run dev
```

To reset the demo data at any point:

```bash
npm run seed -- --force
```

---

## Environment variables

All secrets live in `.env` (see `.env.example` pattern in the repo). The defaults run the
whole platform with zero external services:

| Variable | Purpose | Default |
| --- | --- | --- |
| `JWT_SECRET` | Signs session tokens. Change this in production. | dev value |
| `PORT` | Server port | `3000` |
| `SITE_URL` | Public URL, used for links inside emails | `http://localhost:3000` |
| `DATABASE_PATH` | SQLite database file | `./data/app.db` |
| `UPLOAD_DIR` | Directory for uploaded documents | `./data/uploads` |
| `EMAIL_FROM` | From address for transactional email | LexBridge address |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Real email delivery. When absent, email lands in the admin email outbox (demo mode). | none |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Live Razorpay payments. When absent, a simulated gateway completes payments end to end (demo mode). | none |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google sign in. The button appears only when both are set. | none |
| `COOKIE_SECURE` | Set to `true` behind HTTPS in production. | `false` |

---

## How to run the main workflows

### Respond to a request (admin)

1. Log in with the admin account. The bell icon shows live unread notifications.
2. Open any request from the overview table, or click a notification.
3. Read the brief, download the client files, and reply in the message thread.
4. Move the status along with the dropdown at the top (submitted, under review, in
   progress, ready for review, completed). The client is notified instantly and by email.
5. Upload drafts and final files under Documents. Files are versioned automatically.

### Issue an invoice and receive payment (admin)

1. Inside a request, use Create invoice under the Invoices section (amount in INR, due
   date, description).
2. The client is notified and can pay from their dashboard with one click.
3. In demo mode the payment completes through the simulated gateway. With Razorpay keys
   configured, the client pays through the real checkout and the webhook at
   `/api/webhooks/razorpay` confirms it (configure `payment.captured` in the Razorpay
   dashboard).
4. Both sides get a payment notification, and a PDF receipt is downloadable for every paid
   invoice.

### Add a new service type (admin)

Admin console, Services page. Click Add service, fill the name, description, optional base
price and display order. The new service appears automatically on the public site and in
the request form, with no redesign needed. Use Hide to remove it from the public catalog
without deleting it.

### Submit a request (client)

1. Create an account (or use the demo client).
2. Dashboard, New request. Choose a service, write the brief, set a deadline, attach
   documents (PDF, DOCX, images, up to 20 MB each, 10 per upload).
3. On submit the admin is notified instantly, and you receive a confirmation email.
4. Track status, chat, upload more documents, pay the invoice and download the final work
   from the request page.

---

## Architecture

- **Next.js 14** (App Router) with TypeScript, single Node process via a small custom
  server (`server.js`) that also hosts the **Socket.IO** real time layer.
- **Tailwind CSS** with a custom navy and gold legal brand system, Playfair Display serif
  headings and Inter body text.
- **Custom JWT auth** (httpOnly cookie), bcrypt password hashing, role based access
  (CLIENT / ADMIN), rate limited auth endpoints, password reset flow and optional Google
  OAuth.
- **Notifications**: persistent `notifications` table per user, live unread badge over
  websockets (with polling fallback), plus transactional email for every request, message,
  status change, invoice and payment.
- **Files**: permission checked downloads (`/api/files/:id`), upload type and size
  validation, version numbers on replaced files, chat attachments.
- **Invoices**: per request invoices, due dates, overdue display, payment gateway
  abstraction with Razorpay (order creation plus signature verified webhook) and a demo
  gateway, PDF receipts generated with PDFKit.

---

## Substitutions from the original spec, and why

The handoff specified Next.js, TypeScript, Tailwind, PostgreSQL via Prisma, S3 storage,
Razorpay, SMTP email and Vercel hosting. This build keeps the product behaviour identical
but makes a few pragmatic substitutions so the whole platform runs reliably in a single
self contained environment with no external accounts:

1. **SQLite (better-sqlite3) instead of PostgreSQL + Prisma.** The schema (see
   `lib/schema.sql`) mirrors the specified data model table for table, and data access is
   plain SQL behind the API layer, so migrating to Postgres with Prisma later is a
   mechanical change that does not touch the UI. Running one embedded database means the
   preview and local demo work with no database service.
2. **Local disk storage instead of S3.** Uploads go to `data/uploads` through a single
   storage module (`lib/storage.ts`) that validates and names files. Swapping in an S3
   compatible adapter means replacing two functions in that file; download URLs already go
   through permission checked API routes, not direct bucket access.
3. **Simulated payment gateway in demo mode, real Razorpay when keys are set.** The
   Razorpay SDK order creation, client checkout and HMAC verified webhook are all
   implemented. Without keys the same buttons run against a simulated gateway so the
   invoice to receipt flow works end to end. Stripe was specified as optional ("Razorpay
   first"); the gateway module (`lib/payments.ts`) is written so a Stripe adapter slots in
   beside Razorpay.
4. **SMTP when configured, demo email outbox otherwise.** All transactional email is
   recorded in the database and viewable in the admin Email outbox page. Point the SMTP
   variables at a provider (Resend, SendGrid, any SMTP relay) and the same messages are
   delivered for real. The password reset flow surfaces its link in the UI only while in
   demo email mode.
5. **Custom JWT auth instead of NextAuth.** The spec allowed this explicitly. Session is a
   signed httpOnly cookie; the auth module is self contained.
6. **Single Node host instead of Vercel.** The custom server keeps websockets, API, files
   and the database together. It runs on any Node host (see deployment below); serverless
   targets would need the websocket layer moved to a hosted service.
7. **Google sign in** is implemented (OAuth2 code flow, CSRF state cookie) and appears
   automatically when the two Google env variables are set, per the "optional" note in the
   master prompt.

---

## Deployment

Any Node.js host works (VPS, Render, Railway, Fly.io, AWS EC2):

1. `npm ci && npm run seed && npm run build`
2. Set the environment variables (a strong random `JWT_SECRET` is the minimum; add SMTP and
   Razorpay keys for production behaviour, and set `COOKIE_SECURE=true` under HTTPS).
3. Run `npm start` behind a reverse proxy (nginx or Caddy) with TLS, forwarding websockets
   for `/socket.io`.
4. Back up `data/` (database plus uploads) regularly. For larger scale, point
   `DATABASE_PATH` at Postgres via the migration noted above and `UPLOAD_DIR` at S3.

In Razorpay live mode, register `https://your-domain/api/webhooks/razorpay` for the
`payment.captured` event and copy the webhook secret into `RAZORPAY_WEBHOOK_SECRET`.

---

## Security notes

- All file and request access is permission checked server side on every request; clients
  can never reach another client's documents.
- Passwords are bcrypt hashed; reset tokens are hashed at rest and expire in one hour.
- Uploads are restricted to document and image types with a 20 MB per file cap.
- Auth and contact endpoints are rate limited per IP.
- Payment webhooks are ignored unless the Razorpay signature verifies.
- Do not run the seeded demo credentials in production; change them immediately.

---

## Project layout

```
app/                 Pages and API routes (App Router)
  api/               All REST endpoints (auth, requests, files, messages, invoices, ...)
  admin/             Admin console (overview, requests, clients, services, mail outbox)
  dashboard/         Client workspace (overview, new request, request detail, invoices, settings)
  (public pages)     Landing, services, about, FAQ, contact, auth pages
components/          Shared UI: header, bell, chat, forms, tables, timeline, editors
lib/                 Database, auth, email, notifications, storage, payments, PDF, formatting
scripts/seed.js      Demo data seeder (idempotent; --force resets)
server.js            Custom Node server with Socket.IO
data/                SQLite database and uploads (created at runtime, gitignored)
```

See `ADMIN-GUIDE.md` for the day to day walkthrough of the admin console.
