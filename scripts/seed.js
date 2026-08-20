/**
 * Seed script. Idempotent by default: if the database already contains users,
 * it exits without changes. Run with --force to reset and reseed everything.
 *
 * Creates:
 *   - the admin account
 *   - a demo client account
 *   - the initial service catalog
 *   - two sample requests (one in progress, one completed) with files,
 *     messages, invoices and notifications so the dashboards feel alive.
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const force = process.argv.includes('--force');

const dbPath = path.resolve(
  process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db')
);
const uploadDir = path.resolve(
  process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads')
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(fs.readFileSync(path.join(process.cwd(), 'lib', 'schema.sql'), 'utf8'));

const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
if (userCount > 0 && !force) {
  console.log('Database already seeded. Use --force to reset.');
  process.exit(0);
}

if (force) {
  db.exec(`
    DELETE FROM email_log; DELETE FROM reset_tokens; DELETE FROM status_history;
    DELETE FROM notifications; DELETE FROM messages; DELETE FROM invoices;
    DELETE FROM request_files; DELETE FROM requests; DELETE FROM services;
    DELETE FROM users;
  `);
  // Clear uploaded files.
  if (fs.existsSync(uploadDir)) {
    for (const entry of fs.readdirSync(uploadDir)) {
      const p = path.join(uploadDir, entry);
      if (fs.statSync(p).isDirectory()) fs.rmSync(p, { recursive: true, force: true });
    }
  }
}

const now = () => new Date().toISOString();
const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 86400 * 1000).toISOString();

// ---------- Accounts ----------

const adminId = db
  .prepare(
    "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES (?, ?, ?, 'ADMIN', ?, ?)"
  )
  .run(
    'Arjun Mehta',
    'admin@lexbridge.in',
    bcrypt.hashSync('Admin@12345', 10),
    '+91 98450 12345',
    daysAgo(120)
  ).lastInsertRowid;

const clientId = db
  .prepare(
    "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES (?, ?, ?, 'CLIENT', ?, ?)"
  )
  .run(
    'Priya Sharma',
    'client@lexbridge.in',
    bcrypt.hashSync('Client@12345', 10),
    '+91 99000 67890',
    daysAgo(60)
  ).lastInsertRowid;

const client2Id = db
  .prepare(
    "INSERT INTO users (name, email, password_hash, role, phone, created_at) VALUES (?, ?, ?, 'CLIENT', ?, ?)"
  )
  .run(
    'Rohan Iyer',
    'rohan.iyer@example.com',
    bcrypt.hashSync('Rohan@12345', 10),
    '+91 98451 22233',
    daysAgo(30)
  ).lastInsertRowid;

// ---------- Service catalog ----------

const services = [
  {
    name: 'Research Paper',
    slug: 'research-paper',
    description:
      'Structured academic research papers with a clear argumentative line, proper citations and complete formatting, from topic selection through the final draft.',
    price: 450000,
    sort: 1,
  },
  {
    name: 'Moot Court Memorial',
    slug: 'moot-court-memorial',
    description:
      'Competition ready memorials with statement of facts, issues raised, arguments advanced and prayer, formatted to the rules of your moot.',
    price: 550000,
    sort: 2,
  },
  {
    name: 'Book Writing',
    slug: 'book-writing',
    description:
      'Full length books on legal topics, from outline and research through drafting and revision, written in clear and readable prose.',
    price: 2500000,
    sort: 3,
  },
  {
    name: 'Dissertation Research',
    slug: 'dissertation-research',
    description:
      'Chapter wise research support for dissertations and theses, including literature review, case analysis and referencing in your prescribed style.',
    price: 800000,
    sort: 4,
  },
  {
    name: 'Topic Research',
    slug: 'topic-research',
    description:
      'Focused research on a specific legal question, delivered as a structured note with authorities, case law and a summary of the position.',
    price: 300000,
    sort: 5,
  },
  {
    name: 'Drafting',
    slug: 'drafting',
    description:
      'Petitions, agreements, contracts, opinions and other legal documents, drafted precisely to your brief with attention to structure and language.',
    price: 350000,
    sort: 6,
  },
  {
    name: 'Editing & Proofreading',
    slug: 'editing-proofreading',
    description:
      'Line editing and proofreading of legal and academic documents for clarity, consistency, grammar and citation accuracy.',
    price: 200000,
    sort: 7,
  },
];

const insertService = db.prepare(
  'INSERT INTO services (name, slug, description, base_price_cents, is_active, sort_order) VALUES (?, ?, ?, ?, 1, ?)'
);
const serviceIds = {};
for (const s of services) {
  serviceIds[s.slug] = insertService.run(
    s.name,
    s.slug,
    s.description,
    s.price,
    s.sort
  ).lastInsertRowid;
}

// ---------- Sample PDFs ----------

// Minimal synchronous PDF writer for seed files (avoids async piping).
function makePdf(relPath, title, lines) {
  const abs = path.join(uploadDir, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });

  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const content = [
    'BT',
    '/F1 18 Tf',
    '60 760 Td',
    `(${esc(title)}) Tj`,
    '0 -30 Td',
    '/F1 11 Tf',
  ];
  for (const line of lines) {
    // Wrap long lines across multiple Tj segments.
    let remaining = line;
    while (remaining.length > 90) {
      content.push(`(${esc(remaining.slice(0, 90))}) Tj`);
      content.push('0 -16 Td');
      remaining = remaining.slice(90);
    }
    content.push(`(${esc(remaining)}) Tj`);
    content.push('0 -22 Td');
  }
  content.push('ET');
  const stream = content.join('\n');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  fs.writeFileSync(abs, pdf, 'latin1');
  return relPath;
}

const month = new Date().toISOString().slice(0, 7);

const briefRel = makePdf(
  path.join(month, 'seed-brief.pdf'),
  'MOOT PROBLEM SUMMARY: RIGHTS OF CLIMATE DISPLACED PERSONS',
  [
    'Competition: 12th National Moot Court Competition, 2026.',
    'The problem concerns the legal status and relief available to persons displaced by a coastal flooding event in the Republic of Vardha, a party to the principal human rights instruments.',
    'Petitioner: Citizens Alliance for Climate Justice, representing affected families.',
    'Respondent: Union of Vardha and the State Coastal Development Authority.',
    'The memorial must address maintainability, locus standi, obligations under international environmental law, and the scope of Article 21 protection for climate induced displacement.',
    'Formatting as per the official rules: Times New Roman 12, 1.5 line spacing, footnotes in ILI style, memorial not to exceed 40 pages.',
  ]
);

const draftRel = makePdf(
  path.join(month, 'seed-draft-memorial.pdf'),
  'MEMORIAL FOR THE PETITIONER: FIRST DRAFT',
  [
    'Statement of facts, issues and arguments advanced are included in this draft.',
    'Issue 1: Whether the petition is maintainable before the Supreme Court of Vardha.',
    'Issue 2: Whether the State owes a duty of care to persons displaced by foreseeable climate events.',
    'Issue 3: Whether the right to life under Article 21 extends to protection from climate induced displacement.',
    'Authorities cited include precedents from the Vardha Supreme Court, the International Court of Justice and regional human rights tribunals.',
    'This is a working draft shared for review. Comments welcome on structure and depth of the third issue.',
  ]
);

const paperRel = makePdf(
  path.join(month, 'seed-research-paper.pdf'),
  'THE EVOLUTION OF THE RIGHT TO PRIVACY UNDER ARTICLE 21',
  [
    'Abstract: This paper traces the development of privacy jurisprudence in India from the early restrictive reading of Article 21 through to the recognition of privacy as a fundamental right.',
    'Section 1 introduces the debate between liberty and surveillance in the modern state.',
    'Section 2 examines the MP Sharma and Kharak Singh decisions and the shift in Gobind.',
    'Section 3 analyses the Puttaswamy judgment, the proportionality standard, and the triple test.',
    'Section 4 considers the data protection framework and unresolved questions for the coming decade.',
    'Conclusion: privacy protection has moved from a negative liberty to a positive, structural obligation on the state, and further legislative development is required.',
  ]
);

// ---------- Request 1: in progress ----------

const req1Id = db
  .prepare(
    `INSERT INTO requests (client_id, service_id, title, description, deadline, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'IN_PROGRESS', ?, ?)`
  )
  .run(
    clientId,
    serviceIds['moot-court-memorial'],
    'Memorial for the 12th National Moot Court Competition',
    'We are a team of three from the National Law College participating in the 12th National Moot Court Competition. We need a complete memorial for the petitioner side. The problem concerns climate displaced persons and Article 21. Please follow the official competition rules (attached in the brief). The memorial should be within 40 pages, ILI citation style, and we need it about ten days before the oral rounds so we have time to practice.',
    daysFromNow(12),
    daysAgo(6),
    daysAgo(2)
  ).lastInsertRowid;

db.prepare(
  `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at) VALUES (?, NULL, 'SUBMITTED', ?, ?)`
).run(req1Id, clientId, daysAgo(6));
db.prepare(
  `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at) VALUES (?, 'SUBMITTED', 'UNDER_REVIEW', ?, ?)`
).run(req1Id, adminId, daysAgo(6));
db.prepare(
  `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at) VALUES (?, 'UNDER_REVIEW', 'IN_PROGRESS', ?, ?)`
).run(req1Id, adminId, daysAgo(5));

const fileStmt = db.prepare(
  `INSERT INTO request_files (request_id, uploaded_by_id, uploaded_by_role, file_path, file_name, file_type, file_size, version, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const sizeOf = (rel) => fs.statSync(path.join(uploadDir, rel)).size;

fileStmt.run(req1Id, clientId, 'CLIENT', briefRel, 'moot_problem_and_rules.pdf', 'application/pdf', sizeOf(briefRel), 1, daysAgo(6));
fileStmt.run(req1Id, adminId, 'ADMIN', draftRel, 'memorial_draft_v1.pdf', 'application/pdf', sizeOf(draftRel), 1, daysAgo(2));

db.prepare(
  `INSERT INTO messages (request_id, sender_id, content, created_at, read_at) VALUES (?, ?, ?, ?, ?)`
).run(
  req1Id,
  clientId,
  'Hello. I have attached the competition problem and the official rules. Please let me know if anything is unclear, and if the deadline works for you.',
  daysAgo(6),
  daysAgo(6)
);
db.prepare(
  `INSERT INTO messages (request_id, sender_id, content, created_at, read_at) VALUES (?, ?, ?, ?, ?)`
).run(
  req1Id,
  adminId,
  'Thank you, I have received the brief. The timeline works. I will share a first draft of the memorial in about a week, and we can refine it together after that.',
  daysAgo(5),
  daysAgo(4)
);
db.prepare(
  `INSERT INTO messages (request_id, sender_id, content, created_at) VALUES (?, ?, ?, ?)`
).run(
  req1Id,
  adminId,
  'Quick update: the first draft is attached under files. Please review the treatment of the third issue and share your comments.',
  daysAgo(2)
);

db.prepare(
  `INSERT INTO invoices (number, request_id, amount_cents, currency, description, status, due_date, created_at)
   VALUES (?, ?, ?, 'INR', ?, 'PENDING', ?, ?)`
).run(`INV-${new Date().getFullYear()}-001`, req1Id, 550000, 'Memorial drafting fee, first instalment', daysFromNow(7), daysAgo(2));

// ---------- Request 2: completed and paid ----------

const req2Id = db
  .prepare(
    `INSERT INTO requests (client_id, service_id, title, description, deadline, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'COMPLETED', ?, ?)`
  )
  .run(
    client2Id,
    serviceIds['research-paper'],
    'Research paper on the right to privacy under Article 21',
    'I need a research paper of around 5,000 words on the evolution of the right to privacy under Article 21 of the Constitution, from the early cases to the Puttaswamy judgment. Please use OSCOLA citation style and include a bibliography. It is for a law journal submission, so the tone should be academic.',
    daysFromNow(-3),
    daysAgo(25),
    daysAgo(18)
  ).lastInsertRowid;

for (const [from, to, by, when] of [
  [null, 'SUBMITTED', client2Id, 25],
  ['SUBMITTED', 'UNDER_REVIEW', adminId, 25],
  ['UNDER_REVIEW', 'IN_PROGRESS', adminId, 24],
  ['IN_PROGRESS', 'READY_FOR_REVIEW', adminId, 20],
  ['READY_FOR_REVIEW', 'COMPLETED', adminId, 18],
]) {
  db.prepare(
    `INSERT INTO status_history (request_id, from_status, to_status, changed_by_id, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(req2Id, from, to, by, daysAgo(when));
}

fileStmt.run(req2Id, client2Id, 'CLIENT', briefRel, 'journal_guidelines.pdf', 'application/pdf', sizeOf(briefRel), 1, daysAgo(25));
fileStmt.run(req2Id, adminId, 'ADMIN', paperRel, 'research_paper_final.pdf', 'application/pdf', sizeOf(paperRel), 1, daysAgo(18));

db.prepare(
  `INSERT INTO messages (request_id, sender_id, content, created_at, read_at) VALUES (?, ?, ?, ?, ?)`
).run(req2Id, client2Id, 'Please find the journal guidelines attached. Let me know if 5,000 words changes the fee.', daysAgo(25), daysAgo(25));
db.prepare(
  `INSERT INTO messages (request_id, sender_id, content, created_at, read_at) VALUES (?, ?, ?, ?, ?)`
).run(req2Id, adminId, 'No change to the fee, the 5,000 word count is within the standard scope. I will send a draft in about a week.', daysAgo(24), daysAgo(24));

db.prepare(
  `INSERT INTO invoices (number, request_id, amount_cents, currency, description, status, due_date, created_at, paid_at, payment_ref, gateway)
   VALUES (?, ?, ?, 'INR', ?, 'PAID', ?, ?, ?, ?, 'RAZORPAY')`
).run(
  `INV-${new Date().getFullYear()}-002`,
  req2Id,
  450000,
  'Research paper fee',
  daysAgo(-5),
  daysAgo(22),
  daysAgo(17),
  'rzp_demo_seed_payment_1'
);

// ---------- Notifications ----------

const notifStmt = db.prepare(
  'INSERT INTO notifications (user_id, type, request_id, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)'
);

// Admin inbox: a fresh unread request and message so the bell shows content.
notifStmt.run(adminId, 'NEW_REQUEST', req1Id, 'New request from Priya Sharma: Memorial for the 12th National Moot Court Competition', 0, daysAgo(6));
notifStmt.run(adminId, 'NEW_MESSAGE', req1Id, 'Priya Sharma sent a message on "Memorial for the 12th National Moot Court Competition".', 0, daysAgo(6));
notifStmt.run(adminId, 'NEW_REQUEST', req2Id, 'New request from Rohan Iyer: Research paper on the right to privacy under Article 21', 1, daysAgo(25));
notifStmt.run(adminId, 'PAYMENT_RECEIVED', req2Id, 'Payment received for "Research paper on the right to privacy under Article 21".', 1, daysAgo(17));

// Client inboxes.
notifStmt.run(clientId, 'STATUS_UPDATE', req1Id, 'Your request "Memorial for the 12th National Moot Court Competition" is now in progress.', 0, daysAgo(5));
notifStmt.run(clientId, 'FILE_UPLOADED', req1Id, 'Arjun Mehta uploaded a file (memorial_draft_v1.pdf) to "Memorial for the 12th National Moot Court Competition".', 0, daysAgo(2));
notifStmt.run(clientId, 'INVOICE_ISSUED', req1Id, 'An invoice for "Memorial for the 12th National Moot Court Competition" was issued.', 0, daysAgo(2));
notifStmt.run(client2Id, 'STATUS_UPDATE', req2Id, 'Your request "Research paper on the right to privacy under Article 21" is now completed.', 1, daysAgo(18));
notifStmt.run(client2Id, 'PAYMENT_RECEIVED', req2Id, 'Your payment for "Research paper on the right to privacy under Article 21" was received.', 1, daysAgo(17));

// A demo-mode welcome email in the outbox.
db.prepare(
  "INSERT INTO email_log (to_email, subject, body_html, transport, sent_at) VALUES (?, ?, ?, 'demo', ?)"
).run(
  'admin@lexbridge.in',
  'Welcome to LexBridge Legal Services',
  '<div style="font-family:Georgia,serif;color:#131a29;"><h1>Welcome to LexBridge Legal Services</h1><p>Your platform is ready. This is the email outbox, shown when no SMTP server is configured. Add SMTP credentials to .env to send real email, and Razorpay keys to enable live payments.</p></div>',
  hoursAgo(1)
);

console.log('Seed complete.');
console.log('');
console.log('  Admin:   admin@lexbridge.in   / Admin@12345');
console.log('  Client:  client@lexbridge.in  / Client@12345');
console.log('  Client:  rohan.iyer@example.com / Rohan@12345');
console.log('');
const totalFiles = db.prepare('SELECT COUNT(*) AS n FROM request_files').get().n;
console.log(`  Services: ${services.length} | Requests: 2 | Files: ${totalFiles}`);
