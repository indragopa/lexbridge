# AI Agent Build Handoff: Legal Services Client Platform

This document is a full technical handoff. Give this entire file to a coding AI agent (for example Claude Code) as the build spec. It covers scope, stack, data model, API, pages, and design direction in enough detail to build the product end to end.

---

## 1. Project Summary

Build a full stack web application for a legal services practice. The practice offers research papers, moot court memorials, book writing, dissertation and topic specific legal research, drafting, and related work. Clients sign up, submit a request describing the work and uploading their documents, chat with the admin, track status, receive the finished files, and pay online. The admin gets notified instantly whenever a client submits a request or sends a message, and manages everything from a dashboard.

Build this as a real, working, production quality application. No placeholder pages, no lorem ipsum, no dummy buttons that do nothing.

---

## 2. Tech Stack

Use the following unless there is a strong reason to deviate. If you deviate, state why.

- **Frontend:** React with Next.js (App Router), TypeScript, Tailwind CSS
- **Backend:** Node.js with Next.js API routes or a separate Express/Nest service, TypeScript
- **Database:** PostgreSQL, accessed via Prisma ORM
- **Auth:** NextAuth or a custom JWT based auth system, supporting email/password and Google sign in
- **File storage:** S3 compatible object storage (AWS S3, Cloudflare R2, or similar) for uploaded documents, never store files directly on the app server
- **Real time notifications:** WebSockets (Socket.IO or native ws) for in app live notifications, plus a transactional email service (Resend, SendGrid, or similar) for email alerts
- **Payments:** Razorpay for Indian clients, with Stripe as an optional second gateway for international clients. Support both if feasible, otherwise Razorpay first
- **Hosting target:** Vercel for frontend, a managed Postgres instance (Supabase, Neon, or RDS), and S3 compatible storage

State any substitutions clearly in your final summary to the user.

---

## 3. User Roles

### Client
- Signs up, logs in, resets password
- Views service catalog
- Submits new requests with description, deadline, and file uploads
- Chats with admin per request
- Tracks status of each request
- Views and pays invoices
- Downloads completed deliverables

### Admin (single admin account is enough, but build the schema so more admins could be added later)
- Gets an instant notification (bell icon with live count, plus email) the moment a client submits a request or sends a message
- Sees a dashboard of all requests, filterable by status, service type, deadline, client
- Opens a request to view brief, uploaded files, and chat
- Updates status, uploads deliverables, sends invoices
- Manages the service catalog and client list

---

## 4. Data Model

Implement roughly this schema in Prisma (adjust field names as needed but keep the relationships):

```
User
  id, name, email, passwordHash, role (CLIENT or ADMIN), phone, createdAt

Service
  id, name, description, basePrice (nullable, since pricing may be custom per request), isActive

Request
  id, clientId (User), serviceId (Service), title, description, deadline,
  status (SUBMITTED, UNDER_REVIEW, IN_PROGRESS, READY_FOR_REVIEW, COMPLETED, CANCELLED),
  createdAt, updatedAt

RequestFile
  id, requestId, uploadedById (User), fileUrl, fileName, fileType, uploadedByRole (CLIENT or ADMIN), version, createdAt

Message
  id, requestId, senderId (User), content, attachmentUrl (nullable), createdAt, readAt (nullable)

Invoice
  id, requestId, amount, currency, status (PENDING, PAID, OVERDUE, CANCELLED), dueDate,
  paymentGateway, paymentReference, createdAt, paidAt (nullable)

Notification
  id, userId (recipient), type (NEW_REQUEST, NEW_MESSAGE, STATUS_UPDATE, INVOICE_ISSUED, PAYMENT_RECEIVED, FILE_UPLOADED),
  requestId (nullable), message, isRead, createdAt
```

---

## 5. Core Flows to Implement

### 5.1 Client sign up and request submission
1. Client signs up or logs in.
2. Client goes to "New Request", picks a service, writes a description, sets a deadline, and uploads one or more files.
3. On submit, create the Request and RequestFile records, then:
   - Create a Notification for the admin
   - Push a live WebSocket event to the admin dashboard
   - Send an email to the admin with the request summary and a link
   - Send a confirmation email to the client

### 5.2 Admin review and work
1. Admin sees the new request appear live on the dashboard, with an unread badge.
2. Admin opens the request, reads the brief, downloads client files.
3. Admin updates status as work proceeds (UNDER_REVIEW, IN_PROGRESS, READY_FOR_REVIEW, COMPLETED). Each status change notifies the client (in app and email).
4. Admin uploads the finished deliverable file(s) to the request. This notifies the client.

### 5.3 Messaging
1. Either party can send a message inside a request's chat thread.
2. New messages trigger a live notification to the other party (in app instantly via WebSocket, email if the recipient is offline for more than a few minutes, this can be a simple debounce or just always email, keep it simple for v1).

### 5.4 Invoicing and payment
1. Admin creates an invoice for a request with an amount and due date.
2. Client is notified and can view the invoice on their dashboard.
3. Client pays via the integrated payment gateway.
4. On successful payment webhook, mark invoice PAID, notify both sides, and generate a downloadable receipt (simple PDF is fine).

### 5.5 Notifications system
- Build a persistent Notification table so users see a history, not just a toast that disappears.
- Bell icon in the header with unread count for both client and admin.
- Clicking a notification marks it read and navigates to the relevant request.
- WebSocket connection per logged in user, scoped so clients only receive their own notifications and admin receives all.

---

## 6. Pages to Build

### Public
- Landing page: hero section explaining the service, list of offerings (research paper, moot memorial, book writing, dissertation research, topic research, drafting), how it works (submit, work happens, receive and pay), call to action to sign up
- About page
- Services page with detail on each offering
- FAQ page
- Contact page
- Login and signup pages

### Client (authenticated)
- Client dashboard: list of their requests with status badges, deadline, quick links
- New request form
- Request detail page: brief, file list (upload and download), chat thread, status timeline, invoice section
- Invoices page: list of all invoices with pay button and status
- Account settings page

### Admin (authenticated, role protected)
- Admin dashboard: overview cards (active requests, pending payments, upcoming deadlines), notification center, full request table with filters
- Request detail page: same as client view but with status control, file upload for deliverables, invoice creation
- Client list page
- Service catalog management page (add, edit, deactivate services)

---

## 7. API Endpoints (representative, expand as needed)

```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/reset-password

GET    /api/services
POST   /api/services              (admin)
PATCH  /api/services/:id          (admin)

POST   /api/requests              (client creates)
GET    /api/requests              (client: own, admin: all, with filters)
GET    /api/requests/:id
PATCH  /api/requests/:id/status   (admin)

POST   /api/requests/:id/files    (upload, both roles)
GET    /api/requests/:id/files

POST   /api/requests/:id/messages
GET    /api/requests/:id/messages

POST   /api/requests/:id/invoices (admin)
GET    /api/invoices
POST   /api/invoices/:id/pay      (initiates payment gateway session)
POST   /api/webhooks/payment      (gateway webhook, marks paid)

GET    /api/notifications
PATCH  /api/notifications/:id/read

WS     /ws                        (authenticated socket connection for live events)
```

---

## 8. Design Direction

- Professional, trustworthy, legal industry feel. Avoid a generic SaaS template look.
- Suggested palette: deep navy or forest green as primary, warm white or light gray background, a single accent color used sparingly (gold or maroon works well for a legal brand).
- Strong, legible typography. A serif for headings paired with a clean sans serif for body text works well for a legal context.
- Generous white space, clear visual hierarchy, no clutter.
- Fully responsive, test on mobile widths, since clients may submit requests from a phone.
- Status badges should be color coded and instantly readable (for example gray for submitted, blue for in progress, green for completed).
- Do not use em dashes anywhere in any UI copy, headings, emails, or generated text. Use commas, periods, or parentheses instead.
- Loading states, empty states, and error states should all be designed, not left blank or default browser style.

---

## 9. Security and Reliability Requirements

- All file access must be permission checked server side. A client must never be able to access another client's files or requests.
- Passwords hashed with bcrypt or argon2.
- Validate and sanitize all file uploads, restrict file types to documents and images, enforce a size limit.
- Rate limit auth endpoints.
- All payment webhook handlers must verify the signature from the payment gateway before trusting the payload.
- Environment variables for all secrets (database URL, storage keys, payment keys, email service keys), never hardcoded.

---

## 10. What to Deliver

1. A working full stack application matching the flows above, deployable with clear instructions.
2. Seeded database with the initial service catalog (research paper, moot memorial, book writing, dissertation research, topic research, drafting) and one admin account.
3. A short README covering: how to run locally, how to deploy, how to add a new service, environment variables required.
4. Confirm at the end which parts of the stack were substituted from section 2, if any, and why.

---

## 11. Build Instructions for the Agent

Work in this order:
1. Set up the project scaffold, database schema, and auth first.
2. Build the request submission flow end to end (form, upload, save, notify admin) before touching styling polish.
3. Build the admin dashboard and request detail view with status updates and file upload.
4. Build messaging and the live notification system.
5. Build invoicing and payment integration last, since it depends on everything else existing.
6. Apply the full design pass across all pages once the flows work functionally.
7. Test the complete flow as both a client and an admin before calling it done.

Do not use em dashes anywhere in code comments, UI text, or documentation produced for this project.
