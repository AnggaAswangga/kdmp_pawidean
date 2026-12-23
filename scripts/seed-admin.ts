/**
 * Server-Side One-Time Super Admin Seeding Script — KDMP Desa Pawidean
 *
 * CARA PAKAI (Lokal, JANGAN dijalankan di browser/client):
 *   1. Pastikan `.env.local` berisi:
 *        SUPABASE_URL=https://<project-ref>.supabase.co
 *        SUPABASE_SERVICE_ROLE_KEY=<service-role-key-rahasia>
 *        ADMIN_EMAIL=<email-admin-terdaftar>
 *        ADMIN_PASSWORD=<kata-sandi-sementara>
 *        ADMIN_FULL_NAME="Super Admin KDMP Desa Pawidean"
 *   2. Jalankan sekali:
 *        npx tsx scripts/seed-admin.ts
 *   3. Setelah login pertama di /login -> /admin -> Profil & Sandi,
 *      segera ganti kata sandi sementara dan hapus ADMIN_PASSWORD dari .env.local.
 *
 * KEAMANAN: Tidak ada email, kata sandi, atau service_role key yang di-hardcode di sini.
 */

import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv(path.resolve(process.cwd(), '.env.local'));
loadDotEnv(path.resolve(process.cwd(), '.env'));

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_FULL_NAME = (process.env.ADMIN_FULL_NAME || 'Super Admin KDMP Desa Pawidean').trim();

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    'Variabel wajib belum lengkap. Pastikan SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, dan ADMIN_PASSWORD tersedia di .env.local.'
  );
  process.exit(1);
}

const adminHeaders: Record<string, string> = {
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json'
};

interface SupabaseAuthUser {
  id: string;
  email?: string;
}

async function findOrCreateAuthUser(): Promise<SupabaseAuthUser> {
  // 1) Coba buat user baru melalui Supabase Auth Admin API (email langsung terkonfirmasi)
  const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: ADMIN_FULL_NAME, role: 'super_admin' }
    })
  });

  if (createRes.ok) {
    const created = (await createRes.json()) as SupabaseAuthUser;
    console.log(`User Supabase Auth dibuat: ${created.id} (${ADMIN_EMAIL})`);
    return created;
  }

  // 2) Jika email sudah ada di auth.users, ambil user ID-nya lalu pastikan password/email_confirm sinkron
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=200`, {
    method: 'GET',
    headers: adminHeaders
  });
  if (!listRes.ok) {
    const txt = await listRes.text();
    throw new Error(`Gagal memeriksa auth.users: HTTP ${listRes.status} ${txt}`);
  }
  const listData = (await listRes.json()) as { users?: SupabaseAuthUser[] };
  const existing = (listData.users || []).find((u) => (u.email || '').toLowerCase() === ADMIN_EMAIL);
  if (!existing) {
    const errTxt = await createRes.text();
    throw new Error(`Gagal membuat user admin: HTTP ${createRes.status} ${errTxt}`);
  }

  const updateRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(existing.id)}`, {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({
      password: ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: ADMIN_FULL_NAME, role: 'super_admin' }
    })
  });
  if (!updateRes.ok) {
    const txt = await updateRes.text();
    throw new Error(`Gagal memperbarui user admin: HTTP ${updateRes.status} ${txt}`);
  }
  console.log(`User Supabase Auth sudah ada & diperbarui: ${existing.id} (${ADMIN_EMAIL})`);
  return existing;
}

async function upsertPublicAdminProfile(userId: string): Promise<void> {
  // Catatan skema chk_role_unit: untuk role = 'super_admin', unit_id WAJIB NULL
  const payload = [
    {
      id: userId,
      full_name: ADMIN_FULL_NAME,
      email: ADMIN_EMAIL,
      role: 'super_admin',
      unit_id: null,
      is_active: true
    }
  ];

  const res = await fetch(`${SUPABASE_URL}/rest/v1/users?on_conflict=id`, {
    method: 'POST',
    headers: {
      ...adminHeaders,
      Prefer: 'resolution=merge-duplicates,return=representation'
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gagal upsert public.users: HTTP ${res.status} ${txt}`);
  }

  console.log(`Profil public.users berhasil dikaitkan sebagai super_admin (is_active = TRUE, unit_id = NULL).`);
}

async function main(): Promise<void> {
  const user = await findOrCreateAuthUser();
  await upsertPublicAdminProfile(user.id);
  console.log('Selesai! Silakan login di /login, lalu segera ganti kata sandi sementara pada menu Profil & Sandi.');
}

main().catch((err) => {
  console.error('Seed admin gagal:', err instanceof Error ? err.message : err);
  process.exit(1);
});
