import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getRequestForUser, getSession } from '@/lib/auth';

/** Marks all messages in the request from the other party as read. */
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const id = Number(params.id);
  if (!getRequestForUser(id, session)) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE messages SET read_at = ? WHERE request_id = ? AND sender_id != ? AND read_at IS NULL`
  ).run(now, id, session.id);
  return NextResponse.json({ ok: true });
}
