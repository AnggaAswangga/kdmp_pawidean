// GET /api/admin/session
// Memverifikasi HttpOnly Cookie `kdmp_admin_session` di sisi server.
const { readAdminSession, getSupabasePublicConfig } = require('../_lib/admin-auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan GET.' });
  }

  const session = readAdminSession(req);
  const sb = getSupabasePublicConfig();

  if (!session) {
    return res.status(200).json({
      ok: true,
      authenticated: false,
      mode: sb.configured ? 'supabase' : 'hybrid_fallback',
      session: null
    });
  }

  return res.status(200).json({
    ok: true,
    authenticated: true,
    mode: sb.configured ? 'supabase' : 'hybrid_fallback',
    session
  });
};
