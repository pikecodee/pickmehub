import crypto from 'crypto';
import { supabase, getIp } from './db.js';

function hashPass(password) {
  return crypto.createHash('sha256').update(password + '::pickmehub').digest('hex');
}

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return res.status(401).json({ error: 'Не авторизован' });

  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', m[1])
    .maybeSingle();

  if (!user) return res.status(401).json({ error: 'Не авторизован' });

  if (user.banned) {
    user.role_name = 'ЧС';
    user.color = '#ff3b3b';
  }

  if (req.method === 'GET') {
    const { data: notifications } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id);

    return res.status(200).json({
      user: {
        id: user.id,
        nickname: user.nickname,
        role: user.role,
        role_name: user.role_name,
        color: user.color,
        banned: user.banned,
        created_at: user.created_at
      },
      notifications: notifications || []
    });
  }

  if (req.method === 'PATCH') {
    const { nickname, newPassword, currentPassword } = req.body || {};

    if (!currentPassword) {
      return res.status(400).json({ error: 'Введите текущий пароль для подтверждения' });
    }
    if (hashPass(currentPassword) !== user.pass) {
      return res.status(400).json({ error: 'Неверный текущий пароль' });
    }

    const updates = {};

    if (nickname && nickname.toLowerCase() !== user.nickname) {
      if (nickname.length < 3 || nickname.length > 20) {
        return res.status(400).json({ error: 'Никнейм 3–20 символов' });
      }
      const { data: existing } = await supabase
        .from('users')
        .select('id')
        .eq('nickname', nickname.toLowerCase())
        .maybeSingle();

      if (existing) return res.status(400).json({ error: 'Никнейм уже занят' });

      updates.nickname = nickname.toLowerCase();
      updates.ip = getIp(req);
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Пароль минимум 6 символов' });
      }
      updates.pass = hashPass(newPassword);
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: 'Нет изменений' });
    }

    const { error } = await supabase.from('users').update(updates).eq('id', user.id);
    if (error) return res.status(500).json({ error: error.message });

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
