import crypto from 'crypto';
import { supabase } from './db.js';

const COOLDOWN_MS = 10 * 60 * 1000; // 10 минут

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
      .select('id, nickname, role, banned, last_thread_at')
      .eq('id', m[1])
      .maybeSingle();

    if (!user) return res.status(401).json({ error: 'Войдите' });
    if (user.banned) return res.status(403).json({ error: 'Аккаунт забанен' });

    const { title, body } = req.body || {};
    if (!title || !body) return res.status(400).json({ error: 'Заполните поля' });

    // Лимит 10 минут
    if (user.last_thread_at) {
      const elapsed = Date.now() - new Date(user.last_thread_at).getTime();
      if (elapsed < COOLDOWN_MS) {
        const wait = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
        const mins = Math.floor(wait / 60);
        const secs = wait % 60;
        return res.status(429).json({
          error: `Лимит: подождите ${mins} мин ${secs} сек`,
          next_allowed_at: new Date(new Date(user.last_thread_at).getTime() + COOLDOWN_MS).toISOString()
        });
      }
    }

    const { error } = await supabase.from('threads').insert({
      id: crypto.randomUUID(),
      title,
      body,
      nickname: user.nickname
    });

    if (error) return res.status(500).json({ error: 'DB error: ' + error.message });

    await supabase.from('users').update({ last_thread_at: new Date().toISOString() }).eq('id', user.id);

    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const cookies = req.headers.cookie || '';
    const m = cookies.match(/pickme_user=([^;]+)/);
    if (!m) return res.status(401).json({ error: 'Войдите' });

    const { data: user } = await supabase
      .from('users')
      .select('id, role, banned')
      .eq('id', m[1])
      .maybeSingle();

    if (!user) return res.status(401).json({ error: 'Войдите' });
    if (user.banned) return res.status(403).json({ error: 'Аккаунт забанен' });
    if (!['owner', 'admin'].includes(user.role)) {
      return res.status(403).json({ error: 'Нет прав на удаление тем' });
    }

    const { threadId } = req.body || {};
    if (!threadId) return res.status(400).json({ error: 'Не указан ID темы' });

    const { error } = await supabase.from('threads').delete().eq('id', threadId);
    if (error) return res.status(500).json({ error: error.message });

    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
