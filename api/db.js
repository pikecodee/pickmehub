import { put, list } from '@vercel/blob';

const BLOB_NAME = 'pickmehub-db.json';

export async function readDb() {
  try {
    const { blobs } = await list({ prefix: BLOB_NAME });
    const blob = blobs.find(b => b.pathname === BLOB_NAME);
    if (!blob) return { users: [], threads: [], notifications: [] };

    const r = await fetch(blob.url, {
      headers: {
        Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}`
      },
      cache: 'no-store'
    });

    if (!r.ok) return { users: [], threads: [], notifications: [] };
    const data = await r.json();

    return {
      users: data.users || [],
      threads: data.threads || [],
      notifications: data.notifications || []
    };
  } catch {
    return { users: [], threads: [], notifications: [] };
  }
}

export async function writeDb(data) {
  const payload = JSON.stringify(data);

  for (const access of ['private', 'public']) {
    try {
      await put(BLOB_NAME, payload, {
        access,
        addRandomSuffix: false,
        contentType: 'application/json',
        token: process.env.BLOB_READ_WRITE_TOKEN
      });
      return;
    } catch (e) {
      const msg = String(e.message || e);
      // если стор не поддерживает этот access — пробуем другой
      if (
        msg.includes('access must be') ||
        msg.includes('private store') ||
        msg.includes('public access')
      ) {
        continue;
      }
      throw e;
    }
  }

  throw new Error('Vercel Blob: не удалось записать ни в private, ни в public');
}

export function getIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .toString().split(',')[0].trim();
}
