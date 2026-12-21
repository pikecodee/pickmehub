import crypto from 'crypto';
import { readDb, writeDb, getIp } from './db.js';

const OWNER_NICK = 'luapika44@gmail.com';

function hashPass(password) {
  return crypto.createHash('sha256').update(password + '::pickmehub').digest('hex');
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { nickname, password } = req.body || {};
    if (!nickname || nickname.length < 3 || nickname.length > 20) {
      return res.status(400).json({ error: 'Никнейм 3–20 символов' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Пароль минимум 6 символов' });
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return res.status(500).json({ error: 'Не настроен BLOB_READ_WRITE_TOKEN в Vercel' });
    }

    const db = await readDb();
    const lower = nickname.toLowerCase();

    if (db.users.some(u => (u.nickname || u.email || '').toLowerCase() === lower)) {
      return res.status(400).json({ error: 'Никнейм уже занят' });
    }

    const isOwner = lower === OWNER_NICK;

    db.users.push({
      id: crypto.randomUUID(),
      nickname,
      email: isOwner ? OWNER_NICK : null,
      pass: hashPass(password),
      ip: getIp(req),
      role: isOwner ? 'owner' : 'user',
      banned: false,
      created_at: new Date().toISOString()
    });

    await writeDb(db);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Register error: ' + (e.message || String(e)) });
  }
}
