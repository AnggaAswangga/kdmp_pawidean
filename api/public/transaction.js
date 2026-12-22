// POST /api/public/transaction
// Rute penulisan dinamis (checkout pesanan & formulir inquiry/RFQ) melalui server
// yang memanfaatkan Supabase PostgREST / Supavisor Connection Pooler agar tahan lonjakan trafik.
const { supabaseServiceFetch } = require('../_lib/sheets-sync');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed. Gunakan POST.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const type = String(body.type || '').trim();
    const units = await supabaseServiceFetch('units?slug=eq.pawidean&select=id&limit=1');
    const unitId = units && units[0] ? units[0].id : null;

    if (type === 'inquiry') {
      const p = body.payload || {};
      if (!p.sender_name || !p.message) {
        return res.status(400).json({ ok: false, error: 'Nama pengirim dan pesan wajib diisi.' });
      }
      await supabaseServiceFetch('inquiries', 'POST', [{
        unit_id: p.unit_id || unitId,
        topic: p.topic || 'pendaftaran_anggota',
        is_export_rfq: Boolean(p.is_export_rfq),
        sender_name: String(p.sender_name).slice(0, 140),
        sender_phone: p.sender_phone ? String(p.sender_phone).slice(0, 40) : null,
        company_name: p.company_name ? String(p.company_name).slice(0, 140) : null,
        product_interest: p.product_interest ? String(p.product_interest).slice(0, 140) : null,
        estimated_volume: p.estimated_volume ? String(p.estimated_volume).slice(0, 100) : null,
        message: String(p.message).slice(0, 2000)
      }], { Prefer: 'return=minimal' });
      return res.status(201).json({ ok: true, pooler: 'supavisor_rest' });
    }

    if (type === 'order') {
      const order = body.order || {};
      const items = Array.isArray(body.items) ? body.items : [];
      if (!unitId || !order.order_code || !order.customer_name) {
        return res.status(400).json({ ok: false, error: 'Data pesanan tidak lengkap.' });
      }
      const created = await supabaseServiceFetch('orders', 'POST', [{
        order_code: String(order.order_code).slice(0, 64),
        unit_id: order.unit_id || unitId,
        customer_name: String(order.customer_name).slice(0, 140),
        customer_phone: String(order.customer_phone || '-').slice(0, 40),
        destination_city: String(order.destination_city || 'Indramayu').slice(0, 120),
        needs_wood_crate: Boolean(order.needs_wood_crate),
        subtotal_amount: Math.max(0, Number(order.subtotal_amount || 0)),
        shipping_fee: Math.max(0, Number(order.shipping_fee || 0)),
        packing_fee: Math.max(0, Number(order.packing_fee || 0)),
        total_amount: Math.max(0, Number(order.total_amount || 0)),
        payment_scheme: 'full',
        order_status: 'pending_payment',
        sync_source: 'admin'
      }], { Prefer: 'return=representation' });

      const orderRow = created && created[0];
      if (orderRow && items.length) {
        const validItems = items.filter((it) => /^[0-9a-f-]{36}$/i.test(String(it.product_id || '')));
        if (validItems.length) {
          await supabaseServiceFetch('order_items', 'POST', validItems.map((it) => ({
            order_id: orderRow.id,
            product_id: it.product_id,
            product_name_snapshot: it.product_name_snapshot,
            unit_snapshot: it.unit_snapshot,
            unit_price_snapshot: Number(it.unit_price_snapshot || 0),
            quantity: Math.max(1, Number(it.quantity || 1))
          })), { Prefer: 'return=minimal' });
        }
        await supabaseServiceFetch('payments', 'POST', [{
          order_id: orderRow.id,
          unit_id: orderRow.unit_id,
          stage: 'full',
          method: 'qris_unit',
          amount: Number(orderRow.total_amount || 0),
          status: 'pending'
        }], { Prefer: 'return=minimal' });
      }
      return res.status(201).json({ ok: true, order_id: orderRow ? orderRow.id : null, pooler: 'supavisor_rest' });
    }

    return res.status(400).json({ ok: false, error: 'Tipe transaksi harus inquiry atau order.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Transaksi gagal diproses.' });
  }
};
