import type { Metadata } from 'next';
import db from '@/lib/db';
import type { Service } from '@/lib/types';
import ServiceEditor from '@/components/ServiceEditor';

export const metadata: Metadata = { title: 'Service catalog' };
export const dynamic = 'force-dynamic';

export default function AdminServicesPage() {
  const services = db
    .prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC')
    .all() as Service[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h-serif text-3xl">Service catalog</h1>
        <p className="mt-2 max-w-2xl text-navy-600">
          The catalog drives the public site and the request form. Add a service here and it
          becomes selectable everywhere, with no redesign needed.
        </p>
      </div>
      <ServiceEditor services={services} />
    </div>
  );
}
