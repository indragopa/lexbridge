import Link from 'next/link';
import db from '@/lib/db';
import { formatINR } from '@/lib/format';
import type { Service } from '@/lib/types';
import {
  ArrowRightIcon,
  BanknoteIcon,
  BookIcon,
  ChatIcon,
  ClockIcon,
  DocumentIcon,
  EditIcon,
  GavelIcon,
  ScaleIcon,
  SearchIcon,
  ShieldIcon,
} from '@/components/icons';

export const revalidate = 60;

const serviceIcons = [
  DocumentIcon,
  GavelIcon,
  BookIcon,
  SearchIcon,
  ScaleIcon,
  EditIcon,
  DocumentIcon,
];

const steps = [
  {
    title: 'Describe your work',
    body: 'Choose a service, write a short brief, set a deadline and attach the documents you already have.',
  },
  {
    title: 'We get to work',
    body: 'The request reaches the desk instantly. You receive confirmations and status updates as the work progresses.',
  },
  {
    title: 'Discuss as you go',
    body: 'A private message thread is attached to every request, so briefs, clarifications and drafts stay in one place.',
  },
  {
    title: 'Review, pay and download',
    body: 'Approve the finished work, pay the invoice online and download your documents. A receipt is generated for every payment.',
  },
];

export default function LandingPage() {
  const services = db
    .prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC LIMIT 6')
    .all() as Service[];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(60rem 30rem at 85% -10%, rgba(201,165,82,0.18), transparent), radial-gradient(40rem 24rem at -10% 110%, rgba(92,112,149,0.25), transparent)',
          }}
        />
        <div className="container-page relative grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <p className="eyebrow">Legal research and drafting practice</p>
            <h1 className="h-serif mt-4 text-4xl leading-tight text-white sm:text-5xl">
              Legal work, researched and drafted with rigour.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-navy-200">
              Research papers, moot court memorials, dissertations, books and precise legal
              drafting. Submit your brief, track progress, message directly and pay online,
              all in one place.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-gold px-6 py-3 text-base">
                Submit a request <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/services"
                className="btn border border-navy-600 px-6 py-3 text-base text-white hover:border-navy-400 hover:bg-navy-900"
              >
                Browse services
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-navy-300">
              <span className="flex items-center gap-2">
                <ShieldIcon className="h-4 w-4 text-gold-500" /> Confidential by default
              </span>
              <span className="flex items-center gap-2">
                <ClockIcon className="h-4 w-4 text-gold-500" /> Deadline driven
              </span>
              <span className="flex items-center gap-2">
                <BanknoteIcon className="h-4 w-4 text-gold-500" /> Secure online payment
              </span>
            </div>
          </div>
          <div className="relative hidden lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-desk.jpg"
              alt="A legal study desk with law books and scales of justice"
              className="w-full rounded-lg border border-navy-700/60 shadow-lift"
            />
            <div className="absolute -bottom-6 -left-6 hidden rounded-lg border border-navy-100 bg-white p-5 shadow-lift xl:block">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                  <ShieldIcon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-navy-950">Every request is tracked</div>
                  <div className="text-xs text-navy-500">From submission to delivery</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="container-page py-20">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">What we do</p>
            <h2 className="section-title mt-3">Services for scholars and practitioners</h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
          >
            All services <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, i) => {
            const Icon = serviceIcons[i % serviceIcons.length];
            return (
              <Link
                key={service.id}
                href="/dashboard/new"
                className="card card-pad group transition-shadow hover:shadow-lift"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-md bg-navy-900 text-gold-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="h-serif mt-5 text-lg group-hover:text-navy-800">
                  {service.name}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-navy-600">
                  {service.description}
                </p>
                <div className="mt-4 text-sm font-semibold text-navy-950">
                  {service.base_price_cents ? (
                    <>
                      From {formatINR(service.base_price_cents)}{' '}
                      <span className="font-normal text-navy-400">(final quote per brief)</span>
                    </>
                  ) : (
                    <span className="font-normal text-navy-400">Custom quote per brief</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-navy-100 bg-white">
        <div className="container-page py-20">
          <div className="mb-12 text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="section-title mt-3">From brief to delivery in four steps</h2>
          </div>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <div key={step.title} className="relative">
                <div className="flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 font-serif text-lg font-bold text-navy-950">
                    {i + 1}
                  </span>
                  <span className="hidden h-px flex-1 bg-navy-100 lg:block" />
                </div>
                <h3 className="h-serif mt-5 text-lg">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-navy-600">{step.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link href="/signup" className="btn-primary px-6 py-3">
              Start your first request
            </Link>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="container-page grid gap-12 py-20 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="eyebrow">Why LexBridge</p>
          <h2 className="section-title mt-3">A working relationship, not a black box</h2>
          <div className="prose-legal mt-6">
            <p>
              Legal work goes wrong when briefs get lost in email and drafts come back without
              context. Every LexBridge request keeps the brief, the files, the conversation and
              the invoice together, so you always know where things stand.
            </p>
            <ul>
              <li>Direct conversation with the professional working on your matter.</li>
              <li>Status updates at every stage, with email alerts when things move.</li>
              <li>Versioned files, so no draft or final copy ever disappears.</li>
              <li>Invoices and receipts in one place, payable online.</li>
            </ul>
          </div>
          <div className="mt-8">
            <Link href="/about" className="btn-outline">
              About the practice <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <div className="card card-pad">
          <div className="flex items-center gap-3 border-b border-navy-100 pb-5">
            <ChatIcon className="h-5 w-5 text-gold-600" />
            <h3 className="h-serif text-lg">A short walkthrough</h3>
          </div>
          <ol className="mt-5 space-y-5">
            {[
              'Create an account and log in.',
              'Open New request, choose a service and attach your documents.',
              'The professional confirms and starts work. You watch the status change.',
              'Message, review drafts, approve, then pay the invoice and download the final files.',
            ].map((line, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-gold-400">
                  {i + 1}
                </span>
                <span className="text-sm leading-6 text-navy-700">{line}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 border-t border-navy-100 pt-5">
            <Link href="/faq" className="text-sm font-semibold text-gold-700 hover:text-gold-600">
              Read the FAQ for details on pricing and deadlines
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy-900">
        <div className="container-page py-16 text-center">
          <h2 className="h-serif text-3xl text-white">Have a brief in mind?</h2>
          <p className="mx-auto mt-4 max-w-xl text-navy-200">
            Tell us what you need, attach your documents and set a deadline. You will hear back
            promptly with a confirmation and a plan.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn-gold px-6 py-3">
              Create an account
            </Link>
            <Link
              href="/contact"
              className="btn border border-navy-600 px-6 py-3 text-white hover:bg-navy-800"
            >
              Ask a question first
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
