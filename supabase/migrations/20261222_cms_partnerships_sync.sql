-- ============================================================================
-- MIGRASI CMS REAL-TIME & SINKRONISASI 2-ARAH GOOGLE SHEETS — KDMP PAWIDEAN
-- Menambahkan:
--   1. ENUM partnership_category, tabel public.partnerships + RLS + seed
--   2. Tabel public.sync_logs + RLS (riwayat push/pull & retry)
--   3. Kolom sync_source, sort_order, & field CMS pada products, unit_services,
--      members, dan orders (anti infinite-loop: 'admin' | 'sheets')
--   4. Aktivasi publikasi Supabase Realtime untuk Dashboard Admin CMS
-- ============================================================================

-- 1. ENUM KATEGORI KEMITRAAN
DO $$ BEGIN
  CREATE TYPE partnership_category AS ENUM ('B2B', 'Ekspor', 'Pemasok', 'Komunitas');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. TAMBAHAN KOLOM CMS & ANTI-LOOP SYNC PADA TABEL EXISTING
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sync_source TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets'));

ALTER TABLE public.unit_services
  ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT 'grid-2x2',
  ADD COLUMN IF NOT EXISTS badge TEXT,
  ADD COLUMN IF NOT EXISTS requirements TEXT,
  ADD COLUMN IF NOT EXISTS sync_source TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets'));

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS sync_source TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS sync_source TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets'));

-- 3. TABEL DAFTAR KEMITRAAN (public.partnerships)
CREATE TABLE IF NOT EXISTS public.partnerships (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id      UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  category     partnership_category NOT NULL DEFAULT 'B2B',
  logo_url     TEXT,
  description  TEXT,
  website_url  TEXT,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  sync_source  TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partnerships_unit_order
  ON public.partnerships (unit_id, is_active DESC, sort_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_partnerships_updated_at ON public.partnerships;
CREATE TRIGGER trg_partnerships_updated_at
  BEFORE UPDATE ON public.partnerships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. TABEL RIWAYAT SINKRONISASI 2-ARAH (public.sync_logs)
CREATE TABLE IF NOT EXISTS public.sync_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id       UUID REFERENCES public.units(id) ON DELETE SET NULL,
  direction     TEXT NOT NULL CHECK (direction IN ('admin_to_sheets', 'sheets_to_admin', 'scheduled_pull', 'manual_bulk')),
  sheet_name    TEXT NOT NULL,
  record_id     TEXT,
  action        TEXT NOT NULL CHECK (action IN ('create', 'update', 'upsert', 'delete', 'soft_delete', 'pull', 'bulk_push')),
  sync_source   TEXT NOT NULL DEFAULT 'admin' CHECK (sync_source IN ('admin', 'sheets')),
  status        TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('pending', 'success', 'failed', 'skipped_echo', 'skipped_stale')),
  retry_count   INTEGER NOT NULL DEFAULT 0,
  http_status   INTEGER,
  payload       JSONB,
  error_message TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_recent
  ON public.sync_logs (created_at DESC, sheet_name, status);

-- 5. ROW-LEVEL SECURITY (RLS)
ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partnerships_public_read ON public.partnerships;
CREATE POLICY partnerships_public_read ON public.partnerships
  FOR SELECT USING (
    is_active = TRUE OR
    public.current_user_role() IN ('super_admin', 'export_b2b') OR
    unit_id = public.current_user_unit_id()
  );

DROP POLICY IF EXISTS partnerships_unit_manage ON public.partnerships;
CREATE POLICY partnerships_unit_manage ON public.partnerships
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());

DROP POLICY IF EXISTS partnerships_super_all ON public.partnerships;
CREATE POLICY partnerships_super_all ON public.partnerships
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- sync_logs: HANYA untuk admin (service_role melewati RLS untuk webhook)
DROP POLICY IF EXISTS sync_logs_admin_read ON public.sync_logs;
CREATE POLICY sync_logs_admin_read ON public.sync_logs
  FOR SELECT USING (
    public.current_user_role() = 'super_admin' OR
    (public.current_user_role() = 'unit_admin' AND (unit_id IS NULL OR unit_id = public.current_user_unit_id()))
  );

DROP POLICY IF EXISTS sync_logs_admin_insert ON public.sync_logs;
CREATE POLICY sync_logs_admin_insert ON public.sync_logs
  FOR INSERT WITH CHECK (
    public.current_user_role() IN ('super_admin', 'unit_admin')
  );

DROP POLICY IF EXISTS sync_logs_super_all ON public.sync_logs;
CREATE POLICY sync_logs_super_all ON public.sync_logs
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- 6. AKTIVASI SUPABASE REALTIME UNTUK DASHBOARD ADMIN CMS
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.unit_services;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.partnerships;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.members;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.sync_logs;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 7. DATA AWAL (SEED) KEMITRAAN RESMI KDMP DESA PAWIDEAN
WITH pawidean AS (
  SELECT id FROM public.units WHERE slug = 'pawidean' LIMIT 1
)
INSERT INTO public.partnerships (unit_id, name, category, logo_url, description, website_url, sort_order, is_active, sync_source)
SELECT p.id, v.name, v.cat::partnership_category, v.logo, v.descr, v.url, v.ord, TRUE, 'admin'
FROM pawidean p
CROSS JOIN (VALUES
  ('Bank Himbara (BRI, BNI, Mandiri, BSI)', 'B2B', 'Logo_Koperasi_Desa_Merah_Putih.webp', 'Dukungan akses pembiayaan modal koperasi & anggota dengan bunga ringan 6% per tahun serta rekening resmi operasional Bank Mandiri.', 'https://bankmandiri.co.id', 1),
  ('Platform Digital Simkopdes', 'Komunitas', 'Logo_Koperasi_Desa_Merah_Putih.webp', 'Integrasi pencatatan kelembagaan, simpan pinjam, dan tata kelola koperasi desa secara digital dan akuntabel.', 'https://kop.go.id', 2),
  ('Ekosistem Mangga Gedong Gincu Indramayu (IG ID G 000000205)', 'Ekspor', 'assets/buah.webp', 'Sinergi pemasaran, sortasi mutu, dan QR Traceability komoditas unggulan Mangga Gedong Gincu bersertifikat Indikasi Geografis DJKI Kemenkum RI.', 'https://websitemanggagincuindramayu.vercel.app', 3),
  ('Kelompok Tani & Distributor Pangan Desa Pawidean', 'Pemasok', 'assets/sembako.webp', 'Kemitraan pemasok kebutuhan pokok langsung distributor tanpa tengkulak serta penyerapan hasil panen petani dan UMKM lokal Desa Pawidean.', '', 4)
) AS v(name, cat, logo, descr, url, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM public.partnerships x WHERE x.unit_id = p.id AND x.name = v.name
);
