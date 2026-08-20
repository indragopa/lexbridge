'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner, UploadIcon } from './icons';

const ALLOWED = '.pdf,.doc,.docx,.txt,.rtf,.odt,.md,.png,.jpg,.jpeg,.webp,.gif';
const MAX_SIZE = 20 * 1024 * 1024;
const MAX_FILES = 10;

export default function UploadForm({
  requestId,
  label,
  hint,
  isAdmin,
}: {
  requestId: number;
  label: string;
  hint: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function pick(list: FileList | null) {
    if (!list) return;
    setError('');
    setSuccess('');
    const next: File[] = [];
    for (const file of Array.from(list)) {
      const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
      if (!ALLOWED.split(',').includes(ext)) {
        setError(`"${file.name}" is not an allowed file type.`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        setError(`"${file.name}" is larger than the 20 MB limit.`);
        continue;
      }
      next.push(file);
    }
    setFiles((prev) => [...prev, ...next].slice(0, MAX_FILES));
    if (inputRef.current) inputRef.current.value = '';
  }

  async function upload() {
    if (files.length === 0) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const form = new FormData();
      for (const file of files) form.append('files', file);
      const res = await fetch(`/api/requests/${requestId}/files`, { method: 'POST', body: form });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Upload failed.');
        return;
      }
      setFiles([]);
      setSuccess(
        files.length === 1 ? 'File uploaded.' : `${files.length} files uploaded.`
      );
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-navy-950">{label}</div>
          <div className="mt-0.5 text-xs text-navy-400">{hint}</div>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="btn-outline px-3 py-2 text-xs"
          disabled={loading}
        >
          <UploadIcon className="h-4 w-4" /> Choose files
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED}
          className="hidden"
          onChange={(e) => pick(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <div className="mt-3 space-y-2">
          {files.map((file, i) => (
            <div
              key={`${file.name}-${i}`}
              className="flex items-center justify-between gap-3 rounded-md border border-navy-100 bg-mist/50 px-3 py-2"
            >
              <span className="truncate text-xs font-semibold text-navy-800">{file.name}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={() => void upload()} disabled={loading} className="btn-primary w-full py-2 text-xs">
            {loading ? <Spinner className="h-3.5 w-3.5" /> : <UploadIcon className="h-3.5 w-3.5" />}
            Upload {files.length} file{files.length === 1 ? '' : 's'}
            {isAdmin ? ' to the client' : ''}
          </button>
        </div>
      )}

      {error && <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      {success && (
        <div className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{success}</div>
      )}
    </div>
  );
}
