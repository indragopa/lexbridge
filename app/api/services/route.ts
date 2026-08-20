import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import type { Service } from '@/lib/types';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function GET(req: NextRequest) {
  const session = getSession();
  const isAdmin = session?.role === 'ADMIN';
  const rows = db
    .prepare(
      isAdmin
        ? 'SELECT * FROM services ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    )
    .all() as Service[];
  return NextResponse.json({ services: rows });
}

export async function POST(req: NextRequest) {
  const session = getSession();
  if (session?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  let body: {
    name?: string;
    slug?: string;
    description?: string;
    basePriceCents?: number | null;
    sortOrder?: number;
    isActive?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const name = (body.name || '').trim();
  if (name.length < 2) {
    return NextResponse.json({ error: 'Service name is required.' }, { status: 400 });
  }

  const slug = (body.slug || slugify(name)).trim() || slugify(name);
  const existing = db.prepare('SELECT id FROM services WHERE slug = ?').get(slug);
  if (existing) {
    return NextResponse.json(
      { error: 'A service with this name already exists.' },
      { status: 409 }
    );
  }

  const info = db
    .prepare(
      `INSERT INTO services (name, slug, description, base_price_cents, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      slug,
      (body.description || '').trim(),
      body.basePriceCents ?? null,
      body.isActive === false ? 0 : 1,
      body.sortOrder ?? 0
    );

  const service = db
    .prepare('SELECT * FROM services WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as Service;
  return NextResponse.json({ service }, { status: 201 });
}
