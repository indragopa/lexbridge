import type { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';
import { MailIcon, ClockIcon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Contact',
};

export default function ContactPage() {
  return (
    <div>
      <section className="border-b border-navy-100 bg-white">
        <div className="container-page py-14">
          <p className="eyebrow">Contact</p>
          <h1 className="h-serif mt-3 text-4xl">Get in touch</h1>
          <p className="mt-4 max-w-2xl text-navy-600">
            A short message about what you need is enough. You will receive a reply, usually
            within one working day.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-10 py-14 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <div className="card card-pad">
            <div className="flex items-center gap-3">
              <MailIcon className="h-5 w-5 text-gold-600" />
              <h2 className="text-sm font-bold text-navy-950">Email</h2>
            </div>
            <a
              href="mailto:desk@lexbridge.in"
              className="mt-2 block text-sm text-navy-700 hover:underline"
            >
              desk@lexbridge.in
            </a>
          </div>
          <div className="card card-pad">
            <div className="flex items-center gap-3">
              <ClockIcon className="h-5 w-5 text-gold-600" />
              <h2 className="text-sm font-bold text-navy-950">Working hours</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-navy-700">
              Monday to Saturday, 9:00 to 19:00 IST. Messages sent outside these hours are
              answered the next working day.
            </p>
          </div>
          <div className="card card-pad bg-navy-950 border-navy-900">
            <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-gold-500">
              Existing clients
            </h2>
            <p className="mt-3 text-sm leading-6 text-navy-200">
              For anything related to an open request, please use the message thread inside that
              request, so the context stays together.
            </p>
          </div>
        </div>
        <ContactForm />
      </section>
    </div>
  );
}
