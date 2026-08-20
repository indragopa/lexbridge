import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { logoutAction } from '@/lib/logout-action';
import {
  DocumentIcon,
  InboxIcon,
  LogoutIcon,
  ScaleIcon,
  UsersIcon,
} from '@/components/icons';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = getSession();
  if (!session) redirect('/login');
  if (session.role !== 'ADMIN') redirect('/dashboard');

  const nav = [
    { href: '/admin', label: 'Overview', icon: ScaleIcon },
    { href: '/admin/clients', label: 'Clients', icon: UsersIcon },
    { href: '/admin/services', label: 'Services', icon: DocumentIcon },
    { href: '/admin/mail', label: 'Email outbox', icon: InboxIcon },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-mist/60 lg:flex">
      <aside className="border-b border-navy-100 bg-navy-950 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="px-4 py-6 lg:px-5">
          <div className="mb-5 hidden text-xs font-semibold uppercase tracking-[0.18em] text-navy-400 lg:block">
            Admin console
          </div>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-navy-200 hover:bg-navy-900 hover:text-white"
              >
                <item.icon className="h-4 w-4 text-gold-500" />
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-navy-200 hover:bg-navy-900 hover:text-white"
            >
              <span className="h-4 w-4 text-gold-500">↗</span>
              View site
            </Link>
            <form action={logoutAction} className="lg:mt-4">
              <button
                type="submit"
                className="flex w-full shrink-0 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-semibold text-navy-300 hover:bg-navy-900 hover:text-white"
              >
                <LogoutIcon className="h-4 w-4 text-gold-500" />
                Log out
              </button>
            </form>
          </nav>
        </div>
      </aside>
      <div className="flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</div>
    </div>
  );
}
