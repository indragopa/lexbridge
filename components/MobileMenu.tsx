'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MenuIcon, XIcon } from './icons';

const publicLinks = [
  { href: '/services', label: 'Services' },
  { href: '/about', label: 'About' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export default function MobileMenu({ sessionRole }: { sessionRole: string | null }) {
  const [open, setOpen] = useState(false);

  const links = [
    ...publicLinks,
    ...(sessionRole === 'ADMIN'
      ? [{ href: '/admin', label: 'Admin console' }]
      : sessionRole === 'CLIENT'
        ? [{ href: '/dashboard', label: 'My dashboard' }]
        : [
            { href: '/login', label: 'Log in' },
            { href: '/signup', label: 'Submit a request' },
          ]),
  ];

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Toggle menu"
        onClick={() => setOpen(!open)}
        className="rounded-md p-2 text-navy-800 hover:bg-navy-50"
      >
        {open ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-16 border-b border-navy-100 bg-white shadow-lift">
          <nav className="container-page flex flex-col gap-1 py-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-navy-800 hover:bg-navy-50"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
