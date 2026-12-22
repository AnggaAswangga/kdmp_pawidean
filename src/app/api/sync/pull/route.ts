// Next.js App Router Endpoint: GET /api/sync/pull
// Snapshot seluruh tab dari Supabase untuk fitur "Pull dari Website" di Google Sheets.
import { NextRequest, NextResponse } from 'next/server';
import {
  SHEET_TO_TABLE,
  logSyncEvent,
  supabaseAdminRest,
  verifySyncSecretHeader
} from '../../../../lib/googleSheetsSync';

export async function GET(req: NextRequest) {
  if (!verifySyncSecretHeader(req.headers.get('x-sync-secret'))) {
    return NextResponse.json({ ok: false, error: 'Unauthorized: X-Sync-Secret tidak valid.' }, { status: 401 });
  }

  try {
    const requested = req.nextUrl.searchParams.get('sheet');
    const targets = requested && requested in SHEET_TO_TABLE
      ? [requested as keyof typeof SHEET_TO_TABLE]
      : (Object.keys(SHEET_TO_TABLE) as (keyof typeof SHEET_TO_TABLE)[]);

    const data: Record<string, unknown[]> = {};
    for (const sheet of targets) {
      const table = SHEET_TO_TABLE[sheet];
      const order = ['products', 'unit_services', 'partnerships'].includes(table)
        ? 'sort_order.asc,created_at.desc'
        : 'created_at.desc';
      data[sheet] = await supabaseAdminRest<unknown[]>(`${table}?order=${order}&limit=500`);
    }
    data.sync_logs = await supabaseAdminRest<unknown[]>('sync_logs?order=created_at.desc&limit=100').catch(() => []);

    await logSyncEvent({
      direction: 'scheduled_pull',
      sheet_name: requested || 'all_tabs',
      action: 'pull',
      sync_source: 'sheets',
      status: 'success',
      http_status: 200
    });

    return NextResponse.json({ ok: true, pulled_at: new Date().toISOString(), data });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
