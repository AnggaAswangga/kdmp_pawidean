// POST /api/admin/login
// Hybrid Admin Auth:
// 1) Jika Supabase env aktif & user cocok di Supabase Auth + public.users (super_admin/unit_admin & is_active),
//    langsung terbitkan HttpOnly Cookie + accessToken Supabase.
// 2) Jika Supabase belum dikonfigurasi (atau cocok dengan ADMIN_EMAIL & ADMIN_PASSWORD di Environment Variables),
//    langsung terbitkan HttpOnly Cookie aman agar /admin siap pakai tanpa wajib setup manual Supabase.
const {
  getAdminConfig,
  getSupabasePublicConfig,
  setAdminCookie,
  verifyEnvCredentials
} = require('../_lib/admin-auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan POST.' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (_) {
    return res.status(400).json({ ok: false, error: 'Format payload JSON tidak valid.' });
  }

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email admin dan kata sandi wajib diisi.' });
  }

  const sb = getSupabasePublicConfig();

  // Jalur 1: Cek Supabase Auth jika env Supabase aktif
  if (sb.configured) {
    try {
      const authRes = await fetch(`${sb.url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: sb.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (authRes.ok) {
        const authData = await authRes.json();
        const accessToken = authData.access_token;
        const user = authData.user;
        if (accessToken && user && user.id) {
          const profRes = await fetch(
            `${sb.url}/rest/v1/users?id=eq.${encodeURIComponent(user.id)}&select=id,full_name,email,role,unit_id,is_active&limit=1`,
            { headers: { apikey: sb.anonKey, Authorization: `Bearer ${accessToken}` } }
          );
          const profs = profRes.ok ? await profRes.json().catch(() => []) : [];
          const profile = Array.isArray(profs) ? profs[0] : null;

          if (!profile || profile.is_active !== true || !['super_admin', 'unit_admin'].includes(profile.role)) {
            await fetch(`${sb.url}/auth/v1/logout`, {
              method: 'POST',
              headers: { apikey: sb.anonKey, Authorization: `Bearer ${accessToken}` }
            }).catch(() => {});
            return res.status(403).json({
              ok: false,
              error: 'Akses ditolak: akun ini tidak memiliki hak akses Admin KDMP'
            });
          }

          const roleLabel = profile.role === 'super_admin' ? 'Super Admin Kecamatan' : 'Admin Unit Desa Pawidean';
          const session = {
            email: profile.email || user.email,
            label: profile.full_name || user.email,
            role: profile.role,
            roleLabel,
            unitSlug: 'pawidean',
            authMode: 'supabase',
            mfaEnabled: Array.isArray(user.factors) && user.factors.some((f) => f.status === 'verified')
          };
          setAdminCookie(req, res, session);
          return res.status(200).json({
            ok: true,
            mode: 'supabase',
            session: { ...session, accessToken }
          });
        }
      }
    } catch (_) {
      // Lanjut ke validasi Hybrid Fallback env jika Supabase tidak merespons
    }
  }

  // Jalur 2: Validasi ADMIN_EMAIL & ADMIN_PASSWORD (Hybrid Fallback via HttpOnly Cookie)
  if (verifyEnvCredentials(email, password)) {
    const cfg = getAdminConfig();
    const session = {
      email: cfg.email,
      label: cfg.fullName,
      role: 'super_admin',
      roleLabel: 'Super Admin Kecamatan',
      unitSlug: 'pawidean',
      authMode: 'cookie',
      mfaEnabled: false,
      usingDefaultPassword: cfg.usingDefaultPassword
    };
    setAdminCookie(req, res, session);
    return res.status(200).json({
      ok: true,
      mode: sb.configured ? 'hybrid_cookie_supabase' : 'hybrid_fallback',
      session
    });
  }

  return res.status(401).json({
    ok: false,
    error: 'Email atau kata sandi salah. Periksa kembali akun admin Anda.'
  });
};
