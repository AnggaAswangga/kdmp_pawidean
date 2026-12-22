// Next.js App Router Endpoint: POST /api/sync/push
// Dipanggil Dashboard Admin setelah Create/Update/Delete ke Supabase:
// langsung memicu On-Demand Revalidation + push asinkron ke Google Sheets.
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import {
  SHEET_TO_CACHE_TAGS,
  pushToGoogleSheets,
  verifySyncSecretHeader
} from '../../../../lib/googleSheetsSync';
import type { SyncAction, SyncSheetName } from '../../../../types/supabase';

export async function POST(req: NextRequest) {
  const hasSecret = verifySyncSecretHeader(req.headers.get('x-sync-secret'));
  const hasBearer = (req.headers.get('authorization') || '').startsWith('Bearer ');
  if (!hasSecret && !hasBearer) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const sheetName = (body.sheetName || body.sheet_name) as Exclude<SyncSheetName, 'sync_logs'>;
    const action = (body.action || 'upsert') as SyncAction;
    const rowData = (body.rowData || body.row) as Record<string, unknown>;

    if (!sheetName || !rowData) {
      return NextResponse.json({ ok: false, error: 'sheetName dan rowData wajib diisi.' }, { status: 400 });
    }

    const cfg = SHEET_TO_CACHE_TAGS[sheetName];
    if (cfg) {
      cfg.tags.forEach((t) => revalidateTag(t));
      cfg.paths.forEach((p) => revalidatePath(p));
    }

    const pushResult = await pushToGoogleSheets(sheetName, action, rowData);
    return NextResponse.json({ ok: pushResult.ok, revalidated: Boolean(cfg), pushResult });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
