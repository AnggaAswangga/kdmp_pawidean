-- ============================================================================
-- SKEMA DATABASE PORTAL KDMP KECAMATAN JATIBARANG — UNIT KDMP PAWIDEAN
-- (PostgreSQL / Supabase — Multi-Storefront & Manajemen Keanggotaan)
-- Dasar Program: Inpres No. 9 Tahun 2025 (Koperasi Desa/Kelurahan Merah Putih)
-- Referensi Komoditas Unggulan IG: ID G 000000205 (DJKI Kemenkum RI)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES (Status & Kategori Terkontrol)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('super_admin', 'unit_admin', 'export_b2b');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE product_category AS ENUM (
    'bibit',
    'buah',
    'olahan',
    'sembako',
    'pupuk_saprotan',
    'apotek'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE document_type AS ENUM (
    'akta_pendirian',
    'nib',
    'npwp',
    'sk_ahu'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE member_gender AS ENUM ('Laki-laki', 'Perempuan');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE member_status AS ENUM ('Aktif', 'Non-Aktif');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE officer_group AS ENUM ('Pengurus', 'Pengawas');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_scheme AS ENUM ('full', 'dp_30');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('qris_unit', 'transfer_bank_unit');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_stage AS ENUM ('full', 'dp_30', 'pelunasan');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'awaiting_verification', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM (
    'pending_payment',
    'awaiting_verification',
    'processing',
    'packing',
    'shipped',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE batch_status AS ENUM ('draft', 'verified', 'recalled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE inquiry_topic AS ENUM (
    'buah_segar',
    'bibit_unggul',
    'olahan_horeca',
    'kemitraan_ekspor',
    'simpan_pinjam',
    'sembako_saprotan',
    'pendaftaran_anggota'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE inquiry_status AS ENUM ('new', 'in_progress', 'quoted', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE post_type AS ENUM ('article', 'gallery', 'testimonial', 'program_page');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. TRIGGER HELPER: updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. TABEL INTI KDMP
-- ----------------------------------------------------------------------------

-- 3.1 Unit KDMP Desa (Multi-Storefront per Desa di Kecamatan Jatibarang)
CREATE TABLE IF NOT EXISTS public.units (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code              TEXT NOT NULL UNIQUE,                  -- contoh: 'KDMP-PAWIDEAN'
  slug              TEXT NOT NULL UNIQUE,                  -- contoh: 'pawidean'
  name              TEXT NOT NULL,
  about             TEXT,
  nik               TEXT UNIQUE,                           -- Nomor Induk Koperasi
  nib               TEXT,                                  -- Nomor Induk Berusaha
  sk_ahu_number     TEXT,                                  -- Nomor SK Kemenkumham (SK AHU)
  deed_number       TEXT,                                  -- Nomor Akta Pendirian
  npwp              TEXT,                                  -- Nomor Pokok Wajib Pajak
  legal_status      TEXT NOT NULL DEFAULT 'Berbadan Hukum',
  founded_date      DATE,
  province          TEXT NOT NULL DEFAULT 'JAWA BARAT',
  regency           TEXT NOT NULL DEFAULT 'KAB. INDRAMAYU',
  district          TEXT NOT NULL DEFAULT 'JATIBARANG',
  village           TEXT NOT NULL,
  postal_code       TEXT,
  address           TEXT NOT NULL,
  latitude          DOUBLE PRECISION,
  longitude         DOUBLE PRECISION,
  kemendagri_code   TEXT,
  whatsapp          TEXT,
  email             TEXT,
  service_hours     TEXT,
  ig_cert_no        TEXT NOT NULL DEFAULT 'ID G 000000205',
  banner_image_url  TEXT,
  avatar_image_url  TEXT,
  qris_image_url    TEXT,
  qris_is_official  BOOLEAN NOT NULL DEFAULT FALSE,
  is_verified       BOOLEAN NOT NULL DEFAULT FALSE,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_units_updated_at ON public.units;
CREATE TRIGGER trg_units_updated_at
  BEFORE UPDATE ON public.units
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.2 Profil Admin & RBAC (terhubung ke Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  phone      TEXT,
  role       user_role NOT NULL,
  unit_id    UUID REFERENCES public.units(id) ON DELETE SET NULL,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_role_unit CHECK (
    (role = 'unit_admin' AND unit_id IS NOT NULL) OR
    (role = 'super_admin' AND unit_id IS NULL) OR
    (role = 'export_b2b')
  )
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.3 Dokumen Legalitas Unit (4 Dokumen Utama + Riwayat Perubahan)
CREATE TABLE IF NOT EXISTS public.unit_documents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  doc_type        document_type NOT NULL,
  entity_name     TEXT NOT NULL,                           -- Nama tertera pada dokumen
  doc_number      TEXT NOT NULL,
  tag             TEXT DEFAULT 'TERKINI',                  -- PEMBENTUKAN, TERBIT OSS, PENGESAHAN, PERUBAHAN
  effective_date  DATE,
  expiry_date     DATE,
  issuer_notes    TEXT,                                    -- Notaris / Instansi penerbit / Alamat
  file_url        TEXT,                                    -- URL di Supabase Storage (bucket privat/terverifikasi)
  file_name       TEXT,
  is_current      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_unit_docs_unit_type ON public.unit_documents (unit_id, doc_type, is_current DESC);

DROP TRIGGER IF EXISTS trg_unit_documents_updated_at ON public.unit_documents;
CREATE TRIGGER trg_unit_documents_updated_at
  BEFORE UPDATE ON public.unit_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.4 Akun Bank Resmi Unit (Mandiri 1340031434763 A.N KOPERASI DESA MERAH PUTIH PAWIDEAN)
CREATE TABLE IF NOT EXISTS public.unit_bank_accounts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  bank_name       TEXT NOT NULL,
  account_number  TEXT NOT NULL,
  account_holder  TEXT NOT NULL,
  branch_notes    TEXT,
  is_primary      BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (unit_id, bank_name, account_number)
);

CREATE INDEX IF NOT EXISTS idx_unit_banks_unit ON public.unit_bank_accounts (unit_id, is_primary DESC);

DROP TRIGGER IF EXISTS trg_unit_bank_accounts_updated_at ON public.unit_bank_accounts;
CREATE TRIGGER trg_unit_bank_accounts_updated_at
  BEFORE UPDATE ON public.unit_bank_accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.5 Susunan Pengurus & Pengawas Unit
CREATE TABLE IF NOT EXISTS public.unit_officers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id       UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  officer_group officer_group NOT NULL DEFAULT 'Pengurus',
  full_name     TEXT NOT NULL,
  position      TEXT NOT NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_unit_officers_unit ON public.unit_officers (unit_id, officer_group, sort_order);

DROP TRIGGER IF EXISTS trg_unit_officers_updated_at ON public.unit_officers;
CREATE TRIGGER trg_unit_officers_updated_at
  BEFORE UPDATE ON public.unit_officers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.6 Enam Layanan Resmi KDMP per Unit
CREATE TABLE IF NOT EXISTS public.unit_services (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  slug            TEXT NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  service_hours   TEXT,
  contact_wa      TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (unit_id, slug)
);

DROP TRIGGER IF EXISTS trg_unit_services_updated_at ON public.unit_services;
CREATE TRIGGER trg_unit_services_updated_at
  BEFORE UPDATE ON public.unit_services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.7 Data Anggota Koperasi (Privat — Hanya Admin Unit & Super Admin)
-- Mendukung identitas wajib: Nama, Tanggal Terdaftar, Jenis Kelamin, No HP
-- serta field kustom fleksibel (JSONB) untuk fitur Customize di halaman Anggota.
CREATE TABLE IF NOT EXISTS public.members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL,                           -- Nama
  registered_at   DATE NOT NULL DEFAULT CURRENT_DATE,      -- Tanggal Terdaftar
  gender          member_gender NOT NULL,                  -- Jenis Kelamin
  phone           TEXT,                                    -- No HP (privat, tidak boleh tampil di halaman publik)
  status          member_status NOT NULL DEFAULT 'Aktif',
  role_label      TEXT DEFAULT 'Anggota',
  address         TEXT,
  custom_fields   JSONB NOT NULL DEFAULT '{}'::jsonb,      -- Kolom tambahan kustom (RT/RW, No Anggota, dll.)
  created_by      UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_unit_status ON public.members (unit_id, status, registered_at DESC);

DROP TRIGGER IF EXISTS trg_members_updated_at ON public.members;
CREATE TRIGGER trg_members_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.8 Katalog Produk Multi-Storefront (Mangga Gedong Gincu + Sembako + Pupuk/Saprotan + Apotek)
CREATE TABLE IF NOT EXISTS public.products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID NOT NULL REFERENCES public.units(id) ON DELETE RESTRICT,
  sku             TEXT UNIQUE,
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL,
  category        product_category NOT NULL,
  grade           TEXT,
  unit_label      TEXT NOT NULL,                           -- 'pohon', 'kg', 'box 5 kg', 'karung', 'paket'
  price           NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
  stock_qty       INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_seasonal     BOOLEAN NOT NULL DEFAULT FALSE,
  is_preorder     BOOLEAN NOT NULL DEFAULT FALSE,
  allow_dp_30     BOOLEAN NOT NULL DEFAULT FALSE,
  is_export_ready BOOLEAN NOT NULL DEFAULT FALSE,
  image_url       TEXT,
  description     TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (unit_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_products_unit_cat ON public.products (unit_id, category) WHERE is_active;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.9 Pesanan (Dikunci ke 1 Unit KDMP)
CREATE TABLE IF NOT EXISTS public.orders (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code         TEXT NOT NULL UNIQUE,                 -- contoh: ORD-PAWIDEAN-20261222-0001
  unit_id            UUID NOT NULL REFERENCES public.units(id) ON DELETE RESTRICT,
  customer_name      TEXT NOT NULL,
  customer_phone     TEXT NOT NULL,
  customer_email     TEXT,
  destination_city   TEXT NOT NULL,
  shipping_address   TEXT,
  courier_name       TEXT,
  tracking_number    TEXT,
  needs_wood_crate   BOOLEAN NOT NULL DEFAULT FALSE,
  subtotal_amount    NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (subtotal_amount >= 0),
  shipping_fee       NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  packing_fee        NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (packing_fee >= 0),
  total_amount       NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  payment_scheme     payment_scheme NOT NULL DEFAULT 'full',
  order_status       order_status NOT NULL DEFAULT 'pending_payment',
  customer_notes     TEXT,
  admin_notes        TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_unit_status ON public.orders (unit_id, order_status, created_at DESC);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.10 Item Pesanan (Dengan Snapshot Harga & Validasi 1 Transaksi = 1 Unit KDMP)
CREATE TABLE IF NOT EXISTS public.order_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id              UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id            UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name_snapshot TEXT NOT NULL,
  unit_snapshot         TEXT NOT NULL,
  unit_price_snapshot   NUMERIC(14, 2) NOT NULL CHECK (unit_price_snapshot >= 0),
  quantity              INTEGER NOT NULL CHECK (quantity > 0),
  line_total            NUMERIC(14, 2) GENERATED ALWAYS AS (unit_price_snapshot * quantity) STORED,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);

CREATE OR REPLACE FUNCTION public.enforce_single_unit_order()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_order_unit_id   UUID;
  v_product_unit_id UUID;
BEGIN
  SELECT unit_id INTO v_order_unit_id FROM public.orders WHERE id = NEW.order_id;
  SELECT unit_id INTO v_product_unit_id FROM public.products WHERE id = NEW.product_id;

  IF v_order_unit_id IS DISTINCT FROM v_product_unit_id THEN
    RAISE EXCEPTION 'Pelanggaran aturan 1 transaksi = 1 unit KDMP: produk bukan milik unit pesanan.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_single_unit_order ON public.order_items;
CREATE TRIGGER trg_enforce_single_unit_order
  BEFORE INSERT OR UPDATE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_unit_order();

-- 3.11 Pembayaran & Bukti Verifikasi (Lunas / DP 30% + Pelunasan)
CREATE TABLE IF NOT EXISTS public.payments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  unit_id          UUID NOT NULL REFERENCES public.units(id) ON DELETE RESTRICT,
  stage            payment_stage NOT NULL,
  method           payment_method NOT NULL,
  amount           NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  proof_url        TEXT,
  status           payment_status NOT NULL DEFAULT 'pending',
  verified_by      UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (order_id, stage)
);

CREATE INDEX IF NOT EXISTS idx_payments_unit_status ON public.payments (unit_id, status);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.12 Batch QR Traceability (Mangga BB/BH/OL-IND & Logistik KDMP SB/HP/SP-JTB)
CREATE TABLE IF NOT EXISTS public.traceability_batches (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code            TEXT NOT NULL UNIQUE,              -- contoh: BB-IND-01, SB-JTB-01, HP-JTB-01
  unit_id               UUID NOT NULL REFERENCES public.units(id) ON DELETE RESTRICT,
  product_id            UUID REFERENCES public.products(id) ON DELETE SET NULL,
  category              product_category NOT NULL,
  ig_certificate_no     TEXT NOT NULL DEFAULT 'ID G 000000205',
  harvest_or_prod_date  DATE NOT NULL,
  origin_location       TEXT,
  quantity_label        TEXT,
  is_export_batch       BOOLEAN NOT NULL DEFAULT FALSE,
  status                batch_status NOT NULL DEFAULT 'draft',
  notes                 TEXT,
  verified_by           UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batches_unit_status ON public.traceability_batches (unit_id, status);

DROP TRIGGER IF EXISTS trg_batches_updated_at ON public.traceability_batches;
CREATE TRIGGER trg_batches_updated_at
  BEFORE UPDATE ON public.traceability_batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.13 Log Pemindaian QR Publik
CREATE TABLE IF NOT EXISTS public.traceability_scans (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id   UUID NOT NULL REFERENCES public.traceability_batches(id) ON DELETE CASCADE,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  region     TEXT,
  user_agent TEXT,
  ip_hash    TEXT
);

CREATE INDEX IF NOT EXISTS idx_scans_batch_time ON public.traceability_scans (batch_id, scanned_at DESC);

-- 3.14 Kotak Masuk Konsultasi, Minat Anggota & RFQ B2B (/b2b & /kontak)
CREATE TABLE IF NOT EXISTS public.inquiries (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id             UUID REFERENCES public.units(id) ON DELETE SET NULL,
  topic               inquiry_topic NOT NULL,
  is_export_rfq       BOOLEAN NOT NULL DEFAULT FALSE,
  sender_name         TEXT NOT NULL,
  sender_phone        TEXT,
  sender_email        TEXT,
  company_name        TEXT,
  destination_country TEXT,
  product_interest    TEXT,
  estimated_volume    TEXT,
  message             TEXT NOT NULL,
  status              inquiry_status NOT NULL DEFAULT 'new',
  assigned_to         UUID REFERENCES public.users(id) ON DELETE SET NULL,
  internal_notes      TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_unit_status ON public.inquiries (unit_id, status, created_at DESC);

DROP TRIGGER IF EXISTS trg_inquiries_updated_at ON public.inquiries;
CREATE TRIGGER trg_inquiries_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.15 CMS Artikel, Galeri, Testimoni & Halaman Program
CREATE TABLE IF NOT EXISTS public.posts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id         UUID REFERENCES public.units(id) ON DELETE SET NULL,
  type            post_type NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  title           TEXT NOT NULL,
  excerpt         TEXT,
  content         TEXT,
  cover_image_url TEXT,
  rating          SMALLINT CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  author_name     TEXT,
  location_label  TEXT,
  is_published    BOOLEAN NOT NULL DEFAULT FALSE,
  published_at    TIMESTAMPTZ,
  created_by      UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_type_pub ON public.posts (type, is_published, published_at DESC);

DROP TRIGGER IF EXISTS trg_posts_updated_at ON public.posts;
CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3.16 Audit Log Perubahan Sensitif
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    UUID REFERENCES public.users(id) ON DELETE SET NULL,
  unit_id     UUID REFERENCES public.units(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id   UUID,
  action      TEXT NOT NULL,
  old_data    JSONB,
  new_data    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON public.audit_logs (created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. FUNGSI HELPER & KEBIJAKAN ROW-LEVEL SECURITY (SUPABASE RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid() AND is_active = TRUE;
$$;

CREATE OR REPLACE FUNCTION public.current_user_unit_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT unit_id FROM public.users WHERE id = auth.uid() AND is_active = TRUE;
$$;

ALTER TABLE public.units                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_documents       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_bank_accounts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_officers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_services        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.traceability_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.traceability_scans   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs           ENABLE ROW LEVEL SECURITY;

-- units
CREATE POLICY units_public_read ON public.units
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() = 'super_admin');
CREATE POLICY units_admin_update_own ON public.units
  FOR UPDATE USING (public.current_user_role() = 'unit_admin' AND id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND id = public.current_user_unit_id());
CREATE POLICY units_super_all ON public.units
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- users
CREATE POLICY users_read_self ON public.users
  FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'super_admin');
CREATE POLICY users_super_all ON public.users
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- unit_documents (metadata legalitas tampil untuk publik; edit hanya admin unit / super_admin)
CREATE POLICY unit_docs_public_read ON public.unit_documents
  FOR SELECT USING (is_current = TRUE OR public.current_user_role() = 'super_admin' OR unit_id = public.current_user_unit_id());
CREATE POLICY unit_docs_unit_manage ON public.unit_documents
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY unit_docs_super_all ON public.unit_documents
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- unit_bank_accounts (rekening resmi aktif boleh dibaca untuk pembayaran; kelola hanya admin)
CREATE POLICY unit_banks_public_read ON public.unit_bank_accounts
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() = 'super_admin' OR unit_id = public.current_user_unit_id());
CREATE POLICY unit_banks_unit_manage ON public.unit_bank_accounts
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY unit_banks_super_all ON public.unit_bank_accounts
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- unit_officers & unit_services
CREATE POLICY unit_officers_public_read ON public.unit_officers
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() = 'super_admin' OR unit_id = public.current_user_unit_id());
CREATE POLICY unit_officers_unit_manage ON public.unit_officers
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY unit_officers_super_all ON public.unit_officers
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

CREATE POLICY unit_services_public_read ON public.unit_services
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() = 'super_admin' OR unit_id = public.current_user_unit_id());
CREATE POLICY unit_services_unit_manage ON public.unit_services
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY unit_services_super_all ON public.unit_services
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- members: PRIVAT KETAT! Publik DILARANG membaca data pribadi anggota (No HP, dll.)
CREATE POLICY members_unit_manage ON public.members
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY members_super_all ON public.members
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- products
CREATE POLICY products_public_read ON public.products
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'export_b2b') OR unit_id = public.current_user_unit_id());
CREATE POLICY products_unit_manage ON public.products
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY products_super_all ON public.products
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- orders & order_items
CREATE POLICY orders_unit_manage ON public.orders
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY orders_super_all ON public.orders
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

CREATE POLICY order_items_access ON public.order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (
          public.current_user_role() = 'super_admin' OR
          (public.current_user_role() = 'unit_admin' AND o.unit_id = public.current_user_unit_id())
        )
    )
  );

-- payments
CREATE POLICY payments_unit_manage ON public.payments
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY payments_super_all ON public.payments
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- traceability_batches & scans
CREATE POLICY batches_public_read ON public.traceability_batches
  FOR SELECT USING (
    status = 'verified' OR
    public.current_user_role() = 'super_admin' OR
    (public.current_user_role() = 'export_b2b' AND is_export_batch = TRUE) OR
    unit_id = public.current_user_unit_id()
  );
CREATE POLICY batches_unit_manage ON public.traceability_batches
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY batches_export_manage ON public.traceability_batches
  FOR UPDATE USING (public.current_user_role() = 'export_b2b' AND is_export_batch = TRUE)
  WITH CHECK (public.current_user_role() = 'export_b2b' AND is_export_batch = TRUE);
CREATE POLICY batches_super_all ON public.traceability_batches
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

CREATE POLICY scans_public_insert ON public.traceability_scans
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY scans_admin_read ON public.traceability_scans
  FOR SELECT USING (
    public.current_user_role() IN ('super_admin', 'export_b2b') OR
    EXISTS (
      SELECT 1 FROM public.traceability_batches b
      WHERE b.id = traceability_scans.batch_id
        AND b.unit_id = public.current_user_unit_id()
    )
  );

-- inquiries
CREATE POLICY inquiries_public_insert ON public.inquiries
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY inquiries_unit_manage ON public.inquiries
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
CREATE POLICY inquiries_export_manage ON public.inquiries
  FOR ALL USING (public.current_user_role() = 'export_b2b' AND (is_export_rfq = TRUE OR topic = 'kemitraan_ekspor'))
  WITH CHECK (public.current_user_role() = 'export_b2b' AND (is_export_rfq = TRUE OR topic = 'kemitraan_ekspor'));
CREATE POLICY inquiries_super_all ON public.inquiries
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- posts & audit_logs
CREATE POLICY posts_public_read ON public.posts
  FOR SELECT USING (is_published = TRUE OR public.current_user_role() = 'super_admin');
CREATE POLICY posts_super_all ON public.posts
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

CREATE POLICY audit_super_read ON public.audit_logs
  FOR SELECT USING (public.current_user_role() = 'super_admin');

-- ----------------------------------------------------------------------------
-- 5. DATA AWAL (SEED) RESMI: KOPERASI DESA MERAH PUTIH PAWIDEAN
-- ----------------------------------------------------------------------------
WITH pawidean AS (
  INSERT INTO public.units (
    code, slug, name, about, nik, nib, sk_ahu_number, deed_number, npwp,
    legal_status, founded_date, province, regency, district, village,
    postal_code, address, latitude, longitude, kemendagri_code,
    is_verified, is_active
  ) VALUES (
    'KDMP-PAWIDEAN', 'pawidean',
    'Koperasi Desa Merah Putih Pawidean',
    'Koperasi Desa Merah Putih Pawidean merupakan unit penggerak ekonomi kerakyatan di Kecamatan Jatibarang, Kabupaten Indramayu yang bergerak di bidang perdagangan, hasil bumi, simpan pinjam, serta 6 layanan dasar KDMP sesuai Inpres No. 9 Tahun 2025.',
    '3212130140003',
    '1507250125545',
    'AHU-0068189.AH.01.29.TAHUN 2025',
    '18',
    '1000000003774766',
    'Berbadan Hukum',
    '2025-06-24',
    'JAWA BARAT', 'KAB. INDRAMAYU', 'JATIBARANG', 'PAWIDEAN',
    '45273', 'Blok Desa RT. 014 RW. 004', -6.43667, 108.29250, '32.12.13.2008',
    TRUE, TRUE
  )
  ON CONFLICT (code) DO UPDATE SET updated_at = NOW()
  RETURNING id
),
seed_bank AS (
  INSERT INTO public.unit_bank_accounts (unit_id, bank_name, account_number, account_holder, branch_notes, is_primary)
  SELECT id, 'Bank Mandiri', '1340031434763', 'KOPERASI DESA MERAH PUTIH PAWIDEAN', 'Rekening Resmi Koperasi Desa Merah Putih Pawidean', TRUE
  FROM pawidean
  ON CONFLICT (unit_id, bank_name, account_number) DO NOTHING
),
seed_docs AS (
  INSERT INTO public.unit_documents (unit_id, doc_type, entity_name, doc_number, tag, effective_date, issuer_notes, file_url, file_name, is_current)
  SELECT p.id, v.doc_type::document_type, 'KOPERASI DESA MERAH PUTIH PAWIDEAN', v.doc_number, v.tag, v.eff_date, v.issuer, v.furl, v.fname, TRUE
  FROM pawidean p
  CROSS JOIN (VALUES
    ('akta_pendirian', '18', 'PEMBENTUKAN', DATE '2025-06-16', 'Notaris Kusni Triharto S.H., M.Kn. (Kab. Indramayu)', '/dokumen/sk-ahu-kdmp-pawidean.pdf', 'Akta_Pendirian_KDMP_Pawidean.pdf'),
    ('nib', '1507250125545', 'TERBIT OSS', NULL, 'Lembaga OSS — Kementerian Investasi/BKPM', '/dokumen/sk-ahu-kdmp-pawidean.pdf', 'NIB_KDMP_Pawidean.pdf'),
    ('npwp', '1000000003774766', 'TERDAFTAR DJP', DATE '2025-07-10', 'KPP Pratama Indramayu — Blok Desa RT. 014 RW. 004, Pawidean, Jatibarang', '/dokumen/npwp-kdmp-pawidean.pdf', 'npwp-kdmp-pawidean.pdf'),
    ('sk_ahu', 'AHU-0068189.AH.01.29.TAHUN 2025', 'PENGESAHAN', DATE '2025-06-24', 'Ditetapkan di Jakarta a.n. Menteri Hukum RI (Dirjen AHU: Widodo)', '/dokumen/sk-ahu-kdmp-pawidean.pdf', 'sk-ahu-kdmp-pawidean.pdf')
  ) AS v(doc_type, doc_number, tag, eff_date, issuer, furl, fname)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.unit_documents d WHERE d.unit_id = p.id AND d.doc_type = v.doc_type::document_type
  )
),
seed_officers AS (
  INSERT INTO public.unit_officers (unit_id, officer_group, full_name, position, sort_order)
  SELECT p.id, v.grp::officer_group, v.nama, v.jabatan, v.ord
  FROM pawidean p
  CROSS JOIN (VALUES
    ('Pengurus', 'Yahya S Tp', 'KETUA', 1),
    ('Pengurus', 'Torih', 'WAKIL KETUA BIDANG USAHA', 2),
    ('Pengurus', 'Ulwiyah', 'WAKIL KETUA BIDANG ANGGOTA', 3),
    ('Pengurus', 'Lutfi Anwar', 'SEKRETARIS', 4),
    ('Pengurus', 'Nurismo M Pd', 'BENDAHARA', 5),
    ('Pengawas', 'Warsono', 'KETUA PENGAWAS', 6),
    ('Pengawas', 'Agus Apriliatno', 'ANGGOTA PENGAWAS', 7),
    ('Pengawas', 'Wartono', 'ANGGOTA PENGAWAS', 8)
  ) AS v(grp, nama, jabatan, ord)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.unit_officers o WHERE o.unit_id = p.id
  )
)
INSERT INTO public.unit_services (unit_id, slug, title, description, sort_order)
SELECT p.id, v.slug, v.title, v.descr, v.ord
FROM pawidean p
CROSS JOIN (VALUES
  ('simpan-pinjam', 'Simpan Pinjam', 'Kredit modal usaha bunga rendah hingga Rp3 miliar (6%/tahun) sesuai skema pembiayaan resmi KDMP.', 1),
  ('sembako-murah', 'Sembako Murah', 'Beras, minyak, gula, dan kebutuhan pokok langsung dari distributor tanpa tengkulak.', 2),
  ('apotek-desa', 'Apotek Desa', 'Obat-obatan esensial dengan harga bersubsidi dan terjangkau bagi masyarakat.', 3),
  ('klinik-kesehatan', 'Klinik Kesehatan', 'Layanan kesehatan dasar terjangkau untuk warga desa di wilayah Kecamatan Jatibarang.', 4),
  ('logistik-panen', 'Logistik Panen', 'Penampungan, distribusi, dan pemasaran hasil pertanian maupun perikanan.', 5),
  ('pupuk-saprotan', 'Pupuk & Saprotan', 'Penyediaan pupuk bersubsidi sesuai Harga Eceran Tertinggi (HET) resmi.', 6)
) AS v(slug, title, descr, ord)
ON CONFLICT (unit_id, slug) DO NOTHING;


-- ============================================================================
-- 6. EKSTENSI CMS REAL-TIME & SINKRONISASI 2-ARAH GOOGLE SHEETS
-- (Sinkron dengan supabase/migrations/20261222_cms_partnerships_sync.sql)
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE partnership_category AS ENUM ('B2B', 'Ekspor', 'Pemasok', 'Komunitas');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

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

CREATE INDEX IF NOT EXISTS idx_partnerships_unit_order ON public.partnerships (unit_id, is_active DESC, sort_order ASC);

DROP TRIGGER IF EXISTS trg_partnerships_updated_at ON public.partnerships;
CREATE TRIGGER trg_partnerships_updated_at
  BEFORE UPDATE ON public.partnerships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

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

CREATE INDEX IF NOT EXISTS idx_sync_logs_recent ON public.sync_logs (created_at DESC, sheet_name, status);

ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS partnerships_public_read ON public.partnerships;
CREATE POLICY partnerships_public_read ON public.partnerships
  FOR SELECT USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'export_b2b') OR unit_id = public.current_user_unit_id());
DROP POLICY IF EXISTS partnerships_unit_manage ON public.partnerships;
CREATE POLICY partnerships_unit_manage ON public.partnerships
  FOR ALL USING (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id())
  WITH CHECK (public.current_user_role() = 'unit_admin' AND unit_id = public.current_user_unit_id());
DROP POLICY IF EXISTS partnerships_super_all ON public.partnerships;
CREATE POLICY partnerships_super_all ON public.partnerships
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

DROP POLICY IF EXISTS sync_logs_admin_read ON public.sync_logs;
CREATE POLICY sync_logs_admin_read ON public.sync_logs
  FOR SELECT USING (public.current_user_role() = 'super_admin' OR (public.current_user_role() = 'unit_admin' AND (unit_id IS NULL OR unit_id = public.current_user_unit_id())));
DROP POLICY IF EXISTS sync_logs_admin_insert ON public.sync_logs;
CREATE POLICY sync_logs_admin_insert ON public.sync_logs
  FOR INSERT WITH CHECK (public.current_user_role() IN ('super_admin', 'unit_admin'));
DROP POLICY IF EXISTS sync_logs_super_all ON public.sync_logs;
CREATE POLICY sync_logs_super_all ON public.sync_logs
  FOR ALL USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.products; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.unit_services; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.partnerships; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.members; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.orders; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.sync_logs; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
