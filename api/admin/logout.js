// POST /api/admin/logout
// Menghapus HttpOnly Cookie `kdmp_admin_session`.
const { clearAdminCookie } = require('../_lib/admin-auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan POST.' });
  }

  clearAdminCookie(req, res);
  return res.status(200).json({ ok: true });
};
