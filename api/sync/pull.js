// GET /api/sync/pull
// Mengambil snapshot terbaru dari Supabase untuk menu Google Sheets "Pull dari Website"
// dan fallback trigger berkala setiap 10 menit.
const { verifySyncSecret, pullSnapshotForSheets, writeSyncLog } = require('../_lib/sheets-sync');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan GET.' });
  }
  if (!verifySyncSecret(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: header X-Sync-Secret tidak valid.' });
  }

  try {
    const sheet = req.query && req.query.sheet ? String(req.query.sheet) : undefined;
    const data = await pullSnapshotForSheets(sheet);
    await writeSyncLog({
      direction: 'scheduled_pull',
      sheet_name: sheet || 'all_tabs',
      action: 'pull',
      sync_source: 'sheets',
      status: 'success',
      http_status: 200
    });
    return res.status(200).json({ ok: true, pulled_at: new Date().toISOString(), data });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Gagal pull data dari Supabase' });
  }
};
