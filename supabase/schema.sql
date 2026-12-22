-- ============================================================================
-- SKEMA DATABASE MANDIRI SUPABASE / POSTGRESQL
-- Portal Resmi KDMP (Koperasi Desa Merah Putih) Desa Pawidean
-- Kecamatan Jatibarang, Kabupaten Indramayu
-- Multi-Role RBAC (super_admin & unit_admin) + RLS + Trigger 1 Transaksi = 1 Unit
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. UNITS (Unit Operasional KDMP Desa Pawidean, Kec. Jatibarang, Kab. Indramayu)
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  village_name text not null,
  address text default 'Blok Desa, Desa Pawidean, Kec. Jatibarang, Kab. Indramayu, Jawa Barat 45273',
  postal_code text default '45273',
  latitude numeric(9,6) default -6.436670,
  longitude numeric(9,6) default 108.292500,
  operating_hours text default 'Senin–Sabtu, 08.00–16.00 WIB',
  whatsapp_number text default '[Nomor WA KDMP Desa Pawidean]',
  qris_image_url text default '[QRIS Resmi KDMP Desa Pawidean]',
  nik_koperasi text,
  legal_sk_ahu text default '[Nomor SK Kemenkum RI]',
  legal_akta text default '[Nomor Akta Pendirian]',
  legal_notary text default '[Nama Notaris]',
  legal_nib text default '[NIB Koperasi]',
  legal_npwp text,
  management_json jsonb default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi aman untuk instance Supabase yang sudah terpasang sebelumnya
alter table public.units
  add column if not exists nik_koperasi text,
  add column if not exists legal_sk_ahu text default '[Nomor SK Kemenkum RI]',
  add column if not exists legal_notary text default '[Nama Notaris]',
  add column if not exists legal_npwp text,
  add column if not exists postal_code text,
  add column if not exists latitude numeric(9,6) default -6.436670,
  add column if not exists longitude numeric(9,6) default 108.292500,
  add column if not exists management_json jsonb default '{}'::jsonb;

-- 2. PROFILES (RBAC Multi-Tenant: super_admin kecamatan & unit_admin desa)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '[Nama Pengurus]',
  role text not null check (role in ('super_admin', 'unit_admin')),
  unit_id uuid references public.units(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint unit_admin_requires_unit check (
    (role = 'super_admin') or (role = 'unit_admin' and unit_id is not null)
  )
);

-- 3. SERVICES (6 Layanan Utama KDMP Desa Pawidean)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sort_order int not null default 1,
  title text not null,
  summary text not null,
  requirements text not null,
  operating_hours text default '[Jam Operasional Layanan]',
  contact_wa text default '[Nomor WA Layanan]',
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 4. CATALOG_ITEMS (Usaha Tani, Buah Segar, Produk UMKM Lokal, Sembako Murah & Pupuk/Saprotan)
create table if not exists public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  unit_id uuid not null references public.units(id) on delete cascade,
  name text not null,
  category text not null check (
    category in ('Bibit & Usaha Tani', 'Buah & Hasil Panen', 'Produk UMKM Lokal', 'Sembako Murah', 'Pupuk & Saprotan')
  ),
  is_mango_ig boolean not null default false,
  price_idr integer not null check (price_idr >= 0),
  unit_label text not null,
  stock integer not null default 0 check (stock >= 0),
  image_webp_url text not null,
  description text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. ORDERS & ORDER_ITEMS (Aturan 1 transaksi = 1 unit KDMP)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  unit_id uuid not null references public.units(id) on delete restrict,
  customer_name text not null,
  customer_wa text not null,
  delivery_note text,
  total_idr integer not null default 0 check (total_idr >= 0),
  status text not null default 'menunggu_konfirmasi' check (
    status in (
      'menunggu_konfirmasi',
      'menunggu_pembayaran',
      'dibayar',
      'diproses',
      'selesai',
      'dibatalkan'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  catalog_item_id uuid not null references public.catalog_items(id) on delete restrict,
  qty integer not null check (qty > 0),
  unit_price_idr integer not null check (unit_price_idr >= 0)
);

-- Trigger wajib: pastikan semua item dalam 1 order berasal dari unit_id yang sama
create or replace function public.enforce_single_unit_order()
returns trigger
language plpgsql
as $$
declare
  v_order_unit uuid;
  v_item_unit uuid;
begin
  select unit_id into v_order_unit from public.orders where id = new.order_id;
  select unit_id into v_item_unit from public.catalog_items where id = new.catalog_item_id;
  if v_order_unit is distinct from v_item_unit then
    raise exception 'Aturan KDMP: 1 transaksi hanya boleh berisi produk dari 1 unit desa yang sama.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_single_unit_order on public.order_items;
create trigger trg_enforce_single_unit_order
before insert or update on public.order_items
for each row execute function public.enforce_single_unit_order();

-- 6. PAYMENTS (Mapping upsert via order_code + stage untuk Google Sheets sync)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_code text not null references public.orders(order_code) on delete cascade,
  unit_id uuid not null references public.units(id) on delete restrict,
  stage text not null check (stage in ('dp', 'pelunasan', 'penuh')),
  method text not null default 'qris' check (method in ('qris', 'transfer', 'tunai')),
  amount_idr integer not null check (amount_idr >= 0),
  status text not null default 'menunggu_verifikasi' check (
    status in ('menunggu_verifikasi', 'terverifikasi', 'ditolak')
  ),
  proof_url text,
  paid_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (order_code, stage)
);

-- 7. QR_BATCHES (Traceability Mangga BB-IND/BH-IND/OL-IND & Logistik SB-JTB/HP-JTB/SP-JTB)
create table if not exists public.qr_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text unique not null,
  unit_id uuid not null references public.units(id) on delete cascade,
  commodity_type text not null,
  product_name text not null,
  harvest_or_release_date date not null,
  quality_grade text not null,
  ig_certificate text,
  supply_chain_notes text not null,
  is_verified boolean not null default true,
  created_at timestamptz not null default now()
);

-- 8. INBOX_RFQ (Pesan Kontak, Minat Anggota Baru, dan RFQ Grosir/Ekspor B2B)
-- Privasi: tidak menyimpan NIK di form publik
create table if not exists public.inbox_rfq (
  id uuid primary key default gen_random_uuid(),
  inquiry_type text not null check (inquiry_type in ('rfq_b2b', 'daftar_anggota', 'aspirasi_kontak')),
  sender_name text not null,
  organization text,
  contact_channel text not null,
  commodity_or_topic text not null,
  estimated_volume text,
  message text not null,
  status text not null default 'baru' check (status in ('baru', 'ditindaklanjuti', 'selesai')),
  created_at timestamptz not null default now()
);

-- 9. CMS_CONTENTS (Berita, Pengumuman & Galeri Kegiatan)
create table if not exists public.cms_contents (
  id uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('artikel', 'galeri')),
  slug text unique not null,
  title text not null,
  category text not null,
  summary text,
  body text,
  image_webp_url text,
  published_at timestamptz not null default now(),
  is_published boolean not null default true
);

-- 10. SYNC_LOGS (Log Sinkronisasi Google Sheets Apps Script)
create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('pull', 'push', 'webhook', 'scheduled_10m')),
  target_table text not null,
  rows_affected integer not null default 0,
  status text not null check (status in ('success', 'error')),
  detail text,
  created_at timestamptz not null default now()
);

-- 11. UNIT_DOCUMENTS (4 Kategori Dokumen Resmi: akta, nib, npwp, sk_ahu + Riwayat Perubahan)
create table if not exists public.unit_documents (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  doc_type text not null check (doc_type in ('akta', 'nib', 'npwp', 'sk_ahu')),
  entity_name text not null,
  doc_number text not null default '',
  tag text default 'TERKINI',
  effective_date text default '-',
  expiry_date text default '-',
  note text default '-',
  file_name text,
  file_url text,
  is_current boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_unit_documents_unit_type on public.unit_documents (unit_id, doc_type);

-- 12. UNIT_BANK_ACCOUNTS (Rekening Bank Resmi Unit Koperasi)
create table if not exists public.unit_bank_accounts (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  bank_name text not null,
  account_number text not null,
  account_holder text not null,
  branch_note text default 'Rekening Resmi Koperasi',
  is_primary boolean not null default false,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_unit_bank_accounts_unit on public.unit_bank_accounts (unit_id);

-- 13. UNIT_MEMBERS (Data Anggota Koperasi — DILINDUNGI RLS, TIDAK BOLEH DIBACA PUBLIK)
create table if not exists public.unit_members (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  full_name text not null,
  registered_date date not null default current_date,
  gender text not null check (gender in ('Laki-laki', 'Perempuan')),
  phone_number text not null default 'Belum diisi',
  status text not null default 'Aktif' check (status in ('Aktif', 'Non-Aktif')),
  role_label text default 'Anggota',
  address_block text default 'Blok Desa Pawidean',
  custom_fields jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_unit_members_unit on public.unit_members (unit_id);

-- 14. UNIT_MEMBER_SETTINGS (Kustomisasi Kolom, Field Identitas Kustom & Privasi HP — Admin Only)
create table if not exists public.unit_member_settings (
  unit_id uuid primary key references public.units(id) on delete cascade,
  visible_columns jsonb not null default '{"nama":true,"tanggalTerdaftar":true,"jenisKelamin":true,"noHp":true,"status":true,"peran":true,"alamat":false}'::jsonb,
  custom_fields jsonb not null default '[]'::jsonb,
  view_mode text not null default 'table' check (view_mode in ('table', 'cards')),
  mask_phone boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- HELPER FUNCTIONS & ROW LEVEL SECURITY (RLS)
-- ============================================================================
create or replace function public.current_user_role()
returns text language sql stable security definer as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_unit_id()
returns uuid language sql stable security definer as $$
  select unit_id from public.profiles where id = auth.uid();
$$;

alter table public.units enable row level security;
alter table public.services enable row level security;
alter table public.catalog_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.qr_batches enable row level security;
alter table public.inbox_rfq enable row level security;
alter table public.cms_contents enable row level security;
alter table public.sync_logs enable row level security;
alter table public.unit_documents enable row level security;
alter table public.unit_bank_accounts enable row level security;
alter table public.unit_members enable row level security;
alter table public.unit_member_settings enable row level security;

-- Public read policies (data publik non-sensitif)
create policy "Public read active units" on public.units for select using (is_active = true);
create policy "Public read active services" on public.services for select using (is_active = true);
create policy "Public read active catalog" on public.catalog_items for select using (is_active = true);
create policy "Public read verified qr" on public.qr_batches for select using (is_verified = true);
create policy "Public read published cms" on public.cms_contents for select using (is_published = true);
create policy "Public read official unit documents" on public.unit_documents for select using (doc_type in ('akta', 'nib', 'npwp', 'sk_ahu'));
create policy "Public read public bank accounts" on public.unit_bank_accounts for select using (is_public = true);
-- CATATAN PRIVASI: public.unit_members dan public.unit_member_settings TIDAK memiliki policy select publik!

-- Public insert policies (form RFQ/kontak & checkout pesanan baru)
create policy "Public submit inquiry" on public.inbox_rfq for insert with check (true);
create policy "Public create order" on public.orders for insert with check (true);
create policy "Public create order items" on public.order_items for insert with check (true);

-- Super Admin policies (full access)
create policy "Super admin all units" on public.units for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all services" on public.services for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all catalog" on public.catalog_items for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all orders" on public.orders for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all payments" on public.payments for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all qr" on public.qr_batches for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all inbox" on public.inbox_rfq for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all cms" on public.cms_contents for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all sync" on public.sync_logs for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all unit documents" on public.unit_documents for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all bank accounts" on public.unit_bank_accounts for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all members" on public.unit_members for all using (public.current_user_role() = 'super_admin');
create policy "Super admin all member settings" on public.unit_member_settings for all using (public.current_user_role() = 'super_admin');

-- Unit Admin policies (hanya data milik unit_id desanya sendiri)
create policy "Unit admin update own unit" on public.units
  for update using (public.current_user_role() = 'unit_admin' and id = public.current_user_unit_id());
create policy "Unit admin manage own catalog" on public.catalog_items
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own orders" on public.orders
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own payments" on public.payments
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own qr" on public.qr_batches
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own documents" on public.unit_documents
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own bank accounts" on public.unit_bank_accounts
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own members" on public.unit_members
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());
create policy "Unit admin manage own member settings" on public.unit_member_settings
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());

-- ============================================================================
-- SEED AWAL: UNIT OPERASIONAL KDMP DESA PAWIDEAN & 6 LAYANAN UTAMA
-- ============================================================================
insert into public.units (
  slug, name, village_name, address, postal_code, latitude, longitude, operating_hours,
  nik_koperasi, legal_nib, legal_npwp, legal_sk_ahu, legal_akta, legal_notary, management_json
) values (
  'pawidean',
  'Koperasi Desa Merah Putih Pawidean',
  'Desa Pawidean',
  'Blok Desa RT. 014 RW. 004, Desa Pawidean, Kec. Jatibarang, Kab. Indramayu, Jawa Barat 45273',
  '45273',
  -6.436670,
  108.292500,
  'Senin–Sabtu, 08.00–16.00 WIB',
  '3212130140003',
  '1507250125545',
  '1000000003774766',
  'AHU-0068189.AH.01.29.TAHUN 2025',
  'Akta No. 18 Tanggal 16 Juni 2025',
  'Kusni Triharto, S.H., M.Kn.',
  '{
    "pengurus": [
      {"name": "Yahya S Tp", "role": "Ketua"},
      {"name": "Torih", "role": "Wakil Ketua Bidang Usaha"},
      {"name": "Ulwiyah", "role": "Wakil Ketua Bidang Anggota"},
      {"name": "Lutfi Anwar", "role": "Sekretaris"},
      {"name": "Nurismo M Pd", "role": "Bendahara"}
    ],
    "pengawas": [
      {"name": "Warsono", "role": "Ketua"},
      {"name": "Agus Apriliatno", "role": "Anggota"},
      {"name": "Wartono", "role": "Anggota"}
    ]
  }'::jsonb
)
on conflict (slug) do update set
  name = excluded.name,
  address = excluded.address,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  nik_koperasi = excluded.nik_koperasi,
  legal_nib = excluded.legal_nib,
  legal_npwp = excluded.legal_npwp,
  legal_sk_ahu = excluded.legal_sk_ahu,
  legal_akta = excluded.legal_akta,
  legal_notary = excluded.legal_notary,
  postal_code = excluded.postal_code,
  management_json = excluded.management_json,
  updated_at = now();

-- Seed 4 Dokumen Resmi, Rekening Bank Mandiri & 8 Anggota Awal Pengurus/Pengawas KDMP Pawidean
do $$
declare
  v_unit_id uuid;
begin
  select id into v_unit_id from public.units where slug = 'pawidean' limit 1;
  if v_unit_id is not null then
    if not exists (select 1 from public.unit_documents where unit_id = v_unit_id) then
      insert into public.unit_documents (unit_id, doc_type, entity_name, doc_number, tag, effective_date, expiry_date, note, file_name, file_url, is_current) values
        (v_unit_id, 'akta', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', '18', 'PEMBENTUKAN', '16 Juni 2025', '-', 'Notaris Kusni Triharto S.H., M.Kn. (Kab. Indramayu)', 'Akta_Pendirian_KDMP_Pawidean.pdf', '/dokumen/sk-ahu-kdmp-pawidean.pdf', true),
        (v_unit_id, 'nib', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', '1507250125545', 'TERBIT OSS', '2025', '-', 'Lembaga OSS — Kementerian Investasi/BKPM', 'NIB_KDMP_Pawidean.pdf', '/dokumen/sk-ahu-kdmp-pawidean.pdf', true),
        (v_unit_id, 'npwp', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', '1000000003774766', 'TERDAFTAR DJP', '10 Juli 2025', '-', 'KPP Pratama Indramayu — Blok Desa RT. 014 RW. 004, Pawidean, Jatibarang', 'npwp-kdmp-pawidean.pdf', '/dokumen/npwp-kdmp-pawidean.pdf', true),
        (v_unit_id, 'sk_ahu', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', 'AHU-0068189.AH.01.29.TAHUN 2025', 'PENGESAHAN', '24 Juni 2025', '-', 'Ditetapkan di Jakarta — a.n. Menteri Hukum RI (Dirjen AHU: Widodo)', 'sk-ahu-kdmp-pawidean.pdf', '/dokumen/sk-ahu-kdmp-pawidean.pdf', true);
    end if;

    if not exists (select 1 from public.unit_bank_accounts where unit_id = v_unit_id) then
      insert into public.unit_bank_accounts (unit_id, bank_name, account_number, account_holder, branch_note, is_primary, is_public) values
        (v_unit_id, 'Bank Mandiri', '1340031434763', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', 'Rekening Resmi Utama KDMP Desa Pawidean', true, true);
    end if;

    if not exists (select 1 from public.unit_members where unit_id = v_unit_id) then
      insert into public.unit_members (unit_id, full_name, registered_date, gender, phone_number, status, role_label, address_block) values
        (v_unit_id, 'Yahya S Tp', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Ketua Pengurus', 'Blok Desa Pawidean'),
        (v_unit_id, 'Torih', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Wakil Ketua Bidang Usaha', 'Blok Desa Pawidean'),
        (v_unit_id, 'Ulwiyah', '2025-06-24', 'Perempuan', 'Belum diisi', 'Aktif', 'Wakil Ketua Bidang Anggota', 'Blok Desa Pawidean'),
        (v_unit_id, 'Lutfi Anwar', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Sekretaris', 'Blok Desa Pawidean'),
        (v_unit_id, 'Nurismo M Pd', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Bendahara', 'Blok Desa Pawidean'),
        (v_unit_id, 'Warsono', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Ketua Pengawas', 'Blok Desa Pawidean'),
        (v_unit_id, 'Agus Apriliatno', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Anggota Pengawas', 'Blok Desa Pawidean'),
        (v_unit_id, 'Wartono', '2025-06-24', 'Laki-laki', 'Belum diisi', 'Aktif', 'Anggota Pengawas', 'Blok Desa Pawidean');
    end if;

    insert into public.unit_member_settings (unit_id) values (v_unit_id)
    on conflict (unit_id) do nothing;
  end if;
end $$;

insert into public.services (slug, sort_order, title, summary, requirements) values
  ('simpan-pinjam', 1, 'Simpan Pinjam (Himbara 6%/Tahun)', 'Pembiayaan usaha bunga 6% per tahun melalui dukungan Bank Himbara (BRI, BNI, Mandiri, BSI) yang terintegrasi dengan sistem digital Simkopdes.', 'Anggota aktif KDMP Desa Pawidean; verifikasi kelayakan usaha melalui pengurus dan pencatatan digital Simkopdes.'),
  ('usaha-tani-panen', 2, 'Usaha Tani & Hasil Panen', 'Pengelolaan, penampungan, sortasi, distribusi, dan pemasaran hasil panen petani Desa Pawidean termasuk komoditas unggulan Indramayu.', 'Petani mitra dan anggota Desa Pawidean mendaftarkan jadwal serta estimasi panen di gerai operasional area Lapangan Bola Desa Pawidean.'),
  ('sembako-murah', 3, 'Sembako Murah Tanpa Tengkulak', 'Penyediaan beras, minyak goreng, gula, dan kebutuhan pokok berkualitas dengan harga terjangkau langsung dari distributor resmi tanpa tengkulak.', 'Terbuka bagi anggota dan seluruh warga Desa Pawidean di gerai sekitar area Lapangan Bola Desa Pawidean.'),
  ('umkm-lokal', 4, 'Pengelolaan Produk UMKM Lokal', 'Kurasi, pembinaan mutu, pengemasan, dan pemasaran produk UMKM warga Desa Pawidean termasuk aneka olahan pangan dan kerajinan desa.', 'Pelaku UMKM warga Desa Pawidean mendaftarkan sampel produk dan informasi produksi ke pengurus KDMP Desa Pawidean.'),
  ('pupuk-saprotan', 5, 'Pupuk & Saprotan (HET)', 'Penyediaan pupuk bersubsidi sesuai Harga Eceran Tertinggi (HET) resmi dan sarana produksi pertanian bagi kelompok tani Desa Pawidean.', 'Mengikuti alokasi resmi penyaluran pupuk bersubsidi (e-RDKK) dan ketentuan kelompok tani Desa Pawidean.'),
  ('kesehatan-desa', 6, 'Apotek & Layanan Kesehatan Desa', 'Dukungan akses obat esensial bersubsidi dan layanan kesehatan dasar terjangkau sebagai bagian dari program nasional Koperasi Desa Merah Putih.', 'Pelayanan terjadwal di titik layanan KDMP Desa Pawidean sesuai koordinasi pemerintah desa dan tenaga kesehatan.')
on conflict (slug) do nothing;
