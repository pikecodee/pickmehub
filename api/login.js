import crypto from 'crypto';
import { readDb } from './db.js';

const SECRET = process.env.PASS_SECRET || 'change-me-in-vercel-env';

function encrypt(password) {
  const key = crypto.createHash('sha256').update(SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, Buffer.alloc(16, 0));
  return cipher.update(password, 'utf8', 'hex') + cipher.final('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { nickname, password } = req.body || {};

  const db = await readDb();
  const user = db.users.find(u =>
    (u.nickname || u.email || '').toLowerCase() === (nickname || '').toLowerCase()
  );

  if (!user) return res.status(400).json({ error: 'Неверный никнейм или пароль' });
  if (user.banned) return res.status(403).json({ error: 'Ваш аккаунт забанен' });
  if (encrypt(password) !== user.pass) {
    return res.status(400).json({ error: 'Неверный никнейм или пароль' });
  }

  res.setHeader('Set-Cookie', `pickme_user=${user.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
  return res.status(200).json({ ok: true, nickname: user.nickname, role: user.role });
}
