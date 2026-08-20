import type { Metadata } from 'next';
import db from '@/lib/db';
import { formatDateTime } from '@/lib/format';
import { emailIsDemo } from '@/lib/config';
import type { EmailLogRow } from '@/lib/types';

export const metadata: Metadata = { title: 'Email outbox' };
export const dynamic = 'force-dynamic';

export default function AdminMailPage() {
  const emails = db
    .prepare('SELECT * FROM email_log ORDER BY sent_at DESC, id DESC LIMIT 50')
    .all() as EmailLogRow[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h-serif text-3xl">Email outbox</h1>
        <p className="mt-2 max-w-2xl text-navy-600">
          Every transactional email the platform sends is recorded here. In demo mode (no SMTP
          server configured) this is where the messages land; once SMTP credentials are set in
          the environment, copies are kept here while real emails are delivered.
        </p>
        {emailIsDemo() && (
          <div className="mt-4 inline-flex rounded-md border border-gold-300 bg-gold-50 px-4 py-2.5 text-sm font-semibold text-gold-800">
            Demo email mode is active: messages are not delivered to real inboxes.
          </div>
        )}
      </div>

      {emails.length === 0 ? (
        <div className="card card-pad py-14 text-center">
          <p className="h-serif text-xl">The outbox is empty</p>
          <p className="mt-2 text-sm text-navy-500">
            Emails are recorded here the moment a client submits a request, sends a message or
            makes a payment.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {emails.map((email) => (
            <details key={email.id} className="card overflow-hidden">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-navy-950">{email.subject}</div>
                  <div className="mt-0.5 text-xs text-navy-400">
                    To: {email.to_email} · {formatDateTime(email.sent_at)} ·{' '}
                    <span
                      className={`font-semibold uppercase ${
                        email.transport === 'smtp' ? 'text-emerald-700' : 'text-gold-700'
                      }`}
                    >
                      {email.transport === 'smtp' ? 'delivered via SMTP' : 'demo outbox'}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-navy-400">View</span>
              </summary>
              <div className="border-t border-navy-100 bg-mist/40 px-5 py-4">
                <div
                  className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-navy-100 bg-white"
                  dangerouslySetInnerHTML={{ __html: email.body_html }}
                />
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
