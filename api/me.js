import { readDb } from './db.js';

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return res.status(200).json({ user: null, notifications: [] });

  const db = await readDb();
  const user = db.users.find(u => u.id === m[1]);
  if (!user) return res.status(200).json({ user: null, notifications: [] });

  const notifs = db.notifications.filter(n => n.userId === user.id);
  return res.status(200).json({
    user: {
      id: user.id,
      nickname: user.nickname || user.email,
      role: user.role,
      banned: user.banned
    },
    notifications: notifs
  });
}
