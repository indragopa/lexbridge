'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { REQUEST_STATUSES, statusLabel } from '@/lib/format';
import { Spinner } from './icons';

export default function StatusSelect({
  requestId,
  current,
}: {
  requestId: number;
  current: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function change(status: string) {
    if (status === current) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/requests/${requestId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not update the status.');
        return;
      }
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <label htmlFor="status-select" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-navy-500">
        Request status
      </label>
      <div className="flex items-center gap-2">
        <select
          id="status-select"
          className="input w-auto"
          value={current}
          disabled={loading}
          onChange={(e) => void change(e.target.value)}
        >
          {REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
        {loading && <Spinner className="h-4 w-4 text-navy-500" />}
      </div>
      {error && <div className="mt-1.5 text-xs text-red-600">{error}</div>}
    </div>
  );
}
