// Auto-aligned TypeScript definitions for kdmp_pawidean_schema.sql (Supabase / PostgreSQL)

export type UserRole = 'super_admin' | 'unit_admin' | 'export_b2b';
export type ProductCategory = 'bibit' | 'buah' | 'olahan' | 'sembako' | 'pupuk_saprotan' | 'apotek';
export type DocumentType = 'akta_pendirian' | 'nib' | 'npwp' | 'sk_ahu';
export type MemberGender = 'Laki-laki' | 'Perempuan';
export type MemberStatus = 'Aktif' | 'Non-Aktif';
export type OfficerGroup = 'Pengurus' | 'Pengawas';
export type PaymentScheme = 'full' | 'dp_30';
export type PaymentMethod = 'qris_unit' | 'transfer_bank_unit';
export type PaymentStage = 'full' | 'dp_30' | 'pelunasan';
export type PaymentStatus = 'pending' | 'awaiting_verification' | 'verified' | 'rejected';
export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_verification'
  | 'processing'
  | 'packing'
  | 'shipped'
  | 'completed'
  | 'cancelled';
export type BatchStatus = 'draft' | 'verified' | 'recalled';
export type InquiryTopic =
  | 'buah_segar'
  | 'bibit_unggul'
  | 'olahan_horeca'
  | 'kemitraan_ekspor'
  | 'simpan_pinjam'
  | 'sembako_saprotan'
  | 'pendaftaran_anggota';
export type InquiryStatus = 'new' | 'in_progress' | 'quoted' | 'closed';
export type PostType = 'article' | 'gallery' | 'testimonial' | 'program_page';
export type PartnershipCategory = 'B2B' | 'Ekspor' | 'Pemasok' | 'Komunitas';
export type SyncSource = 'admin' | 'sheets';
export type SyncSheetName = 'catalog_items' | 'services' | 'partnerships' | 'members' | 'orders' | 'sync_logs';
export type SyncDirection = 'admin_to_sheets' | 'sheets_to_admin' | 'scheduled_pull' | 'manual_bulk';
export type SyncAction = 'create' | 'update' | 'upsert' | 'delete' | 'soft_delete' | 'pull' | 'bulk_push';
export type SyncStatus = 'pending' | 'success' | 'failed' | 'skipped_echo' | 'skipped_stale';

export interface UnitRow {
  id: string;
  code: string;
  slug: string;
  name: string;
  about: string | null;
  nik: string | null;
  nib: string | null;
  sk_ahu_number: string | null;
  deed_number: string | null;
  npwp: string | null;
  legal_status: string;
  founded_date: string | null;
  province: string;
  regency: string;
  district: string;
  village: string;
  postal_code: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  kemendagri_code: string | null;
  whatsapp: string | null;
  email: string | null;
  service_hours: string | null;
  ig_cert_no: string;
  banner_image_url: string | null;
  avatar_image_url: string | null;
  qris_image_url: string | null;
  qris_is_official: boolean;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  unit_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UnitDocumentRow {
  id: string;
  unit_id: string;
  doc_type: DocumentType;
  entity_name: string;
  doc_number: string;
  tag: string | null;
  effective_date: string | null;
  expiry_date: string | null;
  issuer_notes: string | null;
  file_url: string | null;
  file_name: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export interface UnitBankAccountRow {
  id: string;
  unit_id: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
  branch_notes: string | null;
  is_primary: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UnitOfficerRow {
  id: string;
  unit_id: string;
  officer_group: OfficerGroup;
  full_name: string;
  position: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UnitServiceRow {
  id: string;
  unit_id: string;
  slug: string;
  title: string;
  icon: string;
  badge: string | null;
  description: string;
  requirements: string | null;
  service_hours: string | null;
  contact_wa: string | null;
  sort_order: number;
  is_active: boolean;
  sync_source: SyncSource;
  created_at: string;
  updated_at: string;
}

export interface PartnershipRow {
  id: string;
  unit_id: string;
  name: string;
  category: PartnershipCategory;
  logo_url: string | null;
  description: string | null;
  website_url: string | null;
  sort_order: number;
  is_active: boolean;
  sync_source: SyncSource;
  created_at: string;
  updated_at: string;
}

export interface SyncLogRow {
  id: string;
  unit_id: string | null;
  direction: SyncDirection;
  sheet_name: SyncSheetName | string;
  record_id: string | null;
  action: SyncAction;
  sync_source: SyncSource;
  status: SyncStatus;
  retry_count: number;
  http_status: number | null;
  payload: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
}

export interface MemberRow {
  id: string;
  unit_id: string;
  full_name: string;
  registered_at: string;
  gender: MemberGender;
  phone: string | null;
  status: MemberStatus;
  role_label: string | null;
  address: string | null;
  custom_fields: Record<string, string>;
  sync_source: SyncSource;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  unit_id: string;
  sku: string | null;
  name: string;
  slug: string;
  category: ProductCategory;
  grade: string | null;
  unit_label: string;
  price: number;
  stock_qty: number;
  is_seasonal: boolean;
  is_preorder: boolean;
  allow_dp_30: boolean;
  is_export_ready: boolean;
  image_url: string | null;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  sync_source: SyncSource;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_code: string;
  unit_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  destination_city: string;
  shipping_address: string | null;
  courier_name: string | null;
  tracking_number: string | null;
  needs_wood_crate: boolean;
  subtotal_amount: number;
  shipping_fee: number;
  packing_fee: number;
  total_amount: number;
  payment_scheme: PaymentScheme;
  order_status: OrderStatus;
  customer_notes: string | null;
  admin_notes: string | null;
  sync_source: SyncSource;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  order_id: string;
  unit_id: string;
  stage: PaymentStage;
  method: PaymentMethod;
  amount: number;
  proof_url: string | null;
  status: PaymentStatus;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TraceabilityBatchRow {
  id: string;
  batch_code: string;
  unit_id: string;
  product_id: string | null;
  category: ProductCategory;
  ig_certificate_no: string;
  harvest_or_prod_date: string;
  origin_location: string | null;
  quantity_label: string | null;
  is_export_batch: boolean;
  status: BatchStatus;
  notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryRow {
  id: string;
  unit_id: string | null;
  topic: InquiryTopic;
  is_export_rfq: boolean;
  sender_name: string;
  sender_phone: string | null;
  sender_email: string | null;
  company_name: string | null;
  destination_country: string | null;
  product_interest: string | null;
  estimated_volume: string | null;
  message: string;
  status: InquiryStatus;
  assigned_to: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PostRow {
  id: string;
  unit_id: string | null;
  type: PostType;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  cover_image_url: string | null;
  rating: number | null;
  author_name: string | null;
  location_label: string | null;
  is_published: boolean;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      units: { Row: UnitRow; Insert: Partial<UnitRow>; Update: Partial<UnitRow> };
      users: { Row: UserProfileRow; Insert: Partial<UserProfileRow>; Update: Partial<UserProfileRow> };
      unit_documents: { Row: UnitDocumentRow; Insert: Partial<UnitDocumentRow>; Update: Partial<UnitDocumentRow> };
      unit_bank_accounts: { Row: UnitBankAccountRow; Insert: Partial<UnitBankAccountRow>; Update: Partial<UnitBankAccountRow> };
      unit_officers: { Row: UnitOfficerRow; Insert: Partial<UnitOfficerRow>; Update: Partial<UnitOfficerRow> };
      unit_services: { Row: UnitServiceRow; Insert: Partial<UnitServiceRow>; Update: Partial<UnitServiceRow> };
      partnerships: { Row: PartnershipRow; Insert: Partial<PartnershipRow>; Update: Partial<PartnershipRow> };
      sync_logs: { Row: SyncLogRow; Insert: Partial<SyncLogRow>; Update: Partial<SyncLogRow> };
      members: { Row: MemberRow; Insert: Partial<MemberRow>; Update: Partial<MemberRow> };
      products: { Row: ProductRow; Insert: Partial<ProductRow>; Update: Partial<ProductRow> };
      orders: { Row: OrderRow; Insert: Partial<OrderRow>; Update: Partial<OrderRow> };
      order_items: { Row: OrderItemRow; Insert: Partial<OrderItemRow>; Update: Partial<OrderItemRow> };
      payments: { Row: PaymentRow; Insert: Partial<PaymentRow>; Update: Partial<PaymentRow> };
      traceability_batches: { Row: TraceabilityBatchRow; Insert: Partial<TraceabilityBatchRow>; Update: Partial<TraceabilityBatchRow> };
      inquiries: { Row: InquiryRow; Insert: Partial<InquiryRow>; Update: Partial<InquiryRow> };
      posts: { Row: PostRow; Insert: Partial<PostRow>; Update: Partial<PostRow> };
    };
  };
}
