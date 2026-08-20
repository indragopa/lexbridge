import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import type { Service } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (session?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const id = Number(params.id);
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as
    | Service
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: 'Service not found.' }, { status: 404 });
  }

  let body: {
    name?: string;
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

  const name = body.name !== undefined ? (body.name || '').trim() : existing.name;
  if (name.length < 2) {
    return NextResponse.json({ error: 'Service name is required.' }, { status: 400 });
  }

  db.prepare(
    `UPDATE services SET name = ?, description = ?, base_price_cents = ?,
     is_active = ?, sort_order = ? WHERE id = ?`
  ).run(
    name,
    body.description !== undefined ? (body.description || '').trim() : existing.description,
    body.basePriceCents !== undefined ? body.basePriceCents : existing.base_price_cents,
    body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.is_active,
    body.sortOrder !== undefined ? body.sortOrder : existing.sort_order,
    id
  );

  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as Service;
  return NextResponse.json({ service });
}
