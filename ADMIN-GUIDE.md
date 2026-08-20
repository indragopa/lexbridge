# Admin guide

Everything the practice owner does day to day, in three minutes.

Your login: **admin@lexbridge.in** with the password from the README (change it in
Settings after first login by editing your profile in the top right of the admin console).

---

## 1. When a new request arrives

A client submission triggers, at the same moment:

- a badge on the bell icon (top right, on every page), and
- an email (in the Email outbox page while in demo mode, or your inbox once SMTP is set).

Open the bell or the admin console Overview, then open the request:

1. Read the brief and download the client's documents.
2. Confirm the scope and quote with a message in the thread, then move the status from
   Submitted to Under review (the client is notified automatically).
3. Set In progress while working. Upload drafts under Documents, Upload a deliverable.
   The client sees each file appear with a version number.
4. When the draft is ready for the client's comments, set Ready for review. When
   everything is delivered and accepted, set Completed.

Every status change is recorded on the request timeline and notified to the client in app
and by email. You never need to remember to tell anyone anything.

## 2. Replying to messages

Each request has one message thread. Reply from the request page; attachments are allowed
in chat. The client is notified the moment you send, and you can see whether your
messages were read (Seen) under each one. The admin Overview flags requests that have
unread client messages with a gold badge, so nothing slips.

## 3. Issuing an invoice

1. Open the request and find the Invoices section.
2. Click Create invoice: amount in rupees, optional due date and a short description.
3. The client is notified and pays online from their dashboard (demo gateway until you
   add Razorpay keys to `.env`).
4. When paid, the status flips to Paid automatically, both sides are notified, and a PDF
   receipt becomes available to both.

Overdue invoices (past their due date while unpaid) show a red Overdue badge everywhere
they appear.

## 4. Adding or changing services

Admin console, Services. Add a service with a name, description, optional starting price
and display order. It appears on the public site and in the client request form
immediately. Hide a service to remove it from the public catalog without deleting it
(request history is unaffected). Editing a service updates the public copy everywhere.

There is nothing else to configure: the landing page, services page and request form all
read from this catalog.

## 5. Client list

Admin console, Clients: every registered client with their contact details, request
counts and total paid to date. Search by name or email, and jump to a client's requests.

## 6. Email outbox

Admin console, Email outbox: every transactional email the platform has generated, with
the full rendered message. In demo mode (no SMTP configured) this is where email goes.
Once you set SMTP credentials in `.env`, messages are delivered for real and still kept
here as a record.

## 7. Accounts and passwords

- Clients create their own accounts. You can also point them to the signup page.
- Change your own name and password from the admin console (the account settings work the
  same as the client settings page).
- A client who forgot their password uses the Forgot password link on the login page; in
  demo email mode the reset link is shown to them on screen, and in SMTP mode it arrives
  by email.

## 8. Going live checklist

1. New strong `JWT_SECRET` in `.env`.
2. Change the admin password.
3. SMTP credentials so email is really delivered.
4. Razorpay keys (plus the webhook URL and secret) so payments go through the real
   gateway.
5. `COOKIE_SECURE=true` behind HTTPS.
6. Update the public pages (About text, contact details) to your own details.
