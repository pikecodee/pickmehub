import crypto from 'crypto';
import { readDb, writeDb } from './db.js';

const OWNER_NICK = 'luapika44@gmail.com'; // владелец определяется по этому нику

function randomPass() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function decrypt(hex) {
  const SECRET = process.env.PASS_SECRET || 'change-me-in-vercel-env';
  const key = crypto.createHash('sha256').update(SECRET).digest();
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.alloc(16, 0));
  return decipher.update(hex, 'hex', 'utf8') + decipher.final('utf8');
}

async function getCurrentUser(req) {
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return null;
  const db = await readDb();
  return db.users.find(u => u.id === m[1]) || null;
}

export default async function handler(req, res) {
  const me = await getCurrentUser(req);
  if (!me || me.role !== 'owner') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }

  const db = await readDb();

  if (req.method === 'GET') {
    return res.status(200).json({
      users: db.users.map(u => ({
        id: u.id,
        nickname: u.nickname || u.email,
        ip: u.ip,
        role: u.role,
        banned: u.banned,
        pass: u.pass ? decrypt(u.pass) : '—',
        created_at: u.created_at
      })),
      notifications: db.notifications
    });
  }

  if (req.method === 'POST') {
    const { action, userId, text } = req.body || {};
    const target = db.users.find(u => u.id === userId);
    if (!target) return res.status(404).json({ error: 'Пользователь не найден' });

    if (action === 'ban') { target.banned = true; await writeDb(db); return res.status(200).json({ ok: true }); }
    if (action === 'unban') { target.banned = false; await writeDb(db); return res.status(200).json({ ok: true }); }
    if (action === 'delete') {
      db.users = db.users.filter(u => u.id !== userId);
      db.notifications = db.notifications.filter(n => n.userId !== userId);
      await writeDb(db);
      return res.status(200).json({ ok: true });
    }
    if (action === 'make_admin') {
      const pass = randomPass();
      target.role = 'admin';
      target.admin_password = pass;
      await writeDb(db);
      return res.status(200).json({ ok: true, admin_password: pass });
    }
    if (action === 'make_user') {
      target.role = 'user';
      await writeDb(db);
      return res.status(200).json({ ok: true });
    }
    if (action === 'notify') {
      db.notifications.push({
        id: crypto.randomUUID(),
        userId,
        from: OWNER_NICK,
        text,
        read: false,
        created_at: new Date().toISOString()
      });
      await writeDb(db);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'Неизвестное действие' });
  }

  res.status(405).end();
}
