// ============================================================================
// Next.js App Router Server Helper: 2-Way Google Sheets <-> Supabase Sync
// + On-Demand ISR Revalidation (revalidateTag / revalidatePath)
// ============================================================================
import crypto from 'crypto';
import type { SyncAction, SyncSheetName } from '../types/supabase';

export const SHEET_TO_TABLE: Record<Exclude<SyncSheetName, 'sync_logs'>, string> = {
  catalog_items: 'products',
  services: 'unit_services',
  partnerships: 'partnerships',
  members: 'members',
  orders: 'orders'
};

export const SHEET_TO_CACHE_TAGS: Record<string, { tags: string[]; paths: string[] }> = {
  catalog_items: { tags: ['products', 'catalog_items', 'kdmp-public'], paths: ['/', '/katalog', '/unit/pawidean'] },
  services: { tags: ['unit_services', 'services', 'kdmp-public'], paths: ['/', '/layanan', '/unit/pawidean'] },
  partnerships: { tags: ['partnerships', 'kdmp-public'], paths: ['/', '/b2b', '/tentang'] },
  members: { tags: ['members-admin'], paths: ['/admin', '/anggota'] },
  orders: { tags: ['orders-admin'], paths: ['/admin'] }
};

export function verifySyncSecretHeader(providedSecret: string | null | undefined): boolean {
  const expected = process.env.SHEETS_SYNC_SECRET || '';
  if (!expected || !providedSecret) return false;
  const a = Buffer.from(providedSecret, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function supabaseAdminRest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
  extraHeaders: Record<string, string> = {}
): Promise<T> {
  const base = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!base || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diatur.');

  const res = await fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...extraHeaders
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });

  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}: ${text}`);
  return (text ? JSON.parse(text) : []) as T;
}

export async function logSyncEvent(entry: {
  unit_id?: string | null;
  direction: 'admin_to_sheets' | 'sheets_to_admin' | 'scheduled_pull' | 'manual_bulk';
  sheet_name: string;
  record_id?: string | null;
  action: SyncAction;
  sync_source: 'admin' | 'sheets';
  status: 'pending' | 'success' | 'failed' | 'skipped_echo' | 'skipped_stale';
  retry_count?: number;
  http_status?: number | null;
  payload?: Record<string, unknown> | null;
  error_message?: string | null;
}): Promise<void> {
  try {
    await supabaseAdminRest('sync_logs', 'POST', [entry], { Prefer: 'return=minimal' });
  } catch {
    // Non-blocking audit log
  }
}

/**
 * Helper server-side non-blocking: push perubahan Admin -> Google Sheets (doPost)
 * dengan mekanisme retry (maks 3x backoff) dan pencatatan status ke tabel sync_logs.
 */
const DEFAULT_GOOGLE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx1piGcZ4R-j6VvOS3ZLpzeoLNrTDSu9tFdGl2Xv6J4KR_bNiCy_e7DB181sPZpkbCXhQ/exec';

export async function pushToGoogleSheets(
  sheetName: Exclude<SyncSheetName, 'sync_logs'>,
  action: SyncAction,
  rowData: Record<string, unknown>,
  options: { maxRetries?: number; unitId?: string | null } = {}
): Promise<{ ok: boolean; attempts: number; httpStatus?: number; error?: string }> {
  const gasUrl = process.env.GOOGLE_APPS_SCRIPT_URL || DEFAULT_GOOGLE_APPS_SCRIPT_URL;
  const syncSecret = process.env.SHEETS_SYNC_SECRET || '';
  const maxRetries = options.maxRetries ?? 3;
  const updatedAt = typeof rowData.updated_at === 'string' ? rowData.updated_at : new Date().toISOString();

  const payload = {
    secret: syncSecret,
    sheet_name: sheetName,
    action,
    sync_source: 'admin' as const,
    updated_at: updatedAt,
    row: { ...rowData, updated_at: updatedAt, sync_source: 'admin' }
  };

  if (!gasUrl) {
    await logSyncEvent({
      unit_id: options.unitId ?? (rowData.unit_id as string | undefined) ?? null,
      direction: 'admin_to_sheets',
      sheet_name: sheetName,
      record_id: rowData.id ? String(rowData.id) : null,
      action,
      sync_source: 'admin',
      status: 'failed',
      retry_count: 0,
      payload: payload.row,
      error_message: 'GOOGLE_APPS_SCRIPT_URL belum dikonfigurasi.'
    });
    return { ok: false, attempts: 0, error: 'GOOGLE_APPS_SCRIPT_URL belum dikonfigurasi.' };
  }

  let lastErr = '';
  let lastStatus: number | undefined;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sync-Secret': syncSecret
        },
        body: JSON.stringify(payload),
        redirect: 'follow'
      });
      lastStatus = res.status;
      if (res.ok) {
        await logSyncEvent({
          unit_id: options.unitId ?? (rowData.unit_id as string | undefined) ?? null,
          direction: 'admin_to_sheets',
          sheet_name: sheetName,
          record_id: rowData.id ? String(rowData.id) : null,
          action,
          sync_source: 'admin',
          status: 'success',
          retry_count: attempt - 1,
          http_status: res.status,
          payload: payload.row
        });
        return { ok: true, attempts: attempt, httpStatus: res.status };
      }
      lastErr = `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
    if (attempt < maxRetries) {
      await new Promise((r) => setTimeout(r, attempt * 450));
    }
  }

  await logSyncEvent({
    unit_id: options.unitId ?? (rowData.unit_id as string | undefined) ?? null,
    direction: 'admin_to_sheets',
    sheet_name: sheetName,
    record_id: rowData.id ? String(rowData.id) : null,
    action,
    sync_source: 'admin',
    status: 'failed',
    retry_count: maxRetries,
    http_status: lastStatus ?? null,
    payload: payload.row,
    error_message: lastErr
  });

  return { ok: false, attempts: maxRetries, httpStatus: lastStatus, error: lastErr };
}
