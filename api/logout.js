export default function handler(req, res) {
  res.setHeader('Set-Cookie', 'pickme_user=; Path=/; Max-Age=0');
  res.status(200).json({ ok: true });
}
