import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads'));

export const ALLOWED_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.rtf',
  '.odt',
  '.md',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
];

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB per file
export const MAX_FILES_PER_UPLOAD = 10;

export function isAllowedExtension(name: string): boolean {
  return ALLOWED_EXTENSIONS.includes(path.extname(name).toLowerCase());
}

export function isImageType(name: string): boolean {
  return ['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(
    path.extname(name).toLowerCase()
  );
}

/**
 * Persists an upload under the uploads directory and returns the relative
 * path to store in the database. The storage location is abstracted here so
 * an S3 compatible adapter can replace the local disk later.
 */
export function saveUpload(buffer: Buffer, originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  const storedName = `${crypto.randomUUID()}${ext}`;
  const month = new Date().toISOString().slice(0, 7); // yyyy-mm
  const dir = path.join(UPLOAD_DIR, month);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, storedName), buffer);
  return path.posix.join(month, storedName);
}

/** Resolves a stored relative path and guards against traversal. */
export function resolveStoredPath(relativePath: string): string {
  const resolved = path.resolve(UPLOAD_DIR, relativePath);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolved;
}

export function deleteStoredFile(relativePath: string): void {
  try {
    fs.unlinkSync(resolveStoredPath(relativePath));
  } catch {
    // Missing files are not fatal.
  }
}
