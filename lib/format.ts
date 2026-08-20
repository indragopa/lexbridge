import type { InvoiceStatus, RequestStatus } from './types';

export const REQUEST_STATUSES: RequestStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'IN_PROGRESS',
  'READY_FOR_REVIEW',
  'COMPLETED',
  'CANCELLED',
];

export const STATUS_META: Record<
  RequestStatus,
  { label: string; badge: string; dot: string }
> = {
  SUBMITTED: {
    label: 'Submitted',
    badge: 'bg-gray-100 text-gray-700 border-gray-300',
    dot: 'bg-gray-400',
  },
  UNDER_REVIEW: {
    label: 'Under review',
    badge: 'bg-amber-50 text-amber-800 border-amber-300',
    dot: 'bg-amber-500',
  },
  IN_PROGRESS: {
    label: 'In progress',
    badge: 'bg-blue-50 text-blue-800 border-blue-300',
    dot: 'bg-blue-500',
  },
  READY_FOR_REVIEW: {
    label: 'Ready for review',
    badge: 'bg-violet-50 text-violet-800 border-violet-300',
    dot: 'bg-violet-500',
  },
  COMPLETED: {
    label: 'Completed',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    badge: 'bg-red-50 text-red-700 border-red-300',
    dot: 'bg-red-500',
  },
};

export function statusLabel(status: string): string {
  return STATUS_META[status as RequestStatus]?.label || status;
}

export function statusBadgeClass(status: string): string {
  return STATUS_META[status as RequestStatus]?.badge || 'bg-gray-100 text-gray-700 border-gray-300';
}

export function displayInvoiceStatus(invoice: {
  status: string;
  due_date: string | null;
}): InvoiceStatus {
  if (invoice.status === 'PENDING' && invoice.due_date) {
    const due = new Date(invoice.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (due.getTime() < today.getTime()) return 'OVERDUE';
  }
  return invoice.status as InvoiceStatus;
}

export const INVOICE_STATUS_META: Record<
  InvoiceStatus,
  { label: string; badge: string }
> = {
  PENDING: { label: 'Pending', badge: 'bg-amber-50 text-amber-800 border-amber-300' },
  PAID: { label: 'Paid', badge: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  OVERDUE: { label: 'Overdue', badge: 'bg-red-50 text-red-700 border-red-300' },
  CANCELLED: { label: 'Cancelled', badge: 'bg-gray-100 text-gray-700 border-gray-300' },
};

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not set';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(iso);
}

export function daysUntil(dateStr: string | null | undefined): string {
  if (!dateStr) return 'No deadline';
  const due = new Date(dateStr + 'T23:59:59');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return `Overdue by ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'}`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  return `${diff} days left`;
}

export function formatINR(cents: number): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return `Rs ${(cents / 100).toFixed(0)}`;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
