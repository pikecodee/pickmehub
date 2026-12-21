import { supabase } from './db.js';

export default async function handler(req, res) {
  try {
    const cookies = req.headers.cookie || '';
    const m = cookies.match(/pickme_user=([^;]+)/);
    if (!m) return res.status(200).json({ user: null, notifications: [] });

    const { data: user } = await supabase
      .from('users')
      .select('id, nickname, role, role_name, color, banned')
      .eq('id', m[1])
      .maybeSingle();

    if (!user) return res.status(200).json({ user: null, notifications: [] });

    if (user.banned) {
      user.role_name = 'ЧС';
      user.color = '#ff3b3b';
    }

    const { data: notifications } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id);

    return res.status(200).json({ user, notifications: notifications || [] });
  } catch {
    return res.status(200).json({ user: null, notifications: [] });
  }
}
