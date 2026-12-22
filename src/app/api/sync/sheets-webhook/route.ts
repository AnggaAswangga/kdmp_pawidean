// Next.js App Router Endpoint: POST /api/sync/sheets-webhook
// Memverifikasi X-Sync-Secret, mencegah infinite-loop (sync_source='admin' & updated_at lama),
// upsert/soft-delete ke Supabase, lalu memanggil revalidateTag() & revalidatePath() instan.
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import {
  SHEET_TO_CACHE_TAGS,
  SHEET_TO_TABLE,
  logSyncEvent,
  supabaseAdminRest,
  verifySyncSecretHeader
} from '../../../../lib/googleSheetsSync';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function revalidateForSheet(sheetName: string) {
  const cfg = SHEET_TO_CACHE_TAGS[sheetName];
  if (!cfg) return;
  cfg.tags.forEach((tag) => revalidateTag(tag));
  cfg.paths.forEach((p) => revalidatePath(p));
}

export async function POST(req: NextRequest) {
  if (!verifySyncSecretHeader(req.headers.get('x-sync-secret'))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized: X-Sync-Secret tidak valid.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const sheetName = String(body.sheet_name || body.sheetName || '').trim() as keyof typeof SHEET_TO_TABLE;
    const tableName = SHEET_TO_TABLE[sheetName];
    if (!tableName) {
      return NextResponse.json({ ok: false, error: `Tab sheet tidak valid: ${sheetName}` }, { status: 400 });
    }

    const rows: Record<string, unknown>[] = Array.isArray(body.rows) ? body.rows : [body.row || {}];
    const units = await supabaseAdminRest<{ id: string }[]>('units?slug=eq.pawidean&select=id&limit=1');
    const defaultUnitId = units[0]?.id ?? null;

    const results = [];
    for (const row of rows) {
      const action = String(body.action || 'upsert').toLowerCase() as 'upsert' | 'delete' | 'soft_delete';
      const incomingSource = String(body.sync_source || row.sync_source || 'sheets').toLowerCase();

      // Anti Infinite-Loop Guard 1: Abaikan echo yang berasal dari admin
      if (incomingSource === 'admin') {
        await logSyncEvent({
          unit_id: defaultUnitId,
          direction: 'sheets_to_admin',
          sheet_name: sheetName,
          record_id: row.id ? String(row.id) : null,
          action,
          sync_source: 'admin',
          status: 'skipped_echo',
          payload: row,
          error_message: 'Echo sync_source=admin diabaikan.'
        });
        results.push({ id: row.id, skipped: true, reason: 'skipped_echo' });
        continue;
      }

      const id = UUID_RE.test(String(row.id || '')) ? String(row.id) : crypto.randomUUID();
      const updatedAt = row.updated_at && !Number.isNaN(Date.parse(String(row.updated_at)))
        ? new Date(String(row.updated_at)).toISOString()
        : new Date().toISOString();

      // Anti Infinite-Loop Guard 2: Abaikan jika timestamp lebih lama / sama
      const existing = await supabaseAdminRest<{ id: string; updated_at: string }[]>(
        `${tableName}?id=eq.${id}&select=id,updated_at&limit=1`
      );
      if (existing[0]?.updated_at && Date.parse(updatedAt) <= Date.parse(existing[0].updated_at)) {
        await logSyncEvent({
          unit_id: defaultUnitId,
          direction: 'sheets_to_admin',
          sheet_name: sheetName,
          record_id: id,
          action,
          sync_source: 'sheets',
          status: 'skipped_stale',
          payload: row,
          error_message: `Stale updated_at (${updatedAt} <= ${existing[0].updated_at}).`
        });
        results.push({ id, skipped: true, reason: 'skipped_stale' });
        continue;
      }

      if (action === 'delete' || action === 'soft_delete') {
        const patch = tableName === 'members'
          ? { status: 'Non-Aktif', sync_source: 'sheets', updated_at: updatedAt }
          : { is_active: false, sync_source: 'sheets', updated_at: updatedAt };
        await supabaseAdminRest(`${tableName}?id=eq.${id}`, 'PATCH', patch);
      } else {
        await supabaseAdminRest(
          `${tableName}?on_conflict=id`,
          'POST',
          [{ ...row, id, unit_id: row.unit_id || defaultUnitId, sync_source: 'sheets', updated_at: updatedAt }],
          { Prefer: 'resolution=merge-duplicates,return=representation' }
        );
      }

      await logSyncEvent({
        unit_id: defaultUnitId,
        direction: 'sheets_to_admin',
        sheet_name: sheetName,
        record_id: id,
        action,
        sync_source: 'sheets',
        status: 'success',
        http_status: 200,
        payload: row
      });
      results.push({ id, ok: true, action });
    }

    // On-Demand ISR Revalidation agar halaman publik langsung menampilkan data terbaru
    revalidateForSheet(sheetName);

    return NextResponse.json({ ok: true, sheet_name: sheetName, table: tableName, results });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
