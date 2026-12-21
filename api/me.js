import { readDb } from './db.js';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return res.status(200).json({ user: null });

  const db = await readDb();
  const user = db.users.find(u => u.id === m[1]);
  if (!user) return res.status(200).json({ user: null });
  return res.status(200).json({ user: { id: user.id, email: user.email } });
}
