import type {
  UnitRow,
  UnitDocumentRow,
  UnitBankAccountRow,
  UnitOfficerRow,
  UnitServiceRow,
  PartnershipRow,
  SyncLogRow,
  MemberRow,
  ProductRow,
  OrderRow,
  OrderItemRow,
  PaymentRow,
  TraceabilityBatchRow,
  InquiryRow,
  PostRow,
  DocumentType,
  UserProfileRow
} from '../types/supabase';

export interface SupabaseConnection {
  url: string;
  anonKey: string;
  accessToken?: string;
}

async function rest<T>(
  conn: SupabaseConnection,
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
  extraHeaders: Record<string, string> = {}
): Promise<T> {
  const base = conn.url.replace(/\/+$/, '');
  const res = await fetch(`${base}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: conn.anonKey,
      Authorization: `Bearer ${conn.accessToken || conn.anonKey}`,
      'Content-Type': 'application/json',
      ...extraHeaders
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    throw new Error(`Supabase HTTP ${res.status}: ${await res.text()}`);
  }
  if (res.status === 204) return [] as unknown as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : []) as T;
}

export async function signInWithPassword(conn: SupabaseConnection, email: string, password: string) {
  const base = conn.url.replace(/\/+$/, '');
  const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: conn.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || 'Autentikasi gagal');
  const authConn: SupabaseConnection = { ...conn, accessToken: data.access_token };
  const profiles = await rest<UserProfileRow[]>(
    authConn,
    `users?id=eq.${encodeURIComponent(data.user.id)}&select=*&limit=1`
  );
  return { accessToken: data.access_token as string, user: data.user, profile: profiles[0] || null };
}

export async function fetchUnitProfileBundle(conn: SupabaseConnection, slug = 'pawidean') {
  const units = await rest<UnitRow[]>(conn, `units?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1`);
  const unit = units[0];
  if (!unit) return null;

  const [documents, bankAccounts, officers, services, partnerships, products, batches, posts] = await Promise.all([
    rest<UnitDocumentRow[]>(conn, `unit_documents?unit_id=eq.${unit.id}&order=is_current.desc,created_at.desc`),
    rest<UnitBankAccountRow[]>(conn, `unit_bank_accounts?unit_id=eq.${unit.id}&is_active=eq.true&order=is_primary.desc,created_at.asc`),
    rest<UnitOfficerRow[]>(conn, `unit_officers?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc`),
    rest<UnitServiceRow[]>(conn, `unit_services?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc`),
    rest<PartnershipRow[]>(conn, `partnerships?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc`),
    rest<ProductRow[]>(conn, `products?unit_id=eq.${unit.id}&is_active=eq.true&order=sort_order.asc,created_at.desc`),
    rest<TraceabilityBatchRow[]>(conn, `traceability_batches?unit_id=eq.${unit.id}&order=harvest_or_prod_date.desc`),
    rest<PostRow[]>(conn, `posts?is_published=eq.true&order=published_at.desc`)
  ]);

  return { unit, documents, bankAccounts, officers, services, partnerships, products, batches, posts };
}

// STRICTLY PROTECTED BY RLS (requires authenticated unit_admin / super_admin JWT)
export async function fetchMembers(conn: SupabaseConnection, unitId: string) {
  return rest<MemberRow[]>(conn, `members?unit_id=eq.${unitId}&order=registered_at.desc,created_at.desc`);
}

export async function upsertMember(conn: SupabaseConnection, payload: Partial<MemberRow>, id?: string) {
  if (id) {
    return rest<MemberRow[]>(conn, `members?id=eq.${id}`, 'PATCH', payload, { Prefer: 'return=representation' });
  }
  return rest<MemberRow[]>(conn, 'members', 'POST', [payload], { Prefer: 'return=representation' });
}

export async function deleteMember(conn: SupabaseConnection, id: string) {
  return rest<void>(conn, `members?id=eq.${id}`, 'DELETE');
}

export async function upsertDocument(conn: SupabaseConnection, unitId: string, docType: DocumentType, payload: Partial<UnitDocumentRow>, id?: string) {
  if (id) {
    return rest<UnitDocumentRow[]>(conn, `unit_documents?id=eq.${id}`, 'PATCH', payload, { Prefer: 'return=representation' });
  }
  await rest(conn, `unit_documents?unit_id=eq.${unitId}&doc_type=eq.${docType}`, 'PATCH', { is_current: false });
  return rest<UnitDocumentRow[]>(conn, 'unit_documents', 'POST', [{ ...payload, unit_id: unitId, doc_type: docType, is_current: true }], { Prefer: 'return=representation' });
}

export async function upsertBankAccount(conn: SupabaseConnection, unitId: string, payload: Partial<UnitBankAccountRow>, id?: string) {
  if (payload.is_primary) {
    await rest(conn, `unit_bank_accounts?unit_id=eq.${unitId}`, 'PATCH', { is_primary: false });
  }
  if (id) {
    return rest<UnitBankAccountRow[]>(conn, `unit_bank_accounts?id=eq.${id}`, 'PATCH', payload, { Prefer: 'return=representation' });
  }
  return rest<UnitBankAccountRow[]>(conn, 'unit_bank_accounts', 'POST', [{ ...payload, unit_id: unitId }], { Prefer: 'return=representation' });
}

export async function submitInquiry(conn: SupabaseConnection, payload: Partial<InquiryRow>) {
  return rest<InquiryRow[]>(conn, 'inquiries', 'POST', [payload], { Prefer: 'return=minimal' });
}

export async function createOrderWithItems(conn: SupabaseConnection, order: Partial<OrderRow>, items: Partial<OrderItemRow>[], payment?: Partial<PaymentRow>) {
  const created = await rest<OrderRow[]>(conn, 'orders', 'POST', [order], { Prefer: 'return=representation' });
  const orderRow = created[0];
  if (orderRow && items.length) {
    await rest(conn, 'order_items', 'POST', items.map((it) => ({ ...it, order_id: orderRow.id })), { Prefer: 'return=minimal' });
  }
  if (orderRow && payment) {
    await rest(conn, 'payments', 'POST', [{ ...payment, order_id: orderRow.id, unit_id: orderRow.unit_id }], { Prefer: 'return=minimal' });
  }
  return orderRow;
}

export async function upsertProduct(conn: SupabaseConnection, payload: Partial<ProductRow>, id?: string) {
  const body = { ...payload, sync_source: 'admin' as const };
  if (id) return rest<ProductRow[]>(conn, `products?id=eq.${id}`, 'PATCH', body, { Prefer: 'return=representation' });
  return rest<ProductRow[]>(conn, 'products', 'POST', [body], { Prefer: 'return=representation' });
}

export async function deleteProduct(conn: SupabaseConnection, id: string) {
  return rest<void>(conn, `products?id=eq.${id}`, 'DELETE');
}

export async function upsertService(conn: SupabaseConnection, payload: Partial<UnitServiceRow>, id?: string) {
  const body = { ...payload, sync_source: 'admin' as const };
  if (id) return rest<UnitServiceRow[]>(conn, `unit_services?id=eq.${id}`, 'PATCH', body, { Prefer: 'return=representation' });
  return rest<UnitServiceRow[]>(conn, 'unit_services', 'POST', [body], { Prefer: 'return=representation' });
}

export async function deleteService(conn: SupabaseConnection, id: string) {
  return rest<void>(conn, `unit_services?id=eq.${id}`, 'DELETE');
}

export async function upsertPartnership(conn: SupabaseConnection, payload: Partial<PartnershipRow>, id?: string) {
  const body = { ...payload, sync_source: 'admin' as const };
  if (id) return rest<PartnershipRow[]>(conn, `partnerships?id=eq.${id}`, 'PATCH', body, { Prefer: 'return=representation' });
  return rest<PartnershipRow[]>(conn, 'partnerships', 'POST', [body], { Prefer: 'return=representation' });
}

export async function deletePartnership(conn: SupabaseConnection, id: string) {
  return rest<void>(conn, `partnerships?id=eq.${id}`, 'DELETE');
}

export async function fetchSyncLogs(conn: SupabaseConnection, limit = 50) {
  return rest<SyncLogRow[]>(conn, `sync_logs?order=created_at.desc&limit=${limit}`);
}
