// api/status.js
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');

  try {
    const r = await fetch('https://api.mcsrvstat.us/3/pickme.play.ski', {
      headers: { 
        'User-Agent': 'PickmeHub/1.0'  // только ASCII, без китайских символов и эмодзи
      }
    });
    // ...
  } catch (e) {
    return res.status(500).json({ online: false, error: 'fetch_failed' });
  }
}