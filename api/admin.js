import crypto from 'crypto';
import { supabase } from './db.js';

const OWNER_NICK = 'p1kkaa';

function randomPass() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default async function handler(req, res) {
  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return res.status(403).json({ error: 'Доступ запрещён' });

  const { data: me } = await supabase
    .from('users')
    .select('*')
    .eq('id', m[1])
    .maybeSingle();

  if (!me || !['owner', 'admin'].includes(me.role)) {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }

  if (req.method === 'GET') {
    const { data: users } = await supabase.from('users').select('*');
    const { data: notifications } = await supabase.from('notifications').select('*');
    const { data: roles } = await supabase.from('roles').select('*');
    return res.status(200).json({
      users: users || [],
      notifications: notifications || [],
      roles: roles || [],
      me
    });
  }

  if (req.method === 'POST') {
    const { action, userId, text, roleName, roleColor } = req.body || {};

    // Создание новой роли (только owner)
    if (action === 'create_role') {
      if (me.role !== 'owner') return res.status(403).json({ error: 'Только владелец может создавать роли' });
      if (!roleName || !roleColor) return res.status(400).json({ error: 'Укажите название и цвет' });
      const { error } = await supabase.from('roles').insert({
        id: crypto.randomUUID(),
        name: roleName,
        color: roleColor
      });
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }

    if (!userId) return res.status(400).json({ error: 'Не указан пользователь' });

    const { data: target } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!target) return res.status(404).json({ error: 'Пользователь не найден' });

    if (action === 'ban') {
      await supabase.from('users').update({ banned: true }).eq('id', userId);
      return res.status(200).json({ ok: true });
    }
    if (action === 'unban') {
      await supabase.from('users').update({ banned: false }).eq('id', userId);
      return res.status(200).json({ ok: true });
    }
    if (action === 'delete') {
      await supabase.from('users').delete().eq('id', userId);
      await supabase.from('notifications').delete().eq('user_id', userId);
      return res.status(200).json({ ok: true });
    }
    if (action === 'make_admin') {
      const pass = randomPass();
      await supabase.from('users').update({ role: 'admin' }).eq('id', userId);
      return res.status(200).json({ ok: true, admin_password: pass });
    }
    if (action === 'make_user') {
      await supabase.from('users').update({ role: 'user' }).eq('id', userId);
      return res.status(200).json({ ok: true });
    }
    if (action === 'notify') {
      const { error } = await supabase.from('notifications').insert({
        id: crypto.randomUUID(),
        user_id: userId,
        text,
        read: false
      });
      if (error) return res.status(500).json({ error: error.message });
      return res.status(200).json({ ok: true });
    }
    if (action === 'set_role') {
      if (!roleName || !roleColor) return res.status(400).json({ error: 'Некорректная роль' });
      await supabase.from('users').update({ role_name: roleName, color: roleColor }).eq('id', userId);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Неизвестное действие' });
  }

  res.status(405).end();
}
