import Link from 'next/link';
import db from '@/lib/db';
import {
  daysUntil,
  displayInvoiceStatus,
  formatBytes,
  formatDate,
  formatINR,
  INVOICE_STATUS_META,
} from '@/lib/format';
import type {
  Invoice,
  RequestFileRow,
  Service,
  StatusHistoryRow,
  User,
  WorkRequest,
} from '@/lib/types';
import StatusBadge from './StatusBadge';
import StatusTimeline from './StatusTimeline';
import UploadForm from './UploadForm';
import InvoiceForm from './InvoiceForm';
import InvoiceActions from './InvoiceActions';
import StatusSelect from './StatusSelect';
import RequestChat from './RequestChat';
import { ChatIcon, ClockIcon, DocumentIcon, DownloadIcon, UploadIcon } from './icons';

interface DetailProps {
  request: WorkRequest & {
    client_name: string;
    client_email: string;
    service_name: string | null;
  };
  files: (RequestFileRow & { uploaded_by_name: string })[];
  history: (StatusHistoryRow & { changed_by_name: string | null })[];
  invoices: Invoice[];
  isAdmin: boolean;
  token: string;
  me: { id: number; role: string; name: string };
}

export default function RequestDetail({
  request,
  files,
  history,
  invoices,
  isAdmin,
  token,
  me,
}: DetailProps) {
  const clientFiles = files.filter((f) => f.uploaded_by_role === 'CLIENT');
  const deliverables = files.filter((f) => f.uploaded_by_role === 'ADMIN');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={isAdmin ? '/admin' : '/dashboard'}
            className="text-sm font-semibold text-navy-500 hover:text-navy-800"
          >
            ← {isAdmin ? 'All requests' : 'My requests'}
          </Link>
          <span className="text-navy-200">|</span>
          <span className="text-sm text-navy-400">Request #{request.id}</span>
        </div>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="h-serif text-3xl leading-tight">{request.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-navy-500">
              <span>{request.service_name || 'Other work'}</span>
              <span className="text-navy-200">|</span>
              <span>{request.client_name}</span>
              {isAdmin && (
                <>
                  <span className="text-navy-200">|</span>
                  <a href={`mailto:${request.client_email}`} className="text-navy-600 hover:underline">
                    {request.client_email}
                  </a>
                </>
              )}
              <span className="text-navy-200">|</span>
              <span>Submitted {formatDate(request.created_at)}</span>
            </div>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <StatusBadge status={request.status} />
            {isAdmin && <StatusSelect requestId={request.id} current={request.status} />}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-2 rounded-md border border-navy-100 bg-white px-3 py-1.5 text-xs font-semibold text-navy-700">
            <ClockIcon className="h-4 w-4 text-gold-600" />
            {request.deadline
              ? `${formatDate(request.deadline)} (${daysUntil(request.deadline)})`
              : 'No deadline set'}
          </span>
          <span className="inline-flex items-center gap-2 rounded-md border border-navy-100 bg-white px-3 py-1.5 text-xs font-semibold text-navy-700">
            <DocumentIcon className="h-4 w-4 text-gold-600" />
            {files.length} file{files.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-8 lg:col-span-2">
          {/* Brief */}
          <section className="card card-pad">
            <h2 className="h-serif text-lg">The brief</h2>
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-7 text-navy-700">
              {request.description}
            </p>
          </section>

          {/* Files */}
          <section id="files" className="card card-pad">
            <div className="flex items-center justify-between gap-3">
              <h2 className="h-serif text-lg">Documents</h2>
              <span className="text-xs text-navy-400">
                Client uploads and deliverables, versioned
              </span>
            </div>

            <div className="mt-5 space-y-6">
              <FileGroup
                title="Client uploads"
                files={clientFiles}
                empty="No client files yet."
              />
              <FileGroup
                title={isAdmin ? 'Your deliverables' : 'Deliverables from the practice'}
                files={deliverables}
                empty="No deliverables uploaded yet."
                highlight
              />
            </div>

            <div className="mt-6 border-t border-navy-100 pt-5">
              <UploadForm
                requestId={request.id}
                label={isAdmin ? 'Upload a deliverable' : 'Upload more documents'}
                hint={
                  isAdmin
                    ? 'Deliver drafts and final files here. The client is notified instantly.'
                    : 'Attach additional documents for this request.'
                }
                isAdmin={isAdmin}
              />
            </div>
          </section>

          {/* Timeline */}
          <section className="card card-pad">
            <h2 className="h-serif text-lg">Status timeline</h2>
            <div className="mt-5">
              <StatusTimeline history={history} />
            </div>
          </section>

          {/* Invoices */}
          <section id="invoices" className="card card-pad">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="h-serif text-lg">Invoices</h2>
              {isAdmin && <InvoiceForm requestId={request.id} />}
            </div>

            {invoices.length === 0 ? (
              <p className="mt-4 text-sm text-navy-400">
                {isAdmin
                  ? 'No invoices for this request yet. Issue one when the work is ready.'
                  : 'No invoices for this request yet.'}
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {invoices.map((invoice) => {
                  const status = displayInvoiceStatus(invoice);
                  const meta = INVOICE_STATUS_META[status];
                  return (
                    <div
                      key={invoice.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-navy-100 bg-mist/40 px-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-sm font-bold text-navy-950">{invoice.number}</span>
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-navy-500">
                          {invoice.description || 'Legal services'}
                          {invoice.due_date && ` · due ${formatDate(invoice.due_date)}`}
                        </div>
                        {status === 'PAID' && invoice.paid_at && (
                          <div className="mt-0.5 text-xs text-emerald-700">
                            Paid on {formatDate(invoice.paid_at)}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-serif text-lg font-semibold text-navy-950">
                            {formatINR(invoice.amount_cents)}
                          </div>
                        </div>
                        <InvoiceActions invoice={invoice} canPay={!isAdmin} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right column: chat */}
        <div className="lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]">
          <RequestChat requestId={request.id} token={token} me={me} />
        </div>
      </div>
    </div>
  );
}

function FileGroup({
  title,
  files,
  empty,
  highlight = false,
}: {
  title: string;
  files: (RequestFileRow & { uploaded_by_name: string })[];
  empty: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="mb-2.5 flex items-center gap-2">
        {highlight ? (
          <UploadIcon className="h-4 w-4 text-gold-600" />
        ) : (
          <DocumentIcon className="h-4 w-4 text-navy-400" />
        )}
        <span className="text-xs font-bold uppercase tracking-wide text-navy-500">{title}</span>
      </div>
      {files.length === 0 ? (
        <p className="rounded-md border border-dashed border-navy-100 bg-mist/40 px-4 py-3 text-xs text-navy-400">
          {empty}
        </p>
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li
              key={file.id}
              className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 ${
                highlight ? 'border-gold-200 bg-gold-50/50' : 'border-navy-100 bg-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-navy-900">{file.file_name}</span>
                  {file.version > 1 && (
                    <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-bold text-navy-600">
                      v{file.version}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-navy-400">
                  {formatBytes(file.file_size)} · by {file.uploaded_by_name} · {formatDate(file.created_at)}
                </div>
              </div>
              <a
                href={`/api/files/${file.id}`}
                className="btn-outline shrink-0 px-3 py-1.5 text-xs"
              >
                <DownloadIcon className="h-3.5 w-3.5" /> Download
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
