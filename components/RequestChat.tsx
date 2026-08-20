'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { formatBytes, formatTime, timeAgo } from '@/lib/format';
import { PaperClipIcon, SendIcon, Spinner } from './icons';

interface ChatMessage {
  id: number;
  request_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  content: string;
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
  read_at: string | null;
}

const MAX_SIZE = 20 * 1024 * 1024;

export default function RequestChat({
  requestId,
  token,
  me,
}: {
  requestId: number;
  token: string;
  me: { id: number; role: string; name: string };
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [content, setContent] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const socketRef = useRef<Socket | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/requests/${requestId}/messages`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { messages: ChatMessage[] };
      setMessages(data.messages);
      setLoaded(true);
    } catch {
      // Silent. Polling will retry.
    }
  }, [requestId]);

  const markRead = useCallback(async () => {
    try {
      await fetch(`/api/requests/${requestId}/messages/read`, { method: 'POST' });
    } catch {
      // Silent.
    }
  }, [requestId]);

  useEffect(() => {
    void loadMessages();
    void markRead();
  }, [loadMessages, markRead]);

  // Socket.IO for instant delivery, with polling as a fallback.
  useEffect(() => {
    let socket: Socket | null = null;
    if (token) {
      try {
        socket = io({ auth: { token }, transports: ['websocket', 'polling'] });
        socketRef.current = socket;
        socket.emit('join-request', requestId);
        socket.on('message:new', (payload: { message: ChatMessage; requestId: number }) => {
          if (payload.requestId !== requestId) return;
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.message.id)) return prev;
            const next = [...prev, payload.message];
            setTimeout(() => {
              if (scrollRef.current) {
                scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
              }
            }, 50);
            return next;
          });
          if (payload.message.sender_id !== me.id) void markRead();
        });
        socket.on('connect', () => socket!.emit('join-request', requestId));
      } catch {
        socket = null;
      }
    }
    const poll = setInterval(() => void loadMessages(), 8_000);
    return () => {
      clearInterval(poll);
      if (socket) {
        socket.emit('leave-request', requestId);
        socket.disconnect();
      }
    };
  }, [token, requestId, me.id, loadMessages, markRead]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  function pickAttachment(file: File | null) {
    setError('');
    if (!file) return;
    if (file.size > MAX_SIZE) {
      setError(`"${file.name}" is larger than the 20 MB limit.`);
      return;
    }
    setAttachment(file);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = content.trim();
    if (!text && !attachment) return;
    setError('');
    setSending(true);
    try {
      const form = new FormData();
      form.set('content', text);
      if (attachment) form.set('attachment', attachment);
      const res = await fetch(`/api/requests/${requestId}/messages`, {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as { error?: string; message?: ChatMessage };
      if (!res.ok) {
        setError(data.error || 'Could not send the message.');
        return;
      }
      if (data.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.message!.id) ? prev : [...prev, data.message!]
        );
      }
      setContent('');
      setAttachment(null);
      if (inputRef.current) inputRef.current.focus();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-navy-100 bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-navy-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-navy-950">Message thread</h3>
          <p className="text-xs text-navy-400">
            Everything about this request stays in one place
          </p>
        </div>
        <span className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-600">
          {messages.length}
        </span>
      </div>

      <div ref={scrollRef} className="nice-scroll min-h-[18rem] flex-1 space-y-4 overflow-y-auto bg-mist/40 px-4 py-4">
        {!loaded ? (
          <div className="flex h-full items-center justify-center py-10 text-sm text-navy-400">
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-semibold text-navy-700">No messages yet</p>
            <p className="mt-1 max-w-xs text-xs text-navy-400">
              Say hello, ask a question about the brief, or attach a file.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const mine = message.sender_id === me.id;
            return (
              <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg border px-3.5 py-2.5 shadow-sm ${
                    mine
                      ? 'border-navy-700 bg-navy-900 text-white'
                      : 'border-navy-100 bg-white text-navy-800'
                  }`}
                >
                  <div className={`mb-1 text-[11px] font-bold ${mine ? 'text-gold-400' : 'text-gold-700'}`}>
                    {mine ? 'You' : message.sender_name}
                    {message.sender_role === 'ADMIN' && !mine && ' (the practice)'}
                  </div>
                  {message.content && (
                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {message.content}
                    </p>
                  )}
                  {message.attachment_name && (
                    <a
                      href={`/api/messages/attachments/${message.id}`}
                      className={`mt-2 inline-flex max-w-full items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-semibold ${
                        mine
                          ? 'border-navy-600 bg-navy-800 text-white hover:bg-navy-700'
                          : 'border-navy-200 bg-mist text-navy-800 hover:bg-navy-50'
                      }`}
                    >
                      <PaperClipIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{message.attachment_name}</span>
                    </a>
                  )}
                  <div className={`mt-1.5 flex items-center gap-2 text-[10px] ${mine ? 'text-navy-300' : 'text-navy-400'}`}>
                    <span title={timeAgo(message.created_at)}>{formatTime(message.created_at)}</span>
                    {mine && (
                      <span>{message.read_at ? 'Seen' : 'Delivered'}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {error && (
        <div className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={send} className="border-t border-navy-100 bg-white p-3">
        {attachment && (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-md border border-gold-200 bg-gold-50 px-3 py-2">
            <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-navy-800">
              <PaperClipIcon className="h-3.5 w-3.5 shrink-0 text-gold-700" />
              <span className="truncate">{attachment.name}</span>
              <span className="font-normal text-navy-400">({formatBytes(attachment.size)})</span>
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Remove
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <label className="cursor-pointer rounded-md p-2.5 text-navy-500 hover:bg-navy-50" title="Attach a file">
            <PaperClipIcon className="h-5 w-5" />
            <input
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.txt,.rtf,.odt,.md,.png,.jpg,.jpeg,.webp,.gif"
              onChange={(e) => pickAttachment(e.target.files?.[0] ?? null)}
            />
          </label>
          <textarea
            ref={inputRef}
            rows={1}
            className="input max-h-32 min-h-[42px] flex-1 resize-y"
            placeholder="Write a message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button
            type="submit"
            disabled={sending || (!content.trim() && !attachment)}
            className="btn-primary px-3.5 py-2.5"
            aria-label="Send message"
          >
            {sending ? <Spinner className="h-4 w-4" /> : <SendIcon className="h-4 w-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
