import { put, list, get } from '@vercel/blob';

const BLOB_NAME = 'pickmehub-db.json';

export async function readDb() {
  try {
    const { blobs } = await list({ prefix: BLOB_NAME });
    const blob = blobs.find(b => b.pathname === BLOB_NAME);
    if (!blob) return { users: [], threads: [], notifications: [] };

    // Private store: читаем через get() с access: 'private'
    const result = await get(BLOB_NAME, { access: 'private' });
    if (!result || !result.stream) return { users: [], threads: [], notifications: [] };
    
    const text = await new Response(result.stream).text();
    const data = JSON.parse(text);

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
  await put(BLOB_NAME, JSON.stringify(data), {
    access: 'private',   // жёстко private, не менять
    addRandomSuffix: false,
    contentType: 'application/json',
    token: process.env.BLOB_READ_WRITE_TOKEN
  });
}

export function getIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .toString().split(',')[0].trim();
}
