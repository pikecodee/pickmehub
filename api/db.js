import { put, list } from '@vercel/blob';

const BLOB_NAME = 'pickmehub-db.json';

export async function readDb() {
  const { blobs } = await list({ prefix: BLOB_NAME });
  const blob = blobs.find(b => b.pathname === BLOB_NAME);
  if (!blob) return { users: [], threads: [] };
  const r = await fetch(blob.url + '?t=' + Date.now());
  return await r.json();
}

export async function writeDb(data) {
  await put(BLOB_NAME, JSON.stringify(data), {
    access: 'public',
    addRandomSuffix: false,
    contentType: 'application/json'
  });
}
