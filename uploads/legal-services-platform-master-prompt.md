# Master Prompt: Legal Services Client Platform

Use this prompt with an AI website builder or hand it to a development team to build the platform described below.

---

## Prompt

Build a full stack web platform for a legal services provider that connects clients with a legal professional for research papers, moot court memorials, book writing, dissertation and topic specific legal research, drafting, and related academic and professional legal work.

### Core Purpose

The platform should let clients submit work requests, upload the documents needed for that work, track progress, communicate with the professional, and complete payment, all within one system. The professional side should get real time notifications whenever a client submits a request or sends a message, so nothing is missed.

### User Roles

1. **Client**
   - Creates an account and logs in
   - Browses the list of services offered (research paper, moot memorial, book writing, topic specific research, drafting, editing, and any other listed service)
   - Submits a new request by selecting a service type, describing the requirement, setting a deadline, and uploading relevant files
   - Can message the professional about the request
   - Can track the status of each request (submitted, under review, in progress, ready for review, completed)
   - Can view invoices and make payment
   - Can download completed work once it is uploaded back to them

2. **Admin / Professional (you)**
   - Receives an instant notification (in app, plus email and optionally SMS or push) the moment a client submits a new request or sends a new message
   - Has a dashboard listing all requests, sortable and filterable by status, service type, deadline, and client name
   - Can open a request to see the full brief, download the client's uploaded documents, and view the conversation thread
   - Can update the status of a request as work progresses
   - Can upload the finished document(s) back to the client
   - Can generate and send an invoice, and see payment status
   - Can manage a simple client list and service catalog

### Key Features to Include

**Authentication**
- Separate login for client and admin
- Email and password login, with optional Google sign in
- Password reset flow

**Request Intake Form**
- Service type dropdown (research paper, moot memorial, book writing, dissertation research, topic research, drafting, other)
- Free text description field for the brief
- Deadline date picker
- Multi file upload (PDF, DOCX, images) with a reasonable size limit per file
- Confirmation screen and email after submission

**Notifications**
- Real time in app notification badge for the admin when a new request or message arrives
- Email notification to the admin for every new request and every new client message
- Optional SMS or push notification for urgent items
- Client also gets notified when the admin replies, updates status, or uploads a finished file

**Document Handling**
- Secure file storage, only accessible to the client who uploaded it and the admin
- Version history if a document is replaced or updated
- Clear labeling of which files are client uploads and which are admin deliverables

**Messaging**
- A simple threaded chat attached to each request, so context is never lost between different jobs
- File attachments allowed inside chat

**Payment**
- Admin can generate an invoice for a request, with amount and description
- Client can pay online through a payment gateway suited to the region (for example Razorpay or a similar provider for India, or Stripe if international clients are expected)
- Payment status visible to both sides (pending, paid, overdue)
- Downloadable payment receipt

**Dashboard and Tracking**
- Client dashboard: list of all their requests with current status, quick access to chat, files, and invoices
- Admin dashboard: overview of active requests, pending payments, and upcoming deadlines, plus the notification center

**Additional Suggested Pages**
- Public landing page describing services, with a clear call to action to sign up and submit a request
- About page describing your background and credentials
- FAQ page
- Contact page

### Design Direction

- Clean, professional, trustworthy look suited to a legal services brand, avoiding a generic template feel
- Legible typography, generous white space, and a restrained color palette (navy, deep maroon, or forest green paired with white and a neutral gray work well for a legal context)
- Mobile responsive throughout, since many clients may access it from a phone
- Do not use em dashes anywhere in any generated text, headings, or copy on the site. Use commas, periods, or parentheses instead.

### Technical Notes

- Use a standard modern stack (for example React or Next.js on the frontend, Node.js or Python on the backend, PostgreSQL or a similar database, and cloud storage for files)
- Real time notifications can be implemented with websockets or a push service
- Ensure all uploaded documents are stored securely and are only visible to the correct client and the admin
- Build with room to add more service categories later without a redesign

### Deliverable

Provide the working platform along with:
- Admin credentials for first login
- A short guide on how to add new service types, respond to requests, and issue invoices

