-- ============================================================================
-- MIGRASI SUPABASE: PROFIL UNIT, 4 DOKUMEN RESMI, AKUN BANK & MANAJEMEN ANGGOTA
-- Koperasi Desa Merah Putih (KDMP) Pawidean — Kec. Jatibarang, Kab. Indramayu
-- ============================================================================

alter table public.units
  add column if not exists nik_koperasi text,
  add column if not exists legal_npwp text,
  add column if not exists legal_sk_ahu text,
  add column if not exists legal_notary text,
  add column if not exists postal_code text,
  add column if not exists latitude numeric(9,6) default -6.436670,
  add column if not exists longitude numeric(9,6) default 108.292500,
  add column if not exists management_json jsonb default '{}'::jsonb;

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

create table if not exists public.unit_member_settings (
  unit_id uuid primary key references public.units(id) on delete cascade,
  visible_columns jsonb not null default '{"nama":true,"tanggalTerdaftar":true,"jenisKelamin":true,"noHp":true,"status":true,"peran":true,"alamat":false}'::jsonb,
  custom_fields jsonb not null default '[]'::jsonb,
  view_mode text not null default 'table' check (view_mode in ('table', 'cards')),
  mask_phone boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.unit_documents enable row level security;
alter table public.unit_bank_accounts enable row level security;
alter table public.unit_members enable row level security;
alter table public.unit_member_settings enable row level security;

drop policy if exists "Public read official unit documents" on public.unit_documents;
create policy "Public read official unit documents" on public.unit_documents
  for select using (doc_type in ('akta', 'nib', 'npwp', 'sk_ahu'));

drop policy if exists "Public read public bank accounts" on public.unit_bank_accounts;
create policy "Public read public bank accounts" on public.unit_bank_accounts
  for select using (is_public = true);

drop policy if exists "Super admin all unit documents" on public.unit_documents;
create policy "Super admin all unit documents" on public.unit_documents
  for all using (public.current_user_role() = 'super_admin');

drop policy if exists "Super admin all bank accounts" on public.unit_bank_accounts;
create policy "Super admin all bank accounts" on public.unit_bank_accounts
  for all using (public.current_user_role() = 'super_admin');

drop policy if exists "Super admin all members" on public.unit_members;
create policy "Super admin all members" on public.unit_members
  for all using (public.current_user_role() = 'super_admin');

drop policy if exists "Super admin all member settings" on public.unit_member_settings;
create policy "Super admin all member settings" on public.unit_member_settings
  for all using (public.current_user_role() = 'super_admin');

drop policy if exists "Unit admin manage own documents" on public.unit_documents;
create policy "Unit admin manage own documents" on public.unit_documents
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());

drop policy if exists "Unit admin manage own bank accounts" on public.unit_bank_accounts;
create policy "Unit admin manage own bank accounts" on public.unit_bank_accounts
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());

drop policy if exists "Unit admin manage own members" on public.unit_members;
create policy "Unit admin manage own members" on public.unit_members
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());

drop policy if exists "Unit admin manage own member settings" on public.unit_member_settings;
create policy "Unit admin manage own member settings" on public.unit_member_settings
  for all using (public.current_user_role() = 'unit_admin' and unit_id = public.current_user_unit_id());

insert into public.units (
  slug, name, village_name, address, postal_code, latitude, longitude,
  nik_koperasi, legal_nib, legal_npwp, legal_akta, legal_sk_ahu, legal_notary, management_json
) values (
  'pawidean',
  'Koperasi Desa Merah Putih Pawidean',
  'Desa Pawidean',
  'Blok Desa RT. 014 RW. 004, Desa Pawidean, Kec. Jatibarang, Kab. Indramayu, Jawa Barat 45273',
  '45273',
  -6.436670,
  108.292500,
  '3212130140003',
  '1507250125545',
  '1000000003774766',
  'Akta No. 18 Tanggal 16 Juni 2025',
  'AHU-0068189.AH.01.29.TAHUN 2025',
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
  village_name = excluded.village_name,
  address = excluded.address,
  postal_code = excluded.postal_code,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  nik_koperasi = excluded.nik_koperasi,
  legal_nib = excluded.legal_nib,
  legal_npwp = excluded.legal_npwp,
  legal_akta = excluded.legal_akta,
  legal_sk_ahu = excluded.legal_sk_ahu,
  legal_notary = excluded.legal_notary,
  management_json = excluded.management_json,
  updated_at = now();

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
    else
      update public.unit_documents
      set
        doc_number = '1000000003774766',
        tag = 'TERDAFTAR DJP',
        effective_date = '10 Juli 2025',
        note = 'KPP Pratama Indramayu — Blok Desa RT. 014 RW. 004, Pawidean, Jatibarang',
        file_name = 'npwp-kdmp-pawidean.pdf',
        file_url = '/dokumen/npwp-kdmp-pawidean.pdf',
        updated_at = now()
      where unit_id = v_unit_id and doc_type = 'npwp' and coalesce(doc_number, '') = '';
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
