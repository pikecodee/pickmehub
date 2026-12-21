import crypto from 'crypto';
import { supabase } from './db.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const cookies = req.headers.cookie || '';
    const m = cookies.match(/pickme_user=([^;]+)/);
    if (!m) return res.status(401).json({ error: 'Войдите' });

    const { data: user } = await supabase
      .from('users')
      .select('id, nickname, banned')
      .eq('id', m[1])
      .maybeSingle();

    if (!user) return res.status(401).json({ error: 'Войдите' });
    if (user.banned) return res.status(403).json({ error: 'Аккаунт забанен' });

    const { roleName, roleColor } = req.body || {};
    if (!roleName || roleName.length > 24) {
      return res.status(400).json({ error: 'Название роли 1–24 символа' });
    }
    if (!roleColor) return res.status(400).json({ error: 'Укажите цвет' });

    const { error } = await supabase.from('role_requests').insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      nickname: user.nickname,
      role_name: roleName,
      role_color: roleColor,
      status: 'pending'
    });

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}
