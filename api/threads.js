import crypto from 'crypto';
import { supabase } from './db.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const { data } = await supabase
      .from('threads')
      .select('*')
      .order('created_at', { ascending: false });
    return res.status(200).json(data || []);
  }

  if (req.method === 'POST') {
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

    const { title, body } = req.body || {};
    if (!title || !body) return res.status(400).json({ error: 'Заполните поля' });

    const { error } = await supabase.from('threads').insert({
      id: crypto.randomUUID(),
      title,
      body,
      nickname: user.nickname
    });

    if (error) return res.status(500).json({ error: 'DB error: ' + error.message });
    return res.status(200).json({ ok: true });
  }

  res.status(405).end();
}
