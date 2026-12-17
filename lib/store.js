// Booking storage: Vercel Blob in production, in-memory when running locally without a token.
import { put, list, del } from '@vercel/blob';

const PREFIX = 'bookings/';
const hasBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const mem = globalThis.__nailMem || (globalThis.__nailMem = new Map());

export async function allBookings() {
  if (!hasBlob) return [...mem.values()];
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
    blobs.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const rows = await Promise.all(blobs.map(async (b) => {
    try {
      const res = await fetch(`${b.url}?v=${encodeURIComponent(b.uploadedAt)}`, { cache: 'no-store' });
      return res.ok ? await res.json() : null;
    } catch { return null; }
  }));
  return rows.filter(Boolean);
}

export async function saveBooking(b) {
  if (!hasBlob) { mem.set(b.code, b); return; }
  await put(`${PREFIX}${b.code}.json`, JSON.stringify(b), {
    access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60,
  });
}

export async function deleteBooking(code) {
  if (!hasBlob) { mem.delete(code); return; }
  const r = await list({ prefix: `${PREFIX}${code}.json` });
  if (r.blobs.length) await del(r.blobs.map((b) => b.url));
}
