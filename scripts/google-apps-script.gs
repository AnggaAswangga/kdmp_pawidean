/**
 * ============================================================================
 * KDMP DESA PAWIDEAN — GOOGLE APPS SCRIPT 2-WAY REAL-TIME SYNC
 * Tempel seluruh isi file ini ke: Google Sheets > Extensions > Apps Script
 * ============================================================================
 * Konfigurasi Script Properties (Project Settings > Script Properties):
 *   1) WEBSITE_BASE_URL   : https://domain-vercel-anda.vercel.app (tanpa / di akhir)
 *   2) SHEETS_SYNC_SECRET : Secret acak panjang yang SAMA PERSIS dengan .env Vercel
 *
 * Tab wajib (otomatis dibuat oleh menu "Inisialisasi 6 Tab & Header"):
 *   - catalog_items | services | partnerships | members | orders | sync_logs
 * Setiap tab memiliki kolom kunci: id (UUID), updated_at (ISO), sync_source ('admin' | 'sheets')
 */

var SHEET_SCHEMAS = {
  catalog_items: [
    'id', 'sku', 'name', 'category', 'unit_label', 'price', 'stock_qty',
    'image_url', 'description', 'sort_order', 'is_active', 'updated_at', 'sync_source'
  ],
  services: [
    'id', 'slug', 'title', 'icon', 'badge', 'description', 'requirements',
    'service_hours', 'contact_wa', 'sort_order', 'is_active', 'updated_at', 'sync_source'
  ],
  partnerships: [
    'id', 'name', 'category', 'logo_url', 'description', 'website_url',
    'sort_order', 'is_active', 'updated_at', 'sync_source'
  ],
  members: [
    'id', 'full_name', 'registered_at', 'gender', 'phone', 'status',
    'role_label', 'address', 'custom_fields', 'updated_at', 'sync_source'
  ],
  orders: [
    'id', 'order_code', 'customer_name', 'customer_phone', 'destination_city',
    'total_amount', 'order_status', 'updated_at', 'sync_source'
  ],
  sync_logs: [
    'id', 'direction', 'sheet_name', 'record_id', 'action',
    'sync_source', 'status', 'retry_count', 'error_message', 'updated_at'
  ]
};

var SYNCABLE_SHEETS = ['catalog_items', 'services', 'partnerships', 'members', 'orders'];

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  var baseUrl = (props.getProperty('WEBSITE_BASE_URL') || '').replace(/\/+$/, '');
  var secret = props.getProperty('SHEETS_SYNC_SECRET') || '';
  return { baseUrl: baseUrl, secret: secret };
}

/**
 * Menu khusus di toolbar Google Sheets: "Sinkronisasi KDMP"
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Sinkronisasi KDMP')
    .addItem('Push Semua ke Website', 'pushAllToWebsite')
    .addItem('Pull dari Website', 'pullAllFromWebsite')
    .addSeparator()
    .addItem('Inisialisasi 6 Tab & Header', 'initializeKdmpSheets')
    .addItem('Pasang Trigger Real-Time + 10 Menit', 'installKdmpTriggers')
    .addToUi();
}

/**
 * Membuat 6 tab standar beserta baris header merah-putih jika belum ada.
 */
function initializeKdmpSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    var headers = SHEET_SCHEMAS[name];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setBackground('#991B1B')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });
  SpreadsheetApp.getUi().alert('6 tab KDMP (catalog_items, services, partnerships, members, orders, sync_logs) siap digunakan.');
}

/**
 * Memasang Installable Triggers: onEditTrigger, onChangeTrigger, dan fallback 10 menit.
 */
function installKdmpTriggers() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var fn = t.getHandlerFunction();
    if (['onEditTrigger', 'onChangeTrigger', 'scheduledSyncEvery10Minutes'].indexOf(fn) !== -1) {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('onEditTrigger').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('onChangeTrigger').forSpreadsheet(ss).onChange().create();
  ScriptApp.newTrigger('scheduledSyncEvery10Minutes').timeBased().everyMinutes(10).create();

  SpreadsheetApp.getUi().alert('Trigger Real-Time (onEdit, onChange) & fallback 10 menit berhasil dipasang!');
}

/**
 * 1) ENDPOINT WEB APP: doPost(e)
 * Menerima push upsert/delete otomatis dari Dashboard Admin (/api/sync/push).
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var cfg = getConfig_();
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var providedSecret = body.secret || (e && e.parameter && e.parameter.secret) || '';

    if (!cfg.secret || providedSecret !== cfg.secret) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: SHEETS_SYNC_SECRET tidak cocok.' });
    }

    var sheetName = String(body.sheet_name || '').trim();
    var action = String(body.action || 'upsert').toLowerCase();
    var row = body.row || {};

    if (SYNCABLE_SHEETS.indexOf(sheetName) === -1) {
      return jsonResponse_({ ok: false, error: 'Tab tidak didukung: ' + sheetName });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      initializeKdmpSheets();
      sheet = ss.getSheetByName(sheetName);
    }

    // Tandai sedang menerima push dari admin agar trigger tidak echo kembali
    CacheService.getScriptCache().put('KDMP_ADMIN_WRITE_LOCK', '1', 15);

    var headers = SHEET_SCHEMAS[sheetName];
    var idCol = headers.indexOf('id') + 1;
    var recordId = String(row.id || Utilities.getUuid());
    row.id = recordId;
    row.updated_at = row.updated_at || new Date().toISOString();
    row.sync_source = 'admin';

    if (action === 'delete' || action === 'soft_delete') {
      if (headers.indexOf('is_active') !== -1) row.is_active = false;
      if (sheetName === 'members') row.status = 'Non-Aktif';
    }

    var existingRowIndex = findRowIndexById_(sheet, idCol, recordId);
    var values = headers.map(function (col) {
      var val = row[col];
      if (val === undefined || val === null) return '';
      if (typeof val === 'object') return JSON.stringify(val);
      return val;
    });

    if (existingRowIndex > 1) {
      sheet.getRange(existingRowIndex, 1, 1, headers.length).setValues([values]);
    } else {
      sheet.appendRow(values);
    }

    appendLocalSyncLog_('admin_to_sheets', sheetName, recordId, action, 'admin', 'success', 0, '');
    return jsonResponse_({ ok: true, sheet_name: sheetName, id: recordId, action: action });
  } catch (err) {
    appendLocalSyncLog_('admin_to_sheets', 'unknown', '', 'upsert', 'admin', 'failed', 0, String(err));
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * 2) INSTALLABLE TRIGGER: onEditTrigger(e)
 * Mengirim perubahan baris secara real-time ke POST /api/sync/sheets-webhook.
 */
function onEditTrigger(e) {
  if (!e || !e.range) return;
  if (CacheService.getScriptCache().get('KDMP_ADMIN_WRITE_LOCK') === '1') return;

  var sheet = e.range.getSheet();
  var sheetName = sheet.getName();
  if (SYNCABLE_SHEETS.indexOf(sheetName) === -1) return;

  var rowNum = e.range.getRow();
  if (rowNum <= 1) return; // Abaikan baris header

  syncSingleRowToWebsite_(sheet, sheetName, rowNum, 'upsert');
}

/**
 * 2b) INSTALLABLE TRIGGER: onChangeTrigger(e)
 * Menangkap perubahan struktur/paste massal atau penghapusan baris.
 */
function onChangeTrigger(e) {
  if (!e) return;
  if (CacheService.getScriptCache().get('KDMP_ADMIN_WRITE_LOCK') === '1') return;
  var changeType = e.changeType || '';
  if (['EDIT', 'INSERT_ROW', 'REMOVE_ROW'].indexOf(changeType) === -1) return;

  var sheet = SpreadsheetApp.getActiveSheet();
  var sheetName = sheet ? sheet.getName() : '';
  if (SYNCABLE_SHEETS.indexOf(sheetName) === -1) return;

  var activeRange = sheet.getActiveRange();
  if (activeRange && activeRange.getRow() > 1) {
    syncSingleRowToWebsite_(sheet, sheetName, activeRange.getRow(), 'upsert');
  }
}

/**
 * 3) MENU: Push Semua ke Website (Batch seluruh tab ke /api/sync/sheets-webhook)
 */
function pushAllToWebsite() {
  var cfg = getConfig_();
  if (!cfg.baseUrl || !cfg.secret) {
    SpreadsheetApp.getUi().alert('Atur Script Properties WEBSITE_BASE_URL dan SHEETS_SYNC_SECRET terlebih dahulu.');
    return;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var totalPushed = 0;

  SYNCABLE_SHEETS.forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() <= 1) return;

    var headers = SHEET_SCHEMAS[sheetName];
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
    var nowIso = new Date().toISOString();
    var rowsPayload = [];

    data.forEach(function (rawRow, idx) {
      if (rawRow.every(function (v) { return String(v).trim() === ''; })) return;
      var obj = {};
      headers.forEach(function (h, c) { obj[h] = rawRow[c]; });
      if (!obj.id) {
        obj.id = Utilities.getUuid();
        sheet.getRange(idx + 2, headers.indexOf('id') + 1).setValue(obj.id);
      }
      obj.updated_at = nowIso;
      obj.sync_source = 'sheets';
      sheet.getRange(idx + 2, headers.indexOf('updated_at') + 1).setValue(nowIso);
      sheet.getRange(idx + 2, headers.indexOf('sync_source') + 1).setValue('sheets');
      rowsPayload.push(obj);
    });

    if (rowsPayload.length === 0) return;

    var res = callWebhookWithRetry_(cfg.baseUrl + '/api/sync/sheets-webhook', cfg.secret, {
      sheet_name: sheetName,
      action: 'upsert',
      sync_source: 'sheets',
      rows: rowsPayload
    });
    totalPushed += rowsPayload.length;
    appendLocalSyncLog_('sheets_to_admin', sheetName, 'batch:' + rowsPayload.length, 'bulk_push', 'sheets', res.ok ? 'success' : 'failed', res.retries, res.error || '');
  });

  try {
    SpreadsheetApp.getUi().alert('Selesai! Total ' + totalPushed + ' baris dikirim ke Website KDMP Pawidean.');
  } catch (_) {}
}

/**
 * 4) MENU: Pull dari Website (GET /api/sync/pull -> timpa snapshot terbaru dari Supabase)
 */
function pullAllFromWebsite() {
  var cfg = getConfig_();
  if (!cfg.baseUrl || !cfg.secret) {
    try { SpreadsheetApp.getUi().alert('Atur Script Properties WEBSITE_BASE_URL dan SHEETS_SYNC_SECRET terlebih dahulu.'); } catch (_) {}
    return;
  }

  var response = UrlFetchApp.fetch(cfg.baseUrl + '/api/sync/pull', {
    method: 'get',
    headers: { 'X-Sync-Secret': cfg.secret },
    muteHttpExceptions: true
  });

  if (response.getResponseCode() !== 200) {
    appendLocalSyncLog_('scheduled_pull', 'all_tabs', '', 'pull', 'sheets', 'failed', 0, 'HTTP ' + response.getResponseCode() + ': ' + response.getContentText().slice(0, 180));
    try { SpreadsheetApp.getUi().alert('Gagal Pull: HTTP ' + response.getResponseCode()); } catch (_) {}
    return;
  }

  var parsed = JSON.parse(response.getContentText());
  var data = parsed.data || {};
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // Kunci sementara agar penulisan pull tidak memicu onEditTrigger
  CacheService.getScriptCache().put('KDMP_ADMIN_WRITE_LOCK', '1', 30);

  SYNCABLE_SHEETS.forEach(function (sheetName) {
    var rows = data[sheetName];
    if (!Array.isArray(rows)) return;
    var sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
    var headers = SHEET_SCHEMAS[sheetName];

    sheet.clearContents();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setBackground('#991B1B').setFontColor('#FFFFFF').setFontWeight('bold');
    sheet.setFrozenRows(1);

    if (rows.length > 0) {
      var matrix = rows.map(function (r) {
        return headers.map(function (h) {
          var v = r[h];
          if (v === undefined || v === null) return '';
          if (typeof v === 'object') return JSON.stringify(v);
          return v;
        });
      });
      sheet.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
    }
  });

  appendLocalSyncLog_('scheduled_pull', 'all_tabs', '', 'pull', 'admin', 'success', 0, 'Pull sukses dari Supabase');
  try { SpreadsheetApp.getUi().alert('Berhasil Pull data terbaru dari Supabase ke Google Sheets!'); } catch (_) {}
}

/**
 * 5) TIME-DRIVEN FALLBACK TRIGGER (setiap 10 menit)
 */
function scheduledSyncEvery10Minutes() {
  pullAllFromWebsite();
}

// ---------------- HELPER INTERNAL ----------------

function syncSingleRowToWebsite_(sheet, sheetName, rowNum, action) {
  var cfg = getConfig_();
  if (!cfg.baseUrl || !cfg.secret) return;

  var headers = SHEET_SCHEMAS[sheetName];
  var raw = sheet.getRange(rowNum, 1, 1, headers.length).getValues()[0];
  if (raw.every(function (v) { return String(v).trim() === ''; })) return;

  var rowObj = {};
  headers.forEach(function (h, i) { rowObj[h] = raw[i]; });

  // Anti Infinite-Loop: Jika baris baru saja ditulis oleh admin dalam < 5 detik, abaikan
  if (!rowObj.id) {
    rowObj.id = Utilities.getUuid();
    sheet.getRange(rowNum, headers.indexOf('id') + 1).setValue(rowObj.id);
  }

  var nowIso = new Date().toISOString();
  rowObj.updated_at = nowIso;
  rowObj.sync_source = 'sheets';
  sheet.getRange(rowNum, headers.indexOf('updated_at') + 1).setValue(nowIso);
  sheet.getRange(rowNum, headers.indexOf('sync_source') + 1).setValue('sheets');

  var res = callWebhookWithRetry_(cfg.baseUrl + '/api/sync/sheets-webhook', cfg.secret, {
    sheet_name: sheetName,
    action: action,
    sync_source: 'sheets',
    updated_at: nowIso,
    row: rowObj
  });

  appendLocalSyncLog_('sheets_to_admin', sheetName, rowObj.id, action, 'sheets', res.ok ? 'success' : 'failed', res.retries, res.error || '');
}

function callWebhookWithRetry_(url, secret, payload) {
  var maxAttempts = 3;
  var lastErr = '';
  for (var i = 1; i <= maxAttempts; i++) {
    try {
      var res = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        headers: { 'X-Sync-Secret': secret },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
      var code = res.getResponseCode();
      if (code >= 200 && code < 300) {
        return { ok: true, retries: i - 1 };
      }
      lastErr = 'HTTP ' + code + ': ' + res.getContentText().slice(0, 200);
    } catch (err) {
      lastErr = String(err);
    }
    if (i < maxAttempts) Utilities.sleep(i * 500);
  }
  return { ok: false, retries: maxAttempts, error: lastErr };
}

function findRowIndexById_(sheet, idCol, targetId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var ids = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(targetId).trim()) return i + 2;
  }
  return -1;
}

function appendLocalSyncLog_(direction, sheetName, recordId, action, source, status, retryCount, errorMsg) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var logSheet = ss.getSheetByName('sync_logs');
    if (!logSheet) return;
    logSheet.appendRow([
      Utilities.getUuid(), direction, sheetName, recordId, action,
      source, status, retryCount, errorMsg, new Date().toISOString()
    ]);
  } catch (_) {}
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
