'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { REQUEST_STATUSES, statusLabel } from '@/lib/format';
import { SearchIcon } from './icons';

export default function AdminFilters({
  services,
  initial,
}: {
  services: { id: number; name: string }[];
  initial: { status: string; service: string; q: string; sort: string };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState(initial.status);
  const [service, setService] = useState(initial.service);
  const [q, setQ] = useState(initial.q);
  const [sort, setSort] = useState(initial.sort);

  function apply(next: { status?: string; service?: string; q?: string; sort?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    const merged = { status, service, q, sort, ...next };
    setStatus(merged.status);
    setService(merged.service);
    setQ(merged.q);
    setSort(merged.sort);
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    router.replace(`/admin?${params.toString()}`);
  }

  // Debounce the text search.
  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (q) params.set('q', q);
      else params.delete('q');
      router.replace(`/admin?${params.toString()}`);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
        <input
          type="text"
          placeholder="Search title or client"
          className="input w-56 pl-9"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <select
        className="input w-auto"
        value={status}
        onChange={(e) => apply({ status: e.target.value })}
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        {REQUEST_STATUSES.map((s) => (
          <option key={s} value={s}>
            {statusLabel(s)}
          </option>
        ))}
      </select>
      <select
        className="input w-auto"
        value={service}
        onChange={(e) => apply({ service: e.target.value })}
        aria-label="Filter by service"
      >
        <option value="">All services</option>
        {services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <select
        className="input w-auto"
        value={sort}
        onChange={(e) => apply({ sort: e.target.value })}
        aria-label="Sort requests"
      >
        <option value="newest">Newest first</option>
        <option value="deadline">Deadline first</option>
      </select>
    </div>
  );
}
