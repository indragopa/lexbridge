'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from './icons';

export default function SettingsForm({
  initial,
}: {
  initial: { name: string; email: string; phone: string | null };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save your profile.');
        return;
      }
      setMessage('Profile updated.');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not change your password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Password changed.');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={saveProfile} className="card card-pad space-y-5">
        <h2 className="h-serif text-lg">Profile</h2>
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" type="text" required className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input id="email" type="email" className="input bg-mist/60" value={initial.email} disabled />
          <p className="mt-1 text-xs text-navy-400">The email address cannot be changed. Contact the practice if it needs to be updated.</p>
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone</label>
          <input id="phone" type="tel" className="input" placeholder="+91 ..." value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading && <Spinner className="h-4 w-4" />} Save profile
        </button>
      </form>

      <form onSubmit={changePassword} className="card card-pad space-y-5">
        <h2 className="h-serif text-lg">Change password</h2>
        <div>
          <label htmlFor="current" className="label">Current password</label>
          <input id="current" type="password" autoComplete="current-password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="new" className="label">New password</label>
            <input id="new" type="password" autoComplete="new-password" minLength={8} className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="confirm" className="label">Confirm new password</label>
            <input id="confirm" type="password" autoComplete="new-password" minLength={8} className="input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading && <Spinner className="h-4 w-4" />} Change password
        </button>
      </form>
    </div>
  );
}
