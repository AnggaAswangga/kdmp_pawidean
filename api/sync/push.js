// POST /api/sync/push
// Dipanggil secara non-blocking oleh Dashboard Admin setiap Create/Update/Delete
// untuk melakukan push upsert ke Google Sheets (doPost) dengan retry & sync_logs.
const { verifySyncSecret, pushToGoogleSheets } = require('../_lib/sheets-sync');
const { readAdminSession } = require('../_lib/admin-auth');

async function verifyAdminJwt(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  const jwt = auth.slice(7).trim();
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const anon = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !anon || !jwt) return false;
  try {
    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anon, Authorization: `Bearer ${jwt}` }
    });
    if (!userRes.ok) return false;
    const user = await userRes.json();
    if (!user || !user.id) return false;
    const profRes = await fetch(`${url}/rest/v1/users?id=eq.${encodeURIComponent(user.id)}&select=role,is_active&limit=1`, {
      headers: { apikey: anon, Authorization: `Bearer ${jwt}` }
    });
    if (!profRes.ok) return false;
    const profs = await profRes.json();
    const prof = profs && profs[0];
    return Boolean(prof && prof.is_active && ['super_admin', 'unit_admin'].includes(prof.role));
  } catch (_) {
    return false;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan POST.' });
  }

  const authorized = verifySyncSecret(req) || Boolean(readAdminSession(req)) || await verifyAdminJwt(req);
  if (!authorized) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: diperlukan sesi admin (super_admin/unit_admin) atau X-Sync-Secret.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { sheetName, sheet_name, action = 'upsert', rowData, row } = body;
    const targetSheet = sheetName || sheet_name;
    const targetRow = rowData || row;

    if (!targetSheet || !targetRow) {
      return res.status(400).json({ ok: false, error: 'Parameter sheetName dan rowData wajib diisi.' });
    }

    const result = await pushToGoogleSheets(targetSheet, action, targetRow);
    return res.status(result.ok ? 200 : 202).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Gagal push ke Google Sheets' });
  }
};
