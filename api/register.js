import crypto from 'crypto';
import { supabase, getIp } from './db.js';

const OWNER_NICK = 'p1kkaa';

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

    const lower = nickname.toLowerCase();
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('nickname', lower)
      .maybeSingle();

    if (existing) return res.status(400).json({ error: 'Никнейм уже занят' });

    const isOwner = lower === OWNER_NICK;

    const { error } = await supabase.from('users').insert({
      id: crypto.randomUUID(),
      nickname: lower,
      pass: hashPass(password),
      ip: getIp(req),
      role: isOwner ? 'owner' : 'user',
      role_name: isOwner ? 'Владелец' : 'Пикмуша',
      color: isOwner ? '#ffd700' : '#ff69b4',
      banned: false
    });

    if (error) return res.status(500).json({ error: 'DB error: ' + error.message });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Register error: ' + (e.message || String(e)) });
  }
}
