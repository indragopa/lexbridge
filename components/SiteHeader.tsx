import Link from 'next/link';
import { getSession, getToken } from '@/lib/auth';
import NotificationBell from './NotificationBell';
import { BrandMark } from './icons';
import MobileMenu from './MobileMenu';

const publicLinks = [
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export default function SiteHeader() {
  const session = getSession();
  const token = getToken();

  const workspaceHref = session?.role === 'ADMIN' ? '/admin' : '/dashboard';
  const workspaceLabel = session?.role === 'ADMIN' ? 'Admin console' : 'My dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-navy-100 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <BrandMark className="h-10 w-10" />
          <span className="leading-tight">
            <span className="block font-serif text-lg font-semibold text-navy-950">
              LexBridge
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-600">
              Legal Services
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-navy-700 hover:bg-navy-50 hover:text-navy-950"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <NotificationBell token={token || ''} />
              <Link
                href={workspaceHref}
                className="hidden rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 sm:inline-flex"
              >
                {workspaceLabel}
              </Link>
              <span className="hidden text-sm text-navy-500 lg:block">
                {session.name.split(' ')[0]}
              </span>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-md px-3 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-50 sm:block"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="hidden rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 sm:inline-flex"
              >
                Submit a request
              </Link>
            </>
          )}
          <MobileMenu sessionRole={session?.role ?? null} />
        </div>
      </div>
    </header>
  );
}
