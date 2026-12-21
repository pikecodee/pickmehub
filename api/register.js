import crypto from 'crypto';
import { readDb, writeDb, getIp } from './db.js';

const SECRET = process.env.PASS_SECRET || 'change-me-in-vercel-env';

function encrypt(password) {
  const key = crypto.createHash('sha256').update(SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, Buffer.alloc(16, 0));
  return cipher.update(password, 'utf8', 'hex') + cipher.final('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { email, password } = req.body || {};
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Некорректные данные (мин. 6 символов)' });
  }

  const db = await readDb();
  const lower = email.toLowerCase();
  if (db.users.some(u => u.email.toLowerCase() === lower)) {
    return res.status(400).json({ error: 'Email уже занят' });
  }

  const isOwner = lower === 'luapika44@gmail.com';
  db.users.push({
    id: crypto.randomUUID(),
    email,
    pass: encrypt(password),
    ip: getIp(req),
    role: isOwner ? 'owner' : 'user',
    banned: false,
    created_at: new Date().toISOString()
  });
  await writeDb(db);
  return res.status(200).json({ ok: true });
}
