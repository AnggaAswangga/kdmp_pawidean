// GET /api/public/catalog?slug=pawidean
// Endpoint Publik Berbasis Vercel Edge CDN Cache (High Concurrency 1.000+ user bersamaan).
// Melayani data publik (units, products, unit_services, partnerships, posts, traceability_batches)
// dari Edge CDN tanpa membebani Supabase atau Google Sheets secara berulang.
const { supabaseServiceFetch } = require('../_lib/sheets-sync');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan GET.' });
  }

  // Edge CDN Caching: 60s fresh di CDN, 300s stale-while-revalidate (tanpa query ulang DB)
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');

  const slug = String((req.query && req.query.slug) || 'pawidean').replace(/[^a-z0-9-_]/gi, '');

  try {
    const units = await supabaseServiceFetch(`units?slug=eq.${encodeURIComponent(slug)}&is_active=eq.true&select=*&limit=1`);
    const unit = units && units[0];
    if (!unit) {
      return res.status(404).json({ ok: false, error: 'Unit tidak ditemukan.' });
    }

    const [docs, banks, officers, services, partnerships, products, batches, posts] = await Promise.all([
      supabaseServiceFetch(`unit_documents?unit_id=eq.${unit.id}&is_current=eq.true&order=created_at.desc`).catch(() => []),
      supabaseServiceFetch(`unit_bank_accounts?unit_id=eq.${unit.id}&is_active=eq.true&order=is_primary.desc,created_at.asc`).catch(() => []),
      supabaseServiceFetch(`unit_officers?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc`).catch(() => []),
      supabaseServiceFetch(`unit_services?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc,created_at.asc`).catch(() => []),
      supabaseServiceFetch(`partnerships?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc,created_at.asc`).catch(() => []),
      supabaseServiceFetch(`products?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc,created_at.desc`).catch(() => []),
      supabaseServiceFetch(`traceability_batches?unit_id=eq.${unit.id}&status=eq.verified&order=harvest_or_prod_date.desc`).catch(() => []),
      supabaseServiceFetch('posts?is_published=eq.true&order=published_at.desc&limit=50').catch(() => [])
    ]);

    return res.status(200).json({
      ok: true,
      cached_at: new Date().toISOString(),
      source: 'supabase_edge_cdn',
      data: { unit, docs, banks, officers, services, partnerships, products, batches, posts }
    });
  } catch (err) {
    return res.status(503).json({
      ok: false,
      error: err && err.message ? err.message : 'Supabase belum dikonfigurasi pada server.'
    });
  }
};
