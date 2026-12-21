import crypto from 'crypto';
import { readDb, writeDb } from './db.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { email, password } = req.body || {};
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Некорректные данные' });
  }

  const db = await readDb();
  if (db.users.some(u => u.email === email)) {
    return res.status(400).json({ error: 'Email уже занят' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');

  db.users.push({ id: crypto.randomUUID(), email, salt, hash });
  await writeDb(db);

  return res.status(200).json({ ok: true });
}
