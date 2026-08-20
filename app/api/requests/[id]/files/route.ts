import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getRequestForUser, getSession } from '@/lib/auth';
import { notifyAdmins, notifyClient } from '@/lib/notify';
import { emitToRequest } from '@/lib/realtime';
import { getBaseUrl } from '@/lib/urls';
import {
  isAllowedExtension,
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_SIZE,
  saveUpload,
} from '@/lib/storage';
import type { RequestFileRow } from '@/lib/types';

export async function GET(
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
  const files = db
    .prepare(
      `SELECT f.*, u.name AS uploaded_by_name
       FROM request_files f JOIN users u ON u.id = f.uploaded_by_id
       WHERE f.request_id = ? ORDER BY f.created_at ASC, f.id ASC`
    )
    .all(id) as (RequestFileRow & { uploaded_by_name: string })[];
  return NextResponse.json({ files });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const id = Number(params.id);
  const request = getRequestForUser(id, session);
  if (!request) {
    return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const files = form.getAll('files') as unknown as File[];
  if (files.length === 0) {
    return NextResponse.json({ error: 'No files were uploaded.' }, { status: 400 });
  }
  if (files.length > MAX_FILES_PER_UPLOAD) {
    return NextResponse.json(
      { error: `You can upload at most ${MAX_FILES_PER_UPLOAD} files at once.` },
      { status: 400 }
    );
  }
  for (const file of files) {
    if (!isAllowedExtension(file.name)) {
      return NextResponse.json(
        { error: `"${file.name}" is not an allowed file type. Please use PDF, DOCX or images.` },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `"${file.name}" is larger than the 20 MB limit.` },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const base = getBaseUrl(req);
  const saved: RequestFileRow[] = [];
  const versionCount = db.prepare(
    'SELECT COUNT(*) AS n FROM request_files WHERE request_id = ? AND file_name = ?'
  );

  for (const file of files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const relPath = saveUpload(buffer, file.name);
    const version =
      1 +
      (
        versionCount.get(id, file.name) as { n: number }
      ).n;
    db.prepare(
      `INSERT INTO request_files (request_id, uploaded_by_id, uploaded_by_role, file_path, file_name, file_type, file_size, version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      session.id,
      session.role,
      relPath,
      file.name,
      file.type || 'application/octet-stream',
      file.size,
      version,
      now
    );
  }

  const after = db
    .prepare(
      `SELECT f.*, u.name AS uploaded_by_name
       FROM request_files f JOIN users u ON u.id = f.uploaded_by_id
       WHERE f.request_id = ? ORDER BY f.created_at DESC, f.id DESC LIMIT ?`
    )
    .all(id, files.length) as (RequestFileRow & { uploaded_by_name: string })[];
  saved.push(...after);

  const names = files.map((f) => f.name).join(', ');
  const message = `${session.name} uploaded ${files.length === 1 ? 'a file' : 'files'} (${names}) to "${request.title}".`;

  if (session.role === 'CLIENT') {
    notifyAdmins('FILE_UPLOADED', message, {
      requestId: id,
      email: true,
      subject: `New file on "${request.title}"`,
      emailHtml: `<p>${message}</p><p><a href="${base}/admin/requests/${id}" style="color:#b8903f;font-weight:600;">Open this request</a></p>`,
    });
  } else {
    notifyClient(request.client_id, 'FILE_UPLOADED', message, {
      requestId: id,
      email: true,
      subject: `New file on "${request.title}"`,
      emailHtml: `<p>${message}</p><p><a href="${base}/dashboard/requests/${id}" style="color:#b8903f;font-weight:600;">View your request</a></p>`,
    });
  }

  emitToRequest(id, 'files:updated', { requestId: id });
  return NextResponse.json({ files: saved }, { status: 201 });
}
