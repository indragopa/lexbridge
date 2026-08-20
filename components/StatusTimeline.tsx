import { formatDateTime, statusLabel } from '@/lib/format';
import type { StatusHistoryRow } from '@/lib/types';

export default function StatusTimeline({ history }: { history: StatusHistoryRow[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-navy-400">No status changes recorded yet.</p>;
  }
  return (
    <ol className="relative space-y-6 border-l-2 border-navy-100 pl-6">
      {history.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-gold-500 ring-1 ring-navy-200" />
          <div className="text-sm font-semibold text-navy-950">
            {entry.from_status
              ? `${statusLabel(entry.from_status)} → ${statusLabel(entry.to_status)}`
              : `Submitted as ${statusLabel(entry.to_status).toLowerCase()}`}
          </div>
          <div className="mt-0.5 text-xs text-navy-400">
            {entry.changed_by_name ? `${entry.changed_by_name}, ` : ''}
            {formatDateTime(entry.created_at)}
          </div>
        </li>
      ))}
    </ol>
  );
}
