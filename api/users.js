import { supabase } from './db.js';

export default async function handler(req, res) {
  const { data, error } = await supabase
    .from('users')
    .select('id, nickname, role, role_name, color, banned, created_at')
    .order('created_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });

  const list = (data || []).map(u => {
    if (u.banned) {
      return { ...u, role_name: 'ЧС', color: '#ff3b3b' };
    }
    return u;
  });

  return res.status(200).json(list);
}
