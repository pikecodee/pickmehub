export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');

  try {
    const r = await fetch('https://api.mcsrvstat.us/3/pickme.play.ski', {
      headers: { 'User-Agent': 'PickmeHub/1.0' }
    });
    if (!r.ok) return res.status(502).json({ online: false });
    const data = await r.json();
    return res.status(200).json({
      online: !!data.online,
      players: data.players || { online: 0, max: 0 },
      version: data.version || '—'
    });
  } catch {
    return res.status(500).json({ online: false });
  }
}
