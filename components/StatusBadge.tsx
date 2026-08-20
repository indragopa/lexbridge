import { statusBadgeClass, statusLabel } from '@/lib/format';

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(
        status
      )}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDot(status)}`} />
      {statusLabel(status)}
    </span>
  );
}

function statusDot(status: string): string {
  const dots: Record<string, string> = {
    SUBMITTED: 'bg-gray-400',
    UNDER_REVIEW: 'bg-amber-500',
    IN_PROGRESS: 'bg-blue-500',
    READY_FOR_REVIEW: 'bg-violet-500',
    COMPLETED: 'bg-emerald-500',
    CANCELLED: 'bg-red-500',
  };
  return dots[status] || 'bg-gray-400';
}
