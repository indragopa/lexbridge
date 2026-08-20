'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Service } from '@/lib/types';
import { Spinner } from './icons';

interface FormState {
  name: string;
  description: string;
  basePrice: string;
  sortOrder: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  name: '',
  description: '',
  basePrice: '',
  sortOrder: '',
  isActive: true,
};

export default function ServiceEditor({
  services,
}: {
  services: Service[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function startNew() {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setOpen(true);
  }

  function startEdit(service: Service) {
    setEditing(service);
    setForm({
      name: service.name,
      description: service.description,
      basePrice: service.base_price_cents
        ? String(service.base_price_cents / 100)
        : '',
      sortOrder: String(service.sort_order || ''),
      isActive: Boolean(service.is_active),
    });
    setError('');
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        basePriceCents: form.basePrice ? Math.round(Number(form.basePrice) * 100) : null,
        sortOrder: form.sortOrder ? Number(form.sortOrder) : 0,
        isActive: form.isActive,
      };
      const res = await fetch(
        editing ? `/api/services/${editing.id}` : '/api/services',
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save the service.');
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function toggle(service: Service) {
    setError('');
    try {
      const res = await fetch(`/api/services/${service.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !service.is_active }),
      });
      if (!res.ok) setError('Could not update the service.');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    }
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-navy-600">
          {services.length} service{services.length === 1 ? '' : 's'} in the catalog. New services
          appear on the public site automatically.
        </p>
        <button type="button" onClick={startNew} className="btn-primary">
          Add service
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Service</th>
              <th>Base price</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.map((service) => (
              <tr key={service.id} className={service.is_active ? '' : 'opacity-60'}>
                <td className="max-w-[22rem]">
                  <div className="font-semibold text-navy-950">{service.name}</div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-navy-400">
                    {service.description}
                  </div>
                </td>
                <td className="whitespace-nowrap">
                  {service.base_price_cents
                    ? new Intl.NumberFormat('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                        maximumFractionDigits: 0,
                      }).format(service.base_price_cents / 100)
                    : 'Custom quote'}
                </td>
                <td>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      service.is_active
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-gray-300 bg-gray-100 text-gray-600'
                    }`}
                  >
                    {service.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(service)}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggle(service)}
                      className={`px-3 py-1.5 text-xs font-semibold ${
                        service.is_active ? 'text-red-600 hover:underline' : 'text-emerald-700 hover:underline'
                      }`}
                    >
                      {service.is_active ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <form
            onSubmit={save}
            className="w-full max-w-lg rounded-lg border border-navy-100 bg-white p-6 shadow-lift"
          >
            <h3 className="h-serif text-xl">
              {editing ? `Edit ${editing.name}` : 'Add a service'}
            </h3>
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="svc-name" className="label">Name</label>
                <input
                  id="svc-name"
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Contract Review"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="svc-desc" className="label">Description</label>
                <textarea
                  id="svc-desc"
                  rows={3}
                  className="input resize-y"
                  placeholder="What does this service cover?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="svc-price" className="label">
                    Base price (INR) <span className="font-normal text-navy-400">(optional)</span>
                  </label>
                  <input
                    id="svc-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="input"
                    placeholder="5500"
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="svc-sort" className="label">
                    Display order <span className="font-normal text-navy-400">(optional)</span>
                  </label>
                  <input
                    id="svc-sort"
                    type="number"
                    min="0"
                    className="input"
                    placeholder="1"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm font-semibold text-navy-800">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="h-4 w-4 rounded border-navy-300 text-gold-600 focus:ring-gold-500"
                />
                Visible on the public site
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
                Cancel
              </button>
              <button type="submit" disabled={loading} className="btn-primary">
                {loading && <Spinner className="h-4 w-4" />}
                {editing ? 'Save changes' : 'Add service'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
