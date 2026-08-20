import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { Readable } from 'stream';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { resolveStoredPath, isImageType } from '@/lib/storage';
import type { MessageRow } from '@/lib/types';

/** Download endpoint for files attached to chat messages. */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const message = db
    .prepare(
      `SELECT m.*, r.client_id FROM messages m JOIN requests r ON r.id = m.request_id
       WHERE m.id = ?`
    )
    .get(Number(params.id)) as (MessageRow & { client_id: number }) | undefined;

  if (!message || !message.attachment_path) {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
  }
  if (session.role !== 'ADMIN' && message.client_id !== session.id) {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
  }

  let absPath: string;
  try {
    absPath = resolveStoredPath(message.attachment_path);
  } catch {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
  }
  if (!fs.existsSync(absPath)) {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 });
  }

  const url = new URL(req.url);
  const name = message.attachment_name || 'attachment';
  const inline = url.searchParams.get('inline') === '1' && isImageType(name);
  const stat = fs.statSync(absPath);

  const stream = fs.createReadStream(absPath);
  const headers = new Headers();
  headers.set('Content-Type', inline ? 'image/*' : 'application/octet-stream');
  headers.set(
    'Content-Disposition',
    inline
      ? `inline; filename="${encodeURIComponent(name)}"`
      : `attachment; filename="${encodeURIComponent(name)}"`
  );
  headers.set('Content-Length', String(stat.size));
  headers.set('X-Content-Type-Options', 'nosniff');

  const nodeStream = stream as unknown as Readable;
  const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream;
  return new Response(webStream, { status: 200, headers });
}
