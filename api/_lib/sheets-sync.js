// ============================================================================
// Server-Side 2-Way Google Sheets <-> Supabase Sync Helper (Vercel Runtime)
// Zero external deps, constant-time secret verification, retry with backoff,
// anti infinite-loop (updated_at + sync_source), and sync_logs audit trail.
// ============================================================================
const crypto = require('crypto');

const SHEET_TO_TABLE = {
  catalog_items: 'products',
  services: 'unit_services',
  partnerships: 'partnerships',
  members: 'members',
  orders: 'orders'
};

const VALID_PRODUCT_CATEGORIES = new Set(['bibit', 'buah', 'olahan', 'sembako', 'pupuk_saprotan', 'apotek']);
const VALID_PARTNER_CATEGORIES = new Set(['B2B', 'Ekspor', 'Pemasok', 'Komunitas']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return { url, serviceKey };
}

function verifySyncSecret(req) {
  const expected = process.env.SHEETS_SYNC_SECRET || '';
  if (!expected) return false;
  const provided =
    req.headers['x-sync-secret'] ||
    req.headers['X-Sync-Secret'] ||
    (req.query && req.query.secret) ||
    '';
  if (!provided || typeof provided !== 'string') return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function supabaseServiceFetch(path, method = 'GET', body, extraHeaders = {}) {
  const { url, serviceKey } = getSupabaseEnv();
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment.');
  }
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...extraHeaders
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : [];
}

async function getDefaultUnitId() {
  const rows = await supabaseServiceFetch('units?slug=eq.pawidean&select=id&limit=1');
  if (rows && rows[0] && rows[0].id) return rows[0].id;
  const anyRows = await supabaseServiceFetch('units?select=id&limit=1');
  return anyRows && anyRows[0] ? anyRows[0].id : null;
}

async function writeSyncLog(entry) {
  try {
    await supabaseServiceFetch('sync_logs', 'POST', [{
      unit_id: entry.unit_id || null,
      direction: entry.direction,
      sheet_name: entry.sheet_name,
      record_id: entry.record_id ? String(entry.record_id) : null,
      action: entry.action,
      sync_source: entry.sync_source || 'admin',
      status: entry.status || 'success',
      retry_count: entry.retry_count || 0,
      http_status: entry.http_status || null,
      payload: entry.payload || null,
      error_message: entry.error_message || null
    }], { Prefer: 'return=minimal' });
  } catch (_) {
    // Non-fatal: jangan sampai kegagalan logging memblokir respon utama
  }
}

function toBool(v, fallback = true) {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const s = String(v ?? '').trim().toLowerCase();
  if (['true', '1', 'yes', 'ya', 'aktif'].includes(s)) return true;
  if (['false', '0', 'no', 'tidak', 'non-aktif', 'nonaktif'].includes(s)) return false;
  return fallback;
}

function slugify(text, fallback = 'item') {
  const base = String(text || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base || `${fallback}-${Date.now()}`;
}

function mapSheetRowToSupabase(sheetName, row, defaultUnitId) {
  const unitId = UUID_RE.test(String(row.unit_id || '')) ? row.unit_id : defaultUnitId;
  const id = UUID_RE.test(String(row.id || '')) ? row.id : crypto.randomUUID();
  const updatedAt = row.updated_at && !Number.isNaN(Date.parse(row.updated_at))
    ? new Date(row.updated_at).toISOString()
    : new Date().toISOString();

  if (sheetName === 'catalog_items') {
    const rawCat = String(row.category || 'buah').trim().toLowerCase();
    const category = VALID_PRODUCT_CATEGORIES.has(rawCat) ? rawCat : 'buah';
    const name = String(row.name || 'Produk KDMP').trim();
    return {
      id,
      unit_id: unitId,
      sku: row.sku ? String(row.sku).trim() : null,
      name,
      slug: row.slug ? String(row.slug).trim() : slugify(row.sku || name, 'sku'),
      category,
      unit_label: String(row.unit_label || 'paket').trim(),
      price: Math.max(0, Number(row.price || 0)),
      stock_qty: Math.max(0, Math.round(Number(row.stock_qty ?? row.stock ?? 0))),
      image_url: row.image_url ? String(row.image_url).trim() : null,
      description: row.description ? String(row.description).trim() : null,
      sort_order: Math.round(Number(row.sort_order || 0)),
      is_active: toBool(row.is_active, true),
      sync_source: 'sheets',
      updated_at: updatedAt
    };
  }

  if (sheetName === 'services') {
    const title = String(row.title || 'Layanan KDMP').trim();
    return {
      id,
      unit_id: unitId,
      slug: row.slug ? String(row.slug).trim() : slugify(title, 'layanan'),
      title,
      icon: String(row.icon || 'grid-2x2').trim(),
      badge: row.badge ? String(row.badge).trim() : null,
      description: String(row.description || '').trim() || title,
      requirements: row.requirements ? String(row.requirements).trim() : null,
      service_hours: row.service_hours ? String(row.service_hours).trim() : null,
      contact_wa: row.contact_wa ? String(row.contact_wa).trim() : null,
      sort_order: Math.round(Number(row.sort_order || 0)),
      is_active: toBool(row.is_active, true),
      sync_source: 'sheets',
      updated_at: updatedAt
    };
  }

  if (sheetName === 'partnerships') {
    const rawCat = String(row.category || 'B2B').trim();
    const category = VALID_PARTNER_CATEGORIES.has(rawCat) ? rawCat : 'B2B';
    return {
      id,
      unit_id: unitId,
      name: String(row.name || 'Mitra KDMP').trim(),
      category,
      logo_url: row.logo_url ? String(row.logo_url).trim() : null,
      description: row.description ? String(row.description).trim() : null,
      website_url: row.website_url ? String(row.website_url).trim() : null,
      sort_order: Math.round(Number(row.sort_order || 0)),
      is_active: toBool(row.is_active, true),
      sync_source: 'sheets',
      updated_at: updatedAt
    };
  }

  if (sheetName === 'members') {
    const gender = String(row.gender || '').trim() === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
    const status = String(row.status || '').trim() === 'Non-Aktif' ? 'Non-Aktif' : 'Aktif';
    let customFields = {};
    if (row.custom_fields && typeof row.custom_fields === 'object') customFields = row.custom_fields;
    else if (typeof row.custom_fields === 'string' && row.custom_fields.trim()) {
      try { customFields = JSON.parse(row.custom_fields); } catch (_) { customFields = {}; }
    }
    return {
      id,
      unit_id: unitId,
      full_name: String(row.full_name || 'Anggota KDMP').trim(),
      registered_at: /^\d{4}-\d{2}-\d{2}$/.test(String(row.registered_at || '')) ? row.registered_at : new Date().toISOString().slice(0, 10),
      gender,
      phone: row.phone ? String(row.phone).trim() : null,
      status,
      role_label: row.role_label ? String(row.role_label).trim() : 'Anggota',
      address: row.address ? String(row.address).trim() : null,
      custom_fields: customFields,
      sync_source: 'sheets',
      updated_at: updatedAt
    };
  }

  if (sheetName === 'orders') {
    return {
      id,
      unit_id: unitId,
      order_code: String(row.order_code || `ORD-SHT-${Date.now()}`).trim(),
      customer_name: String(row.customer_name || 'Pembeli').trim(),
      customer_phone: String(row.customer_phone || '-').trim(),
      destination_city: String(row.destination_city || 'Indramayu').trim(),
      total_amount: Math.max(0, Number(row.total_amount || 0)),
      order_status: String(row.order_status || 'pending_payment').trim(),
      sync_source: 'sheets',
      updated_at: updatedAt
    };
  }

  throw new Error(`Nama tab sheet tidak didukung: ${sheetName}`);
}

/**
 * Push satu baris perubahan dari Dashboard Admin -> Google Apps Script (doPost)
 * Dilengkapi retry backoff (maks 3 percobaan) & pencatatan otomatis ke tabel sync_logs.
 */
const DEFAULT_GOOGLE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx1piGcZ4R-j6VvOS3ZLpzeoLNrTDSu9tFdGl2Xv6J4KR_bNiCy_e7DB181sPZpkbCXhQ/exec';

async function pushToGoogleSheets(sheetName, action, rowData, options = {}) {
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_URL || DEFAULT_GOOGLE_APPS_SCRIPT_URL;
  const syncSecret = process.env.SHEETS_SYNC_SECRET || '';
  const maxRetries = options.maxRetries || 3;
  const nowIso = rowData.updated_at || new Date().toISOString();
  const unitId = options.unitId || rowData.unit_id || null;

  const envelope = {
    secret: syncSecret,
    sheet_name: sheetName,
    action: action || 'upsert',
    sync_source: 'admin',
    updated_at: nowIso,
    row: {
      ...rowData,
      updated_at: nowIso,
      sync_source: 'admin'
    }
  };

  if (!webhookUrl) {
    await writeSyncLog({
      unit_id: unitId,
      direction: 'admin_to_sheets',
      sheet_name: sheetName,
      record_id: rowData.id,
      action: action || 'upsert',
      sync_source: 'admin',
      status: 'failed',
      retry_count: 0,
      payload: envelope.row,
      error_message: 'GOOGLE_APPS_SCRIPT_URL belum diatur di environment (.env).'
    });
    return { ok: false, skipped: true, error: 'GOOGLE_APPS_SCRIPT_URL belum dikonfigurasi' };
  }

  let lastErr = '';
  let lastStatus = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Secret': syncSecret
        },
        body: JSON.stringify(envelope),
        redirect: 'follow'
      });
      lastStatus = res.status;
      const bodyText = await res.text();
      if (res.ok) {
        let parsed = null;
        try { parsed = JSON.parse(bodyText); } catch (_) { parsed = { raw: bodyText }; }
        await writeSyncLog({
          unit_id: unitId,
          direction: 'admin_to_sheets',
          sheet_name: sheetName,
          record_id: rowData.id,
          action: action || 'upsert',
          sync_source: 'admin',
          status: 'success',
          retry_count: attempt - 1,
          http_status: res.status,
          payload: envelope.row
        });
        return { ok: true, attempts: attempt, httpStatus: res.status, response: parsed };
      }
      lastErr = `Apps Script HTTP ${res.status}: ${bodyText.slice(0, 240)}`;
    } catch (err) {
      lastErr = err && err.message ? err.message : String(err);
    }

    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 450));
    }
  }

  await writeSyncLog({
    unit_id: unitId,
    direction: 'admin_to_sheets',
    sheet_name: sheetName,
    record_id: rowData.id,
    action: action || 'upsert',
    sync_source: 'admin',
    status: 'failed',
    retry_count: maxRetries,
    http_status: lastStatus,
    payload: envelope.row,
    error_message: lastErr
  });

  return { ok: false, attempts: maxRetries, httpStatus: lastStatus, error: lastErr };
}

/**
 * Proses webhook masuk dari Google Sheets -> Supabase dengan proteksi anti infinite-loop.
 */
async function processSheetsWebhook(body) {
  const sheetName = String(body.sheet_name || body.sheetName || '').trim();
  const action = String(body.action || 'upsert').trim().toLowerCase();
  const row = body.row || {};
  const incomingSource = String(body.sync_source || row.sync_source || 'sheets').trim().toLowerCase();
  const tableName = SHEET_TO_TABLE[sheetName];

  if (!tableName) {
    return { statusCode: 400, payload: { ok: false, error: `sheet_name tidak valid: ${sheetName}` } };
  }

  const defaultUnitId = await getDefaultUnitId();

  // GUARD 1: Anti Infinite-Loop Echo dari Admin
  if (incomingSource === 'admin') {
    await writeSyncLog({
      unit_id: defaultUnitId,
      direction: 'sheets_to_admin',
      sheet_name: sheetName,
      record_id: row.id,
      action,
      sync_source: 'admin',
      status: 'skipped_echo',
      payload: row,
      error_message: 'Diabaikan: echo perubahan berasal dari sync_source=admin.'
    });
    return { statusCode: 200, payload: { ok: true, skipped: true, reason: 'skipped_echo' } };
  }

  const mapped = mapSheetRowToSupabase(sheetName, row, defaultUnitId);

  // GUARD 2: Anti Stale Timestamp (abaikan jika updated_at lebih lama/sama dengan database)
  if (UUID_RE.test(mapped.id)) {
    const existing = await supabaseServiceFetch(`${tableName}?id=eq.${mapped.id}&select=id,updated_at,sync_source&limit=1`);
    if (existing && existing[0] && existing[0].updated_at) {
      const dbTime = Date.parse(existing[0].updated_at);
      const inTime = Date.parse(mapped.updated_at);
      if (!Number.isNaN(dbTime) && !Number.isNaN(inTime) && inTime <= dbTime) {
        await writeSyncLog({
          unit_id: mapped.unit_id,
          direction: 'sheets_to_admin',
          sheet_name: sheetName,
          record_id: mapped.id,
          action,
          sync_source: 'sheets',
          status: 'skipped_stale',
          payload: row,
          error_message: `Diabaikan: incoming updated_at (${mapped.updated_at}) <= DB (${existing[0].updated_at}).`
        });
        return { statusCode: 200, payload: { ok: true, skipped: true, reason: 'skipped_stale' } };
      }
    }
  }

  // Eksekusi Upsert atau Soft-Delete ke Supabase
  if (action === 'delete' || action === 'soft_delete') {
    if (['products', 'unit_services', 'partnerships'].includes(tableName)) {
      await supabaseServiceFetch(`${tableName}?id=eq.${mapped.id}`, 'PATCH', {
        is_active: false,
        sync_source: 'sheets',
        updated_at: mapped.updated_at
      });
    } else if (tableName === 'members') {
      await supabaseServiceFetch(`members?id=eq.${mapped.id}`, 'PATCH', {
        status: 'Non-Aktif',
        sync_source: 'sheets',
        updated_at: mapped.updated_at
      });
    }
  } else {
    await supabaseServiceFetch(`${tableName}?on_conflict=id`, 'POST', [mapped], {
      Prefer: 'resolution=merge-duplicates,return=representation'
    });
  }

  await writeSyncLog({
    unit_id: mapped.unit_id,
    direction: 'sheets_to_admin',
    sheet_name: sheetName,
    record_id: mapped.id,
    action,
    sync_source: 'sheets',
    status: 'success',
    http_status: 200,
    payload: mapped
  });

  return {
    statusCode: 200,
    payload: {
      ok: true,
      table: tableName,
      sheet_name: sheetName,
      id: mapped.id,
      action,
      revalidated_tags: [sheetName, tableName, 'kdmp-public']
    }
  };
}

/**
 * Pull seluruh tab dari Supabase agar Google Sheets dapat menyamakan isi lewat menu "Pull dari Website".
 */
async function pullSnapshotForSheets(requestedSheet) {
  const targets = requestedSheet && SHEET_TO_TABLE[requestedSheet]
    ? [requestedSheet]
    : ['catalog_items', 'services', 'partnerships', 'members', 'orders'];

  const result = {};
  for (const sheet of targets) {
    const table = SHEET_TO_TABLE[sheet];
    const orderParam = ['products', 'unit_services', 'partnerships'].includes(table)
      ? 'sort_order.asc,created_at.desc'
      : 'created_at.desc';
    const rows = await supabaseServiceFetch(`${table}?order=${orderParam}&limit=500`);
    result[sheet] = rows;
  }
  result.sync_logs = await supabaseServiceFetch('sync_logs?order=created_at.desc&limit=100').catch(() => []);
  return result;
}

module.exports = {
  SHEET_TO_TABLE,
  verifySyncSecret,
  supabaseServiceFetch,
  pushToGoogleSheets,
  processSheetsWebhook,
  pullSnapshotForSheets,
  writeSyncLog
};
