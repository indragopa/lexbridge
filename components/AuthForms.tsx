'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Spinner } from './icons';

interface ApiError {
  error?: string;
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      {message}
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center bg-navy-950 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="rounded-lg border border-navy-100 bg-white p-8 shadow-lift">
          <div className="mb-6 text-center">
            <h1 className="h-serif text-2xl">{title}</h1>
            <p className="mt-2 text-sm text-navy-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginForm({ hasGoogle }: { hasGoogle: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as ApiError & { user?: { role: string } };
      if (!res.ok) {
        setError(data.error || 'Could not log in.');
        return;
      }
      router.push(data.user?.role === 'ADMIN' ? '/admin' : '/dashboard');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {hasGoogle && (
        <>
          <a
            href="/api/auth/google"
            className="btn-outline w-full"
          >
            <GoogleMark /> Continue with Google
          </a>
          <div className="my-5 flex items-center gap-3 text-xs font-medium text-navy-400">
            <span className="h-px flex-1 bg-navy-100" />
            or log in with email
            <span className="h-px flex-1 bg-navy-100" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
            <Link href="/forgot-password" className="mb-1.5 text-xs font-semibold text-gold-700 hover:text-gold-600">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            className="input"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Spinner className="h-4 w-4" />}
          Log in
        </button>
        <p className="text-center text-sm text-navy-500">
          New to LexBridge?{' '}
          <Link href="/signup" className="font-semibold text-navy-900 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}

export function SignupForm({ hasGoogle }: { hasGoogle: boolean }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = (await res.json()) as ApiError;
      if (!res.ok) {
        setError(data.error || 'Could not create your account.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {hasGoogle && (
        <>
          <a href="/api/auth/google" className="btn-outline w-full">
            <GoogleMark /> Continue with Google
          </a>
          <div className="my-5 flex items-center gap-3 text-xs font-medium text-navy-400">
            <span className="h-px flex-1 bg-navy-100" />
            or sign up with email
            <span className="h-px flex-1 bg-navy-100" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            className="input"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="phone" className="label">
            Phone <span className="font-normal text-navy-400">(optional)</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            className="input"
            placeholder="+91 ..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Spinner className="h-4 w-4" />}
          Create account
        </button>
        <p className="text-center text-sm text-navy-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-navy-900 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setDemoUrl('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as ApiError & { message?: string; demoResetUrl?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send the reset link.');
        return;
      }
      setMessage(data.message || 'Reset link sent.');
      if (data.demoResetUrl) setDemoUrl(data.demoResetUrl);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBox message={error} />
      {message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {demoUrl && (
        <div className="rounded-md border border-gold-200 bg-gold-50 px-4 py-3 text-xs leading-6 text-navy-700">
          <strong>Demo email mode:</strong> no SMTP server is configured, so the reset link is
          shown here instead of an inbox.{' '}
          <a href={demoUrl} className="font-semibold text-gold-800 underline">
            Open the reset link
          </a>
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email address</label>
        <input
          id="email"
          type="email"
          required
          className="input"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading && <Spinner className="h-4 w-4" />}
        Send reset link
      </button>
      <p className="text-center text-sm text-navy-500">
        <Link href="/login" className="font-semibold text-navy-900 hover:underline">
          Back to log in
        </Link>
      </p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as ApiError;
      if (!res.ok) {
        setError(data.error || 'Could not reset your password.');
        return;
      }
      setDone(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Your password has been updated.
        </div>
        <button type="button" onClick={() => router.push('/login')} className="btn-primary w-full">
          Go to log in
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBox message={error} />
      <div>
        <label htmlFor="password" className="label">New password</label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          className="input"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div>
        <label htmlFor="confirm" className="label">Confirm new password</label>
        <input
          id="confirm"
          type="password"
          required
          minLength={8}
          className="input"
          placeholder="Repeat the new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading && <Spinner className="h-4 w-4" />}
        Update password
      </button>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.46a5.53 5.53 0 01-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.86z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.09A12 12 0 0012 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 014.9 12c0-.8.14-1.57.38-2.29V6.62H1.27a12 12 0 000 10.76l4.01-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 001.27 6.62l4.01 3.09C6.22 6.87 8.87 4.77 12 4.77z"
      />
    </svg>
  );
}
