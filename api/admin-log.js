import crypto from 'crypto';
import { supabase } from './db.js';

export async function logAction(adminNick, action, target, details) {
  await supabase.from('admin_logs').insert({
    id: crypto.randomUUID(),
    admin_nick: adminNick,
    action,
    target: target || null,
    details: details || null
  });
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();

  const cookies = req.headers.cookie || '';
  const m = cookies.match(/pickme_user=([^;]+)/);
  if (!m) return res.status(403).json({ error: 'Доступ запрещён' });

  const { data: me } = await supabase
    .from('users')
    .select('role')
    .eq('id', m[1])
    .maybeSingle();

  if (!me || !['owner', 'admin'].includes(me.role)) {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('admin_logs')
    .select('*')
    .gte('created_at', sevenDaysAgo)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json(data || []);
}
