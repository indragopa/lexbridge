'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from './icons';

export default function InvoiceForm({ requestId }: { requestId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/requests/${requestId}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount), dueDate, description }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not create the invoice.');
        return;
      }
      setOpen(false);
      setAmount('');
      setDueDate('');
      setDescription('');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-gold px-4 py-2 text-xs">
        Create invoice
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-gold-200 bg-gold-50/60 p-4">
      <div className="mb-3 text-sm font-bold text-navy-950">New invoice</div>
      {error && <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="inv-amount" className="label">Amount (INR)</label>
          <input
            id="inv-amount"
            type="number"
            min="1"
            step="0.01"
            required
            className="input"
            placeholder="5500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="inv-due" className="label">Due date</label>
          <input
            id="inv-due"
            type="date"
            className="input"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-3">
        <label htmlFor="inv-desc" className="label">Description</label>
        <input
          id="inv-desc"
          type="text"
          className="input"
          placeholder="Memorial drafting fee"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={loading} className="btn-primary px-4 py-2 text-xs">
          {loading && <Spinner className="h-3.5 w-3.5" />}
          Issue invoice
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost px-4 py-2 text-xs">
          Cancel
        </button>
      </div>
    </form>
  );
}
