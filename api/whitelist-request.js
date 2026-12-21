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

    const { gameNick } = req.body || {};
    if (!gameNick || gameNick.length < 3 || gameNick.length > 20) {
      return res.status(400).json({ error: 'Игровой ник 3–20 символов' });
    }

    const { data: existing } = await supabase
      .from('whitelist_requests')
      .select('id, status')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .maybeSingle();

    if (existing) {
      return res.status(400).json({ error: 'У вас уже есть активная заявка' });
    }

    const { error } = await supabase.from('whitelist_requests').insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      nickname: gameNick,
      status: 'pending'
    });

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message || String(e) });
  }
}
