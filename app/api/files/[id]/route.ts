import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import { Readable } from 'stream';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { resolveStoredPath, isImageType } from '@/lib/storage';
import type { RequestFileRow } from '@/lib/types';

/** Download endpoint. Permission checked server side on every request. */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const file = db
    .prepare(
      `SELECT f.*, r.client_id FROM request_files f JOIN requests r ON r.id = f.request_id
       WHERE f.id = ?`
    )
    .get(Number(params.id)) as (RequestFileRow & { client_id: number }) | undefined;

  if (!file) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
  if (session.role !== 'ADMIN' && file.client_id !== session.id) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  let absPath: string;
  try {
    absPath = resolveStoredPath(file.file_path);
  } catch {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
  if (!fs.existsSync(absPath)) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  const url = new URL(req.url);
  const inline = url.searchParams.get('inline') === '1' && isImageType(file.file_name);

  const stream = fs.createReadStream(absPath);
  const headers = new Headers();
  headers.set('Content-Type', inline ? file.file_type : 'application/octet-stream');
  headers.set(
    'Content-Disposition',
    inline
      ? `inline; filename="${encodeURIComponent(file.file_name)}"`
      : `attachment; filename="${encodeURIComponent(file.file_name)}"`
  );
  headers.set('Content-Length', String(file.file_size));
  headers.set('X-Content-Type-Options', 'nosniff');

  const nodeStream = stream as unknown as Readable;
  const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream;
  return new Response(webStream, { status: 200, headers });
}
