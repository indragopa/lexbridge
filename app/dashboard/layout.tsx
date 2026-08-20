import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { logoutAction } from '@/lib/logout-action';
import { LogoutIcon } from '@/components/icons';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = getSession();
  if (!session) redirect('/login');
  if (session.role === 'ADMIN') redirect('/admin');

  const nav = [
    { href: '/dashboard', label: 'Overview' },
    { href: '/dashboard/new', label: 'New request' },
    { href: '/dashboard/invoices', label: 'Invoices' },
    { href: '/dashboard/settings', label: 'Settings' },
  ];

  return (
    <div className="bg-mist/60">
      <div className="border-b border-navy-100 bg-white">
        <div className="container-page flex h-14 items-center justify-between gap-4">
          <nav className="flex items-center gap-1 overflow-x-auto">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-navy-700 hover:bg-navy-50 hover:text-navy-950"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <form action={logoutAction} className="shrink-0">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold text-navy-500 hover:bg-navy-50 hover:text-navy-900"
            >
              <LogoutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </div>
      </div>
      <div className="container-page py-10">{children}</div>
    </div>
  );
}
