import crypto from 'crypto';
import { supabase } from './db.js';

function hashPass(password) {
  return crypto.createHash('sha256').update(password + '::pickmehub').digest('hex');
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const { nickname, password } = req.body || {};
    const lower = (nickname || '').toLowerCase();

    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('nickname', lower)
      .maybeSingle();

    if (!user) return res.status(400).json({ error: 'Неверный никнейм или пароль' });
    if (user.banned) return res.status(403).json({ error: 'Аккаунт забанен' });
    if (hashPass(password) !== user.pass) {
      return res.status(400).json({ error: 'Неверный никнейм или пароль' });
    }

    res.setHeader('Set-Cookie', `pickme_user=${user.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
    return res.status(200).json({ ok: true, nickname: user.nickname, role: user.role });
  } catch (e) {
    return res.status(500).json({ error: 'Login error: ' + (e.message || String(e)) });
  }
}
