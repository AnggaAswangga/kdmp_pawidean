// POST /api/sync/sheets-webhook
// Menerima webhook real-time dari Google Apps Script (onEdit/onChange/manual push),
// memverifikasi X-Sync-Secret, mencegah infinite loop, lalu upsert ke Supabase.
const { verifySyncSecret, processSheetsWebhook } = require('../_lib/sheets-sync');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan POST.' });
  }
  if (!verifySyncSecret(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: header X-Sync-Secret tidak valid.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});

    // Mendukung 1 baris (event real-time) maupun batch rows (menu "Push Semua ke Website")
    if (Array.isArray(body.rows)) {
      const results = [];
      for (const row of body.rows) {
        const r = await processSheetsWebhook({
          sheet_name: body.sheet_name || body.sheetName,
          action: body.action || 'upsert',
          sync_source: body.sync_source || row.sync_source || 'sheets',
          row
        });
        results.push(r.payload);
      }
      return res.status(200).json({ ok: true, count: results.length, results });
    }

    const outcome = await processSheetsWebhook(body);
    return res.status(outcome.statusCode).json(outcome.payload);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Internal Server Error' });
  }
};
