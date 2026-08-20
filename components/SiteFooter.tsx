import Link from 'next/link';
import { BrandMark, MailIcon, ScaleIcon } from './icons';

const year = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className="mt-auto bg-navy-950 text-navy-200">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark className="h-10 w-10" />
            <div>
              <div className="font-serif text-lg font-semibold text-white">LexBridge</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-500">
                Legal Services
              </div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-navy-300">
            Research, drafting and academic legal work, delivered by a qualified legal
            professional with care and discretion.
          </p>
        </div>

        <div>
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500">
            Platform
          </div>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/services" className="hover:text-white">Services</Link></li>
            <li><Link href="/about" className="hover:text-white">About</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>

        <div>
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500">
            Clients
          </div>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/signup" className="hover:text-white">Create an account</Link></li>
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/dashboard/new" className="hover:text-white">Submit a request</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">My dashboard</Link></li>
          </ul>
        </div>

        <div>
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-gold-500">
            Reach us
          </div>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-start gap-2">
              <MailIcon className="mt-0.5 h-4 w-4 text-gold-500" />
              <a href="mailto:desk@lexbridge.in" className="hover:text-white">
                desk@lexbridge.in
              </a>
            </li>
            <li className="flex items-start gap-2">
              <ScaleIcon className="mt-0.5 h-4 w-4 text-gold-500" />
              <span>Bengaluru, Karnataka, India</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-900">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-xs text-navy-400 sm:flex-row">
          <span>&copy; {year} LexBridge Legal Services. All rights reserved.</span>
          <span>Client work is handled in confidence. Payments are secured by the payment gateway.</span>
        </div>
      </div>
    </footer>
  );
}
