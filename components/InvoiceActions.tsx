'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DownloadIcon, Spinner } from './icons';

interface InvoiceRow {
  id: number;
  status: string;
  amount_cents: number;
  currency: string;
}

export default function InvoiceActions({
  invoice,
  canPay,
}: {
  invoice: InvoiceRow;
  canPay: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const paid = invoice.status === 'PAID';

  async function pay() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/pay`, { method: 'POST' });
      const data = (await res.json()) as {
        error?: string;
        demo?: boolean;
        orderId?: string;
        keyId?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not start payment.');
        return;
      }

      if (data.demo) {
        const confirmRes = await fetch(`/api/invoices/${invoice.id}/demo-confirm`, {
          method: 'POST',
        });
        const confirmData = (await confirmRes.json()) as { error?: string };
        if (!confirmRes.ok) {
          setError(confirmData.error || 'Payment could not be completed.');
          return;
        }
        router.refresh();
        return;
      }

      // Live Razorpay checkout.
      await openRazorpayCheckout({
        keyId: data.keyId!,
        orderId: data.orderId!,
        invoice,
      });
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {paid ? (
        <a
          href={`/api/invoices/${invoice.id}/pdf`}
          className="btn-outline px-3 py-1.5 text-xs"
        >
          <DownloadIcon className="h-3.5 w-3.5" /> Receipt (PDF)
        </a>
      ) : canPay ? (
        <button type="button" onClick={() => void pay()} disabled={loading} className="btn-gold px-4 py-2 text-xs">
          {loading ? <Spinner className="h-3.5 w-3.5" /> : null}
          Pay now
        </button>
      ) : (
        <span className="text-xs text-navy-400">Awaiting client payment</span>
      )}
      {error && <div className="mt-2 text-xs text-red-600">{error}</div>}
    </div>
  );
}

function openRazorpayCheckout({
  keyId,
  orderId,
  invoice,
}: {
  keyId: string;
  orderId: string;
  invoice: InvoiceRow;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onerror = () => reject(new Error('Could not load the payment gateway.'));
    script.onload = () => {
      const options = {
        key: keyId,
        amount: invoice.amount_cents,
        currency: invoice.currency,
        name: 'LexBridge Legal Services',
        description: `Invoice payment`,
        order_id: orderId,
        handler: () => {
          // The webhook marks the invoice paid. Poll briefly for the change.
          let tries = 0;
          const poll = setInterval(async () => {
            tries += 1;
            try {
              const res = await fetch('/api/invoices', { cache: 'no-store' });
              const data = (await res.json()) as { invoices: InvoiceRow[] };
              const current = data.invoices.find((i) => i.id === invoice.id);
              if (current?.status === 'PAID') {
                clearInterval(poll);
                resolve();
              } else if (tries > 8) {
                clearInterval(poll);
                resolve();
              }
            } catch {
              if (tries > 8) {
                clearInterval(poll);
                resolve();
              }
            }
          }, 1500);
        },
        modal: { ondismiss: () => resolve() },
        theme: { color: '#131a29' },
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    };
    document.body.appendChild(script);
  });
}
