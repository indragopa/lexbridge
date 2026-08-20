'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Service } from '@/lib/types';
import { formatBytes } from '@/lib/format';
import { Spinner, UploadIcon, XIcon } from './icons';

const ALLOWED = '.pdf,.doc,.docx,.txt,.rtf,.odt,.md,.png,.jpg,.jpeg,.webp,.gif';
const MAX_SIZE = 20 * 1024 * 1024;
const MAX_FILES = 10;

interface PickedFile {
  name: string;
  size: number;
  file: File;
}

export default function NewRequestForm({ services }: { services: Service[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [serviceId, setServiceId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(false);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const selected = services.find((s) => String(s.id) === serviceId);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError('');
    const next: PickedFile[] = [];
    for (const file of Array.from(list)) {
      if (!ALLOWED.split(',').includes('.' + file.name.split('.').pop()?.toLowerCase())) {
        setError(`"${file.name}" is not an allowed file type. Please use PDF, DOCX or images.`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        setError(`"${file.name}" is larger than the 20 MB limit.`);
        continue;
      }
      next.push({ name: file.name, size: file.size, file });
    }
    setFiles((prev) => {
      const merged = [...prev, ...next].slice(0, MAX_FILES);
      if (prev.length + next.length > MAX_FILES) {
        setError(`You can attach at most ${MAX_FILES} files per request.`);
      }
      return merged;
    });
    if (inputRef.current) inputRef.current.value = '';
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldError('');

    if (!serviceId) {
      setFieldError('Please choose a service.');
      return;
    }
    if (description.trim().length < 20) {
      setFieldError('Please describe your requirement in at least a few sentences.');
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      form.set('serviceId', serviceId);
      form.set('title', title.trim());
      form.set('description', description.trim());
      form.set('deadline', deadline);
      for (const picked of files) form.append('files', picked.file);

      const res = await fetch('/api/requests', { method: 'POST', body: form });
      const data = (await res.json()) as { error?: string; request?: { id: number } };
      if (!res.ok) {
        setError(data.error || 'Could not submit the request.');
        return;
      }
      router.push(`/dashboard/requests/${data.request!.id}`);
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-8">
      {error && (
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="card card-pad">
        <h2 className="h-serif text-lg">1. The work</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="service" className="label">Service</label>
            <select
              id="service"
              className="input"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              <option value="">Choose a service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                  {service.base_price_cents ? ` (from ${formatINR(service.base_price_cents)})` : ''}
                </option>
              ))}
            </select>
            {selected && (
              <p className="mt-2 text-xs leading-5 text-navy-500">{selected.description}</p>
            )}
          </div>
          <div>
            <label htmlFor="deadline" className="label">
              Deadline <span className="font-normal text-navy-400">(when do you need it?)</span>
            </label>
            <input
              id="deadline"
              type="date"
              className="input"
              min={today}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <p className="mt-2 text-xs leading-5 text-navy-500">
              Choose a realistic date. Tight deadlines are fine when the brief is ready.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <label htmlFor="title" className="label">
            Title <span className="font-normal text-navy-400">(optional)</span>
          </label>
          <input
            id="title"
            type="text"
            className="input"
            placeholder="A short name for this request"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="mt-5">
          <label htmlFor="description" className="label">Describe your requirement</label>
          <textarea
            id="description"
            rows={7}
            className="input resize-y"
            placeholder={
              'What do you need? Include the topic, length, citation style, the purpose of the work (exam, journal, competition), and anything else that matters.'
            }
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="mt-1 text-right text-xs text-navy-400">
            {description.trim().length < 20
              ? `${description.trim().length}/20 characters minimum`
              : `${description.trim().length} characters`}
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <h2 className="h-serif text-lg">2. Your documents</h2>
        <p className="mt-2 text-sm text-navy-600">
          Attach the problem, rules, guidelines or notes you already have. PDF, DOCX and images,
          up to 20 MB each, {MAX_FILES} files maximum.
        </p>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
          className="mt-5 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-navy-200 bg-mist/50 px-6 py-10 text-center"
        >
          <UploadIcon className="h-8 w-8 text-navy-300" />
          <p className="mt-3 text-sm font-semibold text-navy-700">
            Drag files here, or choose from your device
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-outline mt-4"
          >
            Choose files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ALLOWED}
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
        </div>

        {files.length > 0 && (
          <ul className="mt-5 space-y-2">
            {files.map((picked, i) => (
              <li
                key={`${picked.name}-${i}`}
                className="flex items-center justify-between gap-3 rounded-md border border-navy-100 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-navy-900">{picked.name}</div>
                  <div className="text-xs text-navy-400">{formatBytes(picked.size)}</div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${picked.name}`}
                  onClick={() => removeFile(i)}
                  className="rounded-md p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {fieldError && (
        <div role="alert" className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {fieldError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-xs leading-5 text-navy-500">
          On submit, the practice is notified instantly and you receive a confirmation by email
          with a link to track this request.
        </p>
        <button type="submit" disabled={loading} className="btn-primary px-6 py-3">
          {loading && <Spinner className="h-4 w-4" />}
          Submit request
        </button>
      </div>
    </form>
  );
}

function formatINR(cents: number): string {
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
