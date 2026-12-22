-- ============================================================================
-- MIGRASI SUPABASE: PROFIL LEMBAGA & LEGALITAS KDMP DESA PAWIDEAN
-- Menambahkan NIK Koperasi, SK AHU, Notaris, Kode Pos & Struktur Pengurus/Pengawas
-- ============================================================================

alter table public.units
  add column if not exists nik_koperasi text,
  add column if not exists legal_sk_ahu text,
  add column if not exists legal_notary text,
  add column if not exists postal_code text,
  add column if not exists management_json jsonb default '{}'::jsonb;

insert into public.units (
  slug, name, village_name, address, postal_code,
  nik_koperasi, legal_nib, legal_akta, legal_sk_ahu, legal_notary, management_json
) values (
  'pawidean',
  'Koperasi Desa Merah Putih Pawidean',
  'Desa Pawidean',
  'Blok Desa, Pawidean, Kec. Jatibarang, Kab. Indramayu, Jawa Barat',
  '45273',
  '3212130140003',
  '1907250125545',
  'Akta No. 18 Tanggal 16 Juni 2025',
  'AHU-0068189.AH.01.29.TAHUN 2025',
  'Kusni Triharto, S.H., M.Kn.',
  '{
    "pengurus": [
      {"name": "Yahya S.Tp", "role": "Ketua"},
      {"name": "Torih", "role": "Wakil Ketua Bidang Usaha"},
      {"name": "Ulwiyah", "role": "Wakil Ketua Bidang Anggota"},
      {"name": "Lutfi Anwar", "role": "Sekretaris"},
      {"name": "Nurismo M.Pd", "role": "Bendahara"}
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
  nik_koperasi = excluded.nik_koperasi,
  legal_nib = excluded.legal_nib,
  legal_akta = excluded.legal_akta,
  legal_sk_ahu = excluded.legal_sk_ahu,
  legal_notary = excluded.legal_notary,
  postal_code = excluded.postal_code,
  management_json = excluded.management_json,
  updated_at = now();
