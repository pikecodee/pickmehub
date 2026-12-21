import crypto from 'crypto';
import { readDb, writeDb } from './db.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const db = await readDb();
    return res.status(200).json(db.threads.slice().reverse());
  }

  if (req.method === 'POST') {
    const cookies = req.headers.cookie || '';
    const m = cookies.match(/pickme_user=([^;]+)/);
    if (!m) return res.status(401).json({ error: 'Войдите' });

    const db = await readDb();
    const user = db.users.find(u => u.id === m[1]);
    if (!user) return res.status(401).json({ error: 'Войдите' });

    const { title, body } = req.body || {};
    if (!title || !body) return res.status(400).json({ error: 'Заполните поля' });

    db.threads.push({
      id: crypto.randomUUID(),
      title, body,
      email: user.email,
      created_at: new Date().toISOString()
    });
    await writeDb(db);
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
