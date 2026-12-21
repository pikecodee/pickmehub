import crypto from 'crypto';
import { readDb } from './db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { email, password } = req.body || {};

  const db = await readDb();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: 'Неверный email или пароль' });

  const hash = crypto.scryptSync(password, user.salt, 64).toString('hex');
  if (hash !== user.hash) return res.status(400).json({ error: 'Неверный email или пароль' });

  res.setHeader('Set-Cookie', `pickme_user=${user.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
  return res.status(200).json({ ok: true, email: user.email });
}
