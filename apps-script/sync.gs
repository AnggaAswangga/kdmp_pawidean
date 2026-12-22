/**
 * Google Apps Script — Sinkronisasi Dua Arah Google Sheets <-> Supabase
 * Portal Resmi KDMP (Koperasi Desa Merah Putih) Desa Pawidean
 * Kecamatan Jatibarang, Kabupaten Indramayu
 *
 * Fitur:
 * - Pull data tabel (units, services, catalog_items, orders, payments, qr_batches, inbox_rfq, cms_contents)
 * - Push / Upsert payments menggunakan composite key (order_code + stage)
 * - Webhook doPost(e) untuk sinkronisasi real-time dari Supabase Edge Function / Trigger
 * - Time-driven trigger setiap 10 menit (setupTenMinuteTrigger)
 */

const CONFIG = {
  SUPABASE_URL: PropertiesService.getScriptProperties().getProperty('SUPABASE_URL') || 'https://YOUR_PROJECT.supabase.co',
  SUPABASE_SERVICE_KEY: PropertiesService.getScriptProperties().getProperty('SUPABASE_SERVICE_KEY') || 'YOUR_SERVICE_ROLE_KEY',
  WEBHOOK_SECRET: PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET') || 'YOUR_WEBHOOK_SECRET',
  TABLES: ['units', 'unit_documents', 'unit_bank_accounts', 'unit_officers', 'unit_services', 'members', 'products', 'orders', 'order_items', 'payments', 'traceability_batches', 'inquiries', 'posts']
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('KDMP Sync')
    .addItem('Pull Semua Tabel dari Supabase', 'pullAllTables')
    .addItem('Push Pembayaran (order_code + stage)', 'pushPaymentsUpsert')
    .addItem('Aktifkan Trigger Otomatis 10 Menit', 'setupTenMinuteTrigger')
    .addToUi();
}

function supabaseRequest_(path, method, payload, extraHeaders) {
  const headers = Object.assign({
    apikey: CONFIG.SUPABASE_SERVICE_KEY,
    Authorization: 'Bearer ' + CONFIG.SUPABASE_SERVICE_KEY,
    'Content-Type': 'application/json'
  }, extraHeaders || {});

  const options = {
    method: method || 'get',
    headers: headers,
    muteHttpExceptions: true
  };
  if (payload !== undefined) {
    options.payload = JSON.stringify(payload);
  }
  const response = UrlFetchApp.fetch(CONFIG.SUPABASE_URL + '/rest/v1/' + path, options);
  const code = response.getResponseCode();
  const body = response.getContentText();
  if (code >= 400) {
    throw new Error('Supabase HTTP ' + code + ': ' + body);
  }
  return body ? JSON.parse(body) : [];
}

function pullAllTables() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  CONFIG.TABLES.forEach((table) => {
    try {
      const rows = supabaseRequest_(table + '?select=*', 'get');
      writeSheetRows_(ss, table, rows);
      logSync_('pull', table, rows.length, 'success', 'Pull selesai');
    } catch (err) {
      logSync_('pull', table, 0, 'error', err.message);
    }
  });
}

function pushPaymentsUpsert() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('payments');
  if (!sheet) return;
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;

  const headers = values[0];
  const records = values.slice(1)
    .filter((row) => row[0] !== '')
    .map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        if (row[i] !== '') obj[h] = row[i];
      });
      return obj;
    })
    .filter((rec) => rec.order_code && rec.stage);

  if (records.length === 0) return;

  try {
    supabaseRequest_('payments?on_conflict=order_code,stage', 'post', records, {
      Prefer: 'resolution=merge-duplicates,return=minimal'
    });
    logSync_('push', 'payments', records.length, 'success', 'Upsert via order_code + stage berhasil');
  } catch (err) {
    logSync_('push', 'payments', 0, 'error', err.message);
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (body.secret !== CONFIG.WEBHOOK_SECRET) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unauthorized' }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    const table = body.table || 'orders';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const rows = supabaseRequest_(table + '?select=*', 'get');
    writeSheetRows_(ss, table, rows);
    logSync_('webhook', table, rows.length, 'success', 'Webhook doPost diproses');

    return ContentService.createTextOutput(JSON.stringify({ ok: true, table: table, count: rows.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    logSync_('webhook', 'unknown', 0, 'error', err.message);
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function scheduledSyncTenMinutes() {
  pullAllTables();
  pushPaymentsUpsert();
  logSync_('scheduled_10m', 'all', CONFIG.TABLES.length, 'success', 'Sinkronisasi terjadwal 10 menit');
}

function setupTenMinuteTrigger() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'scheduledSyncTenMinutes')
    .forEach((t) => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger('scheduledSyncTenMinutes')
    .timeBased()
    .everyMinutes(10)
    .create();
}

function writeSheetRows_(ss, name, rows) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  sheet.clearContents();
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const data = [headers].concat(rows.map((r) => headers.map((h) => r[h] ?? '')));
  sheet.getRange(1, 1, data.length, headers.length).setValues(data);
}

function logSync_(direction, targetTable, rowsAffected, status, detail) {
  try {
    supabaseRequest_('sync_logs', 'post', [{
      direction: direction,
      target_table: targetTable,
      rows_affected: rowsAffected,
      status: status,
      detail: detail
    }], { Prefer: 'return=minimal' });
  } catch (_) {
    // Abaikan jika gagal menulis log saat offline/config belum diset
  }
}
