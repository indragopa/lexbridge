'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { BellIcon, CheckIcon } from './icons';
import { timeAgo } from '@/lib/format';

interface NotificationItem {
  id: number;
  type: string;
  request_id: number | null;
  message: string;
  is_read: number;
  created_at: string;
}

const TYPE_ICONS: Record<string, string> = {
  NEW_REQUEST: '📥',
  NEW_MESSAGE: '💬',
  STATUS_UPDATE: '↻',
  INVOICE_ISSUED: '🧾',
  PAYMENT_RECEIVED: '✅',
  FILE_UPLOADED: '📎',
};

export default function NotificationBell({
  token,
  className = '',
}: {
  token: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?limit=25', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications);
      setUnread(data.unread);
      setLoaded(true);
    } catch {
      // Network hiccups are non fatal here.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Live updates over Socket.IO, with polling as a resilient fallback.
  useEffect(() => {
    if (!token) return;
    let socket: Socket | null = null;
    try {
      socket = io({ auth: { token }, transports: ['websocket', 'polling'] });
      socketRef.current = socket;
      socket.on('notification:new', (notification: NotificationItem) => {
        setItems((prev) => [notification, ...prev].slice(0, 25));
        setUnread((n) => n + 1);
      });
    } catch {
      socket = null;
    }
    const poll = setInterval(() => void refresh(), 30_000);
    return () => {
      clearInterval(poll);
      if (socket) socket.disconnect();
    };
  }, [token, refresh]);

  // Close on outside click.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function openPanel() {
    setOpen(!open);
    if (!open) await refresh();
  }

  async function markAllRead() {
    await fetch('/api/notifications', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    setUnread(0);
  }

  async function goTo(item: NotificationItem) {
    if (!item.is_read) {
      await fetch(`/api/notifications/${item.id}/read`, { method: 'PATCH' });
      setUnread((n) => Math.max(0, n - 1));
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: 1 } : n)));
    }
    setOpen(false);
    if (item.request_id) {
      router.push(`/dashboard/requests/${item.request_id}`);
    }
  }

  return (
    <div className={`relative ${className}`} ref={panelRef}>
      <button
        type="button"
        aria-label={`Notifications (${unread} unread)`}
        onClick={() => void openPanel()}
        className="relative rounded-md p-2 text-navy-700 hover:bg-navy-50"
      >
        <BellIcon className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-navy-950">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-navy-100 bg-white shadow-lift">
          <div className="flex items-center justify-between border-b border-navy-100 px-4 py-3">
            <span className="text-sm font-semibold text-navy-950">Notifications</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-gold-600"
              >
                <CheckIcon className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="nice-scroll max-h-96 overflow-y-auto">
            {!loaded ? (
              <div className="px-4 py-10 text-center text-sm text-navy-400">Loading...</div>
            ) : items.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-navy-400">
                Nothing here yet. Updates about your requests will appear here.
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void goTo(item)}
                  className={`flex w-full items-start gap-3 border-b border-navy-50 px-4 py-3 text-left hover:bg-navy-50/60 ${
                    item.is_read ? '' : 'bg-gold-50/60'
                  }`}
                >
                  <span className="mt-0.5 text-base leading-none">
                    {TYPE_ICONS[item.type] || '•'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-snug text-navy-800">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[11px] text-navy-400">
                      {timeAgo(item.created_at)}
                    </span>
                  </span>
                  {!item.is_read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-500" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
