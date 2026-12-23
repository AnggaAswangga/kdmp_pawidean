-- ============================================================================
-- Kaitan User Supabase Auth -> public.users sebagai Super Admin KDMP
-- ============================================================================
-- LANGKAH MANUAL (Supabase Dashboard — Tanpa Hardcode Password di Repo):
-- 1. Buka Supabase Dashboard -> Authentication -> Providers -> Email:
--    Nonaktifkan "Allow new users to sign up" (jika hanya admin yang login via Supabase Auth).
-- 2. Buka Authentication -> Users -> Add User -> Create new user:
--    - Masukkan Email admin terdaftar & kata sandi sementara
--    - Centang "Auto Confirm User" -> Klik "Create user"
-- 3. Jalankan query SQL di bawah ini di Supabase SQL Editor (ganti <EMAIL_ADMIN>
--    dengan email user yang baru dibuat di langkah 2):
-- ============================================================================

INSERT INTO public.users (id, full_name, email, role, unit_id, is_active)
SELECT
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', 'Super Admin KDMP Desa Pawidean'),
  au.email,
  'super_admin'::user_role,
  NULL, -- Wajib NULL sesuai constraint chk_role_unit untuk super_admin
  TRUE
FROM auth.users au
WHERE lower(au.email) = lower('<EMAIL_ADMIN>')
ON CONFLICT (id) DO UPDATE SET
  role = 'super_admin'::user_role,
  unit_id = NULL,
  is_active = TRUE,
  updated_at = NOW();

-- Verifikasi akun admin yang aktif:
SELECT id, full_name, email, role, unit_id, is_active
FROM public.users
WHERE role IN ('super_admin', 'unit_admin');
