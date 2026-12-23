// ============================================================================
// KDMP Desa Pawidean — State, Grounded Data & Supabase Client
// 100% aligned with supabase/kdmp_pawidean_schema.sql (13 app tables + RLS)
// ============================================================================

export function toAbsAsset(path) {
  if (!path || typeof path !== 'string') return '';
  if (/^(https?:|data:|blob:|\/)/i.test(path)) return path;
  return '/' + path.replace(/^\.?\//, '');
}

export const ASSETS = {
  hero: '/assets/hero.webp',
  heroMobile: '/assets/hero-mobile.webp',
  bibit: '/assets/bibit.webp',
  buah: '/assets/buah.webp',
  olahan: '/assets/olahan.webp',
  sembako: '/assets/sembako.webp',
  logo: '/Logo_Koperasi_Desa_Merah_Putih.webp',
  logoSm: '/Logo_Koperasi_Desa_Merah_Putih-sm.webp',
  struktur: '/Stuktur%20Kepengurusan.webp'
};

export const I18N = {
  id: {
    nav_home: 'Beranda', nav_about: 'Tentang', nav_services: 'Layanan', nav_catalog: 'Katalog',
    nav_units: 'Gerai Desa', nav_trace: 'Trace QR', nav_b2b: 'B2B', nav_gallery: 'Galeri',
    nav_news: 'Artikel', nav_contact: 'Kontak', cta_join: 'Gabung / Kemitraan',
    hero_badge: 'Musdesus Mei 2025 · Inpres No. 9 Tahun 2025',
    hero_title: 'Koperasi Desa Merah Putih Desa Pawidean',
    hero_desc: 'Koperasi resmi warga Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu. Kami melayani simpan pinjam Bank Himbara bunga 6% per tahun, pengelolaan hasil panen, sembako murah tanpa tengkulak, dan pemasaran produk UMKM lokal yang terhubung ke Simkopdes.',
    btn_services: 'Lihat 6 Layanan Koperasi',
    btn_catalog: 'Belanja Katalog Desa',
    btn_trace: 'Cek QR Traceability'
  },
  en: {
    nav_home: 'Home', nav_about: 'About', nav_services: 'Services', nav_catalog: 'Catalog',
    nav_units: 'Village Outlet', nav_trace: 'QR Trace', nav_b2b: 'B2B', nav_gallery: 'Gallery',
    nav_news: 'News', nav_contact: 'Contact', cta_join: 'Join / Partner',
    hero_badge: 'Special Village Assembly May 2025 · Presidential Instruction No. 9/2025',
    hero_title: 'Merah Putih Village Cooperative of Pawidean',
    hero_desc: 'Official village cooperative in Pawidean, Jatibarang, Indramayu. We provide 6% annual Himbara savings and loans, harvest logistics, direct affordable staples without middlemen, and local MSME distribution connected to Simkopdes.',
    btn_services: 'Explore 6 Services',
    btn_catalog: 'Shop Village Catalog',
    btn_trace: 'Verify QR Batch'
  }
};

export const DOC_CATEGORIES = [
  { id: 'akta_pendirian', label: 'Akta Pendirian', icon: 'scroll-text', desc: 'Akta notaris pendirian Koperasi Desa Merah Putih Pawidean beserta riwayat perubahannya.' },
  { id: 'nib', label: 'Nomor Induk Berusaha (NIB)', icon: 'file-badge', desc: 'Nomor Induk Berusaha resmi yang diterbitkan melalui sistem OSS.' },
  { id: 'npwp', label: 'Nomor Pokok Wajib Pajak (NPWP)', icon: 'receipt-text', desc: 'Identitas perpajakan resmi badan hukum Koperasi Desa Merah Putih Pawidean (KPP Pratama Indramayu).' },
  { id: 'sk_ahu', label: 'Surat Keputusan Kemenkumham (SK AHU)', icon: 'award', desc: 'Keputusan Menteri Hukum RI tentang Pengesahan Pendirian Badan Hukum Koperasi.' }
];

export const INITIAL_SERVICES = [
  {
    id: 'simpan-pinjam', slug: 'simpan-pinjam', icon: 'landmark', sortOrder: 1, isActive: true, syncSource: 'admin',
    title: 'Simpan Pinjam (Himbara 6%/Th)', badge: 'BRI • BNI • Mandiri • BSI',
    short: 'Akses pembiayaan modal usaha bunga 6% per tahun dengan dukungan Bank Himbara (BRI, BNI, Mandiri, BSI) serta pencatatan terintegrasi platform digital Simkopdes.',
    requirements: 'Anggota aktif KDMP Desa Pawidean; verifikasi kelayakan usaha melalui pengurus dan pencatatan digital Simkopdes.',
    hours: 'Senin–Jumat, 08.00–15.00 WIB', contactWa: '6285951672870',
    waText: 'Halo Pengurus KDMP Desa Pawidean, saya ingin menanyakan persyaratan layanan Simpan Pinjam Himbara (6%/tahun).'
  },
  {
    id: 'sembako-murah', slug: 'sembako-murah', icon: 'shopping-basket', sortOrder: 2, isActive: true, syncSource: 'admin',
    title: 'Sembako Murah Tanpa Tengkulak', badge: 'Langsung Distributor',
    short: 'Penyediaan beras, minyak goreng, gula, dan kebutuhan pokok harian dengan harga murah langsung dari distributor resmi tanpa tengkulak.',
    requirements: 'Terbuka bagi anggota dan seluruh warga Desa Pawidean di gerai operasional sekitar area Lapangan Bola Desa Pawidean.',
    hours: 'Senin–Sabtu, 08.00–17.00 WIB', contactWa: '6285951672870',
    waText: 'Halo Gerai Sembako KDMP Desa Pawidean, mohon info stok dan harga sembako murah hari ini.'
  },
  {
    id: 'apotek-desa', slug: 'apotek-desa', icon: 'pill', sortOrder: 3, isActive: true, syncSource: 'admin',
    title: 'Apotek Desa', badge: 'Obat Esensial Bersubsidi',
    short: 'Penyediaan obat-obatan esensial dengan harga bersubsidi dan terjangkau bagi masyarakat Desa Pawidean sesuai program nasional KDMP.',
    requirements: 'Pelayanan langsung di gerai Apotek Desa KDMP sesuai koordinasi tenaga kefarmasian.',
    hours: 'Senin–Sabtu, 08.00–17.00 WIB', contactWa: '6285951672870',
    waText: 'Halo KDMP Desa Pawidean, mohon informasi ketersediaan layanan Apotek Desa.'
  },
  {
    id: 'klinik-kesehatan', slug: 'klinik-kesehatan', icon: 'stethoscope', sortOrder: 4, isActive: true, syncSource: 'admin',
    title: 'Klinik Kesehatan', badge: 'Layanan Dasar Terjangkau',
    short: 'Dukungan layanan pemeriksaan kesehatan dasar terjangkau untuk warga Desa Pawidean dan Kecamatan Jatibarang.',
    requirements: 'Pelayanan terjadwal sesuai koordinasi pemerintah Desa Pawidean bersama tenaga kesehatan.',
    hours: 'Senin–Sabtu, 08.00–14.00 WIB', contactWa: '6285951672870',
    waText: 'Halo KDMP Desa Pawidean, mohon informasi jadwal layanan Klinik Kesehatan Desa.'
  },
  {
    id: 'logistik-panen', slug: 'logistik-panen', icon: 'truck', sortOrder: 5, isActive: true, syncSource: 'admin',
    title: 'Logistik Panen & Usaha Tani', badge: 'Hasil Panen & UMKM',
    short: 'Pengelolaan, penampungan, sortasi, distribusi, dan pemasaran hasil panen petani (termasuk Mangga Gedong Gincu IG ID G 000000205) serta produk UMKM lokal Desa Pawidean.',
    requirements: 'Petani mitra dan pelaku UMKM Desa Pawidean mendaftarkan estimasi hasil panen atau produk ke pengurus.',
    hours: 'Setiap hari (musim panen), 07.00–17.00 WIB', contactWa: '6285951672870',
    waText: 'Halo Unit Usaha Tani & Logistik Panen KDMP Desa Pawidean, saya ingin menjadwalkan penyerapan hasil panen.'
  },
  {
    id: 'pupuk-saprotan', slug: 'pupuk-saprotan', icon: 'sprout', sortOrder: 6, isActive: true, syncSource: 'admin',
    title: 'Pupuk & Saprotan (HET)', badge: 'Sesuai HET Resmi',
    short: 'Penyediaan pupuk bersubsidi sesuai Harga Eceran Tertinggi (HET) resmi serta sarana produksi pertanian bagi kelompok tani Desa Pawidean.',
    requirements: 'Mengikuti alokasi resmi penyaluran pupuk bersubsidi (e-RDKK) dan ketentuan kelompok tani di Desa Pawidean.',
    hours: 'Senin–Sabtu, 07.30–16.00 WIB', contactWa: '6285951672870',
    waText: 'Halo Unit Saprotan KDMP Desa Pawidean, mohon info jadwal tebus pupuk bersubsidi HET.'
  }
];

export const INITIAL_PARTNERSHIPS = [
  {
    id: 'prt-himbara', unitSlug: 'pawidean', name: 'Bank Himbara (BRI, BNI, Mandiri, BSI)',
    category: 'B2B', logoUrl: ASSETS.logoSm,
    description: 'Dukungan akses pembiayaan modal koperasi & anggota dengan bunga ringan 6% per tahun serta rekening resmi operasional Bank Mandiri 1340031434763.',
    websiteUrl: 'https://bankmandiri.co.id', sortOrder: 1, isActive: true, syncSource: 'admin', updatedAt: '2026-12-22T08:00:00Z'
  },
  {
    id: 'prt-simkopdes', unitSlug: 'pawidean', name: 'Platform Digital Simkopdes',
    category: 'Komunitas', logoUrl: ASSETS.logoSm,
    description: 'Integrasi pencatatan kelembagaan, simpan pinjam, dan pelaporan tata kelola KDMP Desa Pawidean secara digital dan akuntabel.',
    websiteUrl: 'https://kop.go.id', sortOrder: 2, isActive: true, syncSource: 'admin', updatedAt: '2026-12-22T08:00:00Z'
  },
  {
    id: 'prt-mangga-ig', unitSlug: 'pawidean', name: 'Ekosistem Mangga Gedong Gincu Indramayu (IG ID G 000000205)',
    category: 'Ekspor', logoUrl: ASSETS.buah,
    description: 'Sinergi pemasaran, sortasi mutu, dan QR Traceability komoditas unggulan Mangga Gedong Gincu bersertifikat Indikasi Geografis DJKI Kemenkum RI.',
    websiteUrl: 'https://websitemanggagincuindramayu.vercel.app', sortOrder: 3, isActive: true, syncSource: 'admin', updatedAt: '2026-12-22T08:00:00Z'
  },
  {
    id: 'prt-tani-pawidean', unitSlug: 'pawidean', name: 'Kelompok Tani & Distributor Pangan Desa Pawidean',
    category: 'Pemasok', logoUrl: ASSETS.sembako,
    description: 'Kemitraan pemasok kebutuhan pokok langsung distributor tanpa tengkulak serta penyerapan hasil panen petani dan UMKM lokal Desa Pawidean.',
    websiteUrl: '', sortOrder: 4, isActive: true, syncSource: 'admin', updatedAt: '2026-12-22T08:00:00Z'
  }
];

export const INITIAL_UNITS = [
  {
    id: null,
    code: 'KDMP-PAWIDEAN',
    slug: 'pawidean',
    name: 'Koperasi Desa Merah Putih Pawidean',
    legalEntityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
    village: 'Desa Pawidean, Kec. Jatibarang, Kab. Indramayu',
    about: 'Koperasi Desa Merah Putih Pawidean merupakan unit penggerak ekonomi kerakyatan di Kecamatan Jatibarang, Kabupaten Indramayu yang bergerak di bidang perdagangan, hasil bumi (termasuk Mangga Gedong Gincu Indramayu IG ID G 000000205), simpan pinjam, pengelolaan UMKM lokal, serta 6 layanan dasar KDMP sesuai Inpres No. 9 Tahun 2025.',
    focus: 'Simpan Pinjam (Himbara 6%/Th & Simkopdes), Usaha Tani & Hasil Panen, Sembako Murah Tanpa Tengkulak, serta Pengelolaan Produk UMKM Lokal',
    address: 'Blok Desa RT. 014 RW. 004, Desa Pawidean, Kec. Jatibarang, Kab. Indramayu, Jawa Barat 45273',
    addressDetail: {
      provinsi: 'JAWA BARAT',
      kabupaten: 'KAB. INDRAMAYU',
      kecamatan: 'JATIBARANG',
      desa: 'PAWIDEAN',
      kodePos: '45273',
      lengkap: 'Blok Desa RT. 014 RW. 004'
    },
    kemendagriCode: '32.12.13.2008',
    coords: { lat: -6.43667, lng: 108.29250 },
    hours: 'Senin–Sabtu, 08.00–16.00 WIB',
    waDisplay: '+62 859-5167-2870 (Pak Yahya, Ketua)',
    waDigits: '6285951672870',
    qrisLabel: '[QRIS Resmi — KDMP Desa Pawidean]',
    managerRole: 'Pengurus Operasional KDMP Desa Pawidean',
    formation: 'Musyawarah Desa Khusus (Musdesus) Mei 2025 — dihadiri Kuwu Desa Pawidean (H. Warsono), Camat Jatibarang (Rory Firmansyah), serta unsur Koramil.',
    digitalSystem: 'Terintegrasi platform digital Simkopdes',
    financing: 'Dukungan pembiayaan Bank Himbara (BRI, BNI, Mandiri, BSI) bunga 6% per tahun',
    nikKoperasi: '3212130140003',
    legalNib: '1507250125545',
    legalNpwp: '1000000003774766',
    legalSkAhu: 'AHU-0068189.AH.01.29.TAHUN 2025',
    legalSkDate: '24 Juni 2025',
    legalAkta: 'Akta No. 18 Tanggal 16 Juni 2025',
    deedNumber: '18',
    legalNotary: 'Kusni Triharto S.H., M.Kn.',
    legalSigner: 'a.n. Menteri Hukum RI — Dirjen AHU (Widodo)',
    legalSkPdfUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf',
    legalSkPdfFilename: 'sk-ahu-kdmp-pawidean.pdf',
    pengurus: [
      { id: 'off-1', officerGroup: 'Pengurus', name: 'Yahya S Tp', role: 'KETUA', sortOrder: 1 },
      { id: 'off-2', officerGroup: 'Pengurus', name: 'Torih', role: 'WAKIL KETUA BIDANG USAHA', sortOrder: 2 },
      { id: 'off-3', officerGroup: 'Pengurus', name: 'Ulwiyah', role: 'WAKIL KETUA BIDANG ANGGOTA', sortOrder: 3 },
      { id: 'off-4', officerGroup: 'Pengurus', name: 'Lutfi Anwar', role: 'SEKRETARIS', sortOrder: 4 },
      { id: 'off-5', officerGroup: 'Pengurus', name: 'Nurismo M Pd', role: 'BENDAHARA', sortOrder: 5 }
    ],
    pengawas: [
      { id: 'off-6', officerGroup: 'Pengawas', name: 'Warsono', role: 'KETUA PENGAWAS', sortOrder: 6 },
      { id: 'off-7', officerGroup: 'Pengawas', name: 'Agus Apriliatno', role: 'ANGGOTA PENGAWAS', sortOrder: 7 },
      { id: 'off-8', officerGroup: 'Pengawas', name: 'Wartono', role: 'ANGGOTA PENGAWAS', sortOrder: 8 }
    ],
    documents: {
      akta_pendirian: [
        {
          id: 'doc-akta-1', entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          number: '18', tag: 'PEMBENTUKAN', effectiveDate: '2025-06-16', expiryDate: '',
          note: 'Notaris Kusni Triharto S.H., M.Kn. (Kab. Indramayu)',
          fileName: 'Akta_Pendirian_KDMP_Pawidean.pdf', fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf', isCurrent: true
        }
      ],
      nib: [
        {
          id: 'doc-nib-1', entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          number: '1507250125545', tag: 'TERBIT OSS', effectiveDate: '2025-07-15', expiryDate: '',
          note: 'Lembaga OSS — Kementerian Investasi/BKPM',
          fileName: 'NIB_KDMP_Pawidean.pdf', fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf', isCurrent: true
        }
      ],
      npwp: [
        {
          id: 'doc-npwp-1', entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          number: '1000000003774766', tag: 'TERDAFTAR DJP', effectiveDate: '2025-07-10', expiryDate: '',
          note: 'KPP Pratama Indramayu — Blok Desa RT. 014 RW. 004, Pawidean, Jatibarang',
          fileName: 'npwp-kdmp-pawidean.pdf', fileUrl: '/dokumen/npwp-kdmp-pawidean.pdf', isCurrent: true
        }
      ],
      sk_ahu: [
        {
          id: 'doc-sk-1', entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          number: 'AHU-0068189.AH.01.29.TAHUN 2025', tag: 'PENGESAHAN', effectiveDate: '2025-06-24', expiryDate: '',
          note: 'Ditetapkan di Jakarta — a.n. Menteri Hukum RI (Dirjen AHU: Widodo)',
          fileName: 'sk-ahu-kdmp-pawidean.pdf', fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf', isCurrent: true
        }
      ]
    },
    bankAccounts: [
      {
        id: 'bank-1', bank: 'Bank Mandiri', nomor: '1340031434763',
        atasNama: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
        cabang: 'Rekening Resmi Koperasi Desa Merah Putih Pawidean',
        utama: true, isActive: true
      }
    ],
    members: [
      { id: 'mem-101', nama: 'Yahya S Tp', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Ketua Pengurus', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-102', nama: 'Torih', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Wakil Ketua Bidang Usaha', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-103', nama: 'Ulwiyah', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Perempuan', noHp: 'Belum diisi', status: 'Aktif', peran: 'Wakil Ketua Bidang Anggota', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-104', nama: 'Lutfi Anwar', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Sekretaris', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-105', nama: 'Nurismo M Pd', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Bendahara', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-106', nama: 'Warsono', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Ketua Pengawas', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-107', nama: 'Agus Apriliatno', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Anggota Pengawas', alamat: 'Blok Desa Pawidean', custom: {} },
      { id: 'mem-108', nama: 'Wartono', tanggalTerdaftar: '2025-06-24', jenisKelamin: 'Laki-laki', noHp: 'Belum diisi', status: 'Aktif', peran: 'Anggota Pengawas', alamat: 'Blok Desa Pawidean', custom: {} }
    ],
    memberSettings: {
      visibleColumns: { nama: true, tanggalTerdaftar: true, jenisKelamin: true, noHp: true, status: true, peran: true, alamat: false },
      customFields: [],
      viewMode: 'table',
      maskHp: false
    }
  }
];

export const CATEGORY_MAP = {
  bibit: 'Bibit & Usaha Tani',
  buah: 'Buah & Hasil Panen',
  olahan: 'Produk UMKM Lokal',
  sembako: 'Sembako Murah',
  pupuk_saprotan: 'Pupuk & Saprotan',
  apotek: 'Apotek Desa'
};

export const CATEGORY_TO_DB = {
  'Bibit & Usaha Tani': 'bibit',
  'Buah & Hasil Panen': 'buah',
  'Produk UMKM Lokal': 'olahan',
  'Sembako Murah': 'sembako',
  'Pupuk & Saprotan': 'pupuk_saprotan',
  'Apotek Desa': 'apotek'
};

export const INITIAL_CATALOG = [
  { id: 'sku-bb-60', sku: 'BB-PWD-60', unitSlug: 'pawidean', name: 'Bibit Okulasi Mangga Gedong Gincu (60 cm)', category: 'Bibit & Usaha Tani', dbCategory: 'bibit', isMangoIG: true, price: 45000, unitLabel: 'polybag', stock: 120, sortOrder: 1, isActive: true, syncSource: 'admin', image: ASSETS.bibit, desc: 'Bibit okulasi sehat tinggi ±60 cm dari entres indukan Mangga Gedong Gincu Indramayu untuk program usaha tani Desa Pawidean.' },
  { id: 'sku-bb-100', sku: 'BB-PWD-100', unitSlug: 'pawidean', name: 'Bibit Okulasi Mangga Gedong Gincu (80–100 cm)', category: 'Bibit & Usaha Tani', dbCategory: 'bibit', isMangoIG: true, price: 75000, unitLabel: 'polybag', stock: 85, sortOrder: 2, isActive: true, syncSource: 'admin', image: ASSETS.bibit, desc: 'Bibit okulasi batang kokoh tinggi 80–100 cm, perakaran mapan siap tanam untuk kebun anggota KDMP Desa Pawidean.' },
  { id: 'sku-bh-gradea', sku: 'BH-PWD-A', unitSlug: 'pawidean', name: 'Buah Segar Mangga Gedong Gincu Grade A', category: 'Buah & Hasil Panen', dbCategory: 'buah', isMangoIG: true, price: 48000, unitLabel: 'kg', stock: 240, sortOrder: 3, isActive: true, syncSource: 'admin', image: ASSETS.buah, desc: 'Hasil panen petani pilihan rona merah-jingga khas Indikasi Geografis ID G 000000205, aroma harum manis.' },
  { id: 'sku-bh-box5', sku: 'BH-PWD-BOX5', unitSlug: 'pawidean', name: 'Hasil Panen Mangga Box Kolektif 5 kg', category: 'Buah & Hasil Panen', dbCategory: 'buah', isMangoIG: true, price: 215000, unitLabel: 'box 5 kg', stock: 60, sortOrder: 4, isActive: true, syncSource: 'admin', image: ASSETS.buah, desc: 'Kemasan kardus kolektif 5 kg hasil sortasi unit usaha tani KDMP Desa Pawidean, cocok untuk keluarga & hampers.' },
  { id: 'sku-bh-gradec10', sku: 'BH-PWD-C10', unitSlug: 'pawidean', name: 'Hasil Panen Mangga Grade C Bahan Jus (Box 10 kg)', category: 'Buah & Hasil Panen', dbCategory: 'buah', isMangoIG: true, price: 260000, unitLabel: 'box 10 kg', stock: 45, sortOrder: 5, isActive: true, syncSource: 'admin', image: ASSETS.buah, desc: 'Mangga matang pohon ukuran variatif khusus bahan baku jus, katering, dan UMKM minuman binaan desa.' },
  { id: 'sku-ol-dodol', sku: 'UMKM-PWD-DS', unitSlug: 'pawidean', name: 'Dodol & Selai Mangga UMKM Desa Pawidean', category: 'Produk UMKM Lokal', dbCategory: 'olahan', isMangoIG: true, price: 35000, unitLabel: 'paket', stock: 90, sortOrder: 6, isActive: true, syncSource: 'admin', image: ASSETS.olahan, desc: 'Produk olahan UMKM lokal Desa Pawidean: dodol legit dan selai buah asli Mangga Gedong Gincu tanpa pemanis buatan.' },
  { id: 'sku-ol-frozen', sku: 'UMKM-PWD-FRZ', unitSlug: 'pawidean', name: 'Jus / Frozen Mangga Gedong Gincu (500 g)', category: 'Produk UMKM Lokal', dbCategory: 'olahan', isMangoIG: true, price: 32000, unitLabel: 'pouch 500 g', stock: 75, sortOrder: 7, isActive: true, syncSource: 'admin', image: ASSETS.olahan, desc: 'Puree dan potongan daging buah beku higienis 500 g hasil kurasi produk UMKM KDMP Desa Pawidean.' },
  { id: 'sku-ol-manisan', sku: 'UMKM-PWD-MK', unitSlug: 'pawidean', name: 'Manisan Kering & Keripik Mangga UMKM Pawidean', category: 'Produk UMKM Lokal', dbCategory: 'olahan', isMangoIG: true, price: 28000, unitLabel: 'kemasan 150 g', stock: 110, sortOrder: 8, isActive: true, syncSource: 'admin', image: ASSETS.olahan, desc: 'Camilan renyah dan manisan kering olahan UMKM warga Desa Pawidean, tersedia di gerai area Lapangan Bola.' },
  { id: 'sku-sb-paket', sku: 'SB-PWD-01', unitSlug: 'pawidean', name: 'Paket Sembako Murah Tanpa Tengkulak (Beras 5 kg, Minyak 1 L, Gula 1 kg)', category: 'Sembako Murah', dbCategory: 'sembako', isMangoIG: false, price: 98000, unitLabel: 'paket', stock: 150, sortOrder: 9, isActive: true, syncSource: 'admin', image: ASSETS.sembako, desc: 'Paket kebutuhan pokok murah langsung dari distributor mitra KDMP Desa Pawidean tanpa tengkulak di gerai sekitar Lapangan Bola.' },
  { id: 'sku-sp-het', sku: 'SP-PWD-01', unitSlug: 'pawidean', name: 'Pupuk & Saprotan Bersubsidi Sesuai HET Resmi', category: 'Pupuk & Saprotan', dbCategory: 'pupuk_saprotan', isMangoIG: false, price: 112500, unitLabel: 'sak 50 kg (acuan HET)', stock: 200, sortOrder: 10, isActive: true, syncSource: 'admin', image: ASSETS.sembako, desc: 'Penyaluran pupuk bersubsidi dan sarana produksi pertanian sesuai ketentuan HET dan alokasi resmi kelompok tani Desa Pawidean.' }
];

export const INITIAL_QR_BATCHES = [
  { code: 'BB-PWD-2026-001', unitSlug: 'pawidean', commodity: 'Bibit & Usaha Tani', productName: 'Bibit Okulasi Mangga Gedong Gincu 80–100 cm', date: '2026-11-18', grade: 'Bibit Unggul Indramayu', ig: 'IG ID G 000000205 (DJKI Kemenkum RI, 6 Agt 2025)', steps: ['Seleksi entres pohon induk oleh tim usaha tani KDMP Desa Pawidean', 'Okulasi & karantina media polybag terdata pada sistem Simkopdes', 'Verifikasi kesehatan daun & siap distribusi di area Lapangan Bola Desa Pawidean'] },
  { code: 'BH-PWD-2026-014', unitSlug: 'pawidean', commodity: 'Buah & Hasil Panen', productName: 'Buah Segar Mangga Gedong Gincu Grade A', date: '2026-12-10', grade: 'Grade A (Rona Merah-Jingga >50%)', ig: 'IG ID G 000000205 (DJKI Kemenkum RI, 6 Agt 2025)', steps: ['Panen petik matang pohon dari petani anggota Desa Pawidean, Kec. Jatibarang', 'Sortasi mutu, pencucian getah, dan penimbangan di titik pengelolaan hasil panen KDMP Pawidean', 'Pengemasan ventilasi & label QR Traceability resmi'] },
  { code: 'UMKM-PWD-2026-008', unitSlug: 'pawidean', commodity: 'Produk UMKM Lokal', productName: 'Dodol, Selai & Manisan Kering UMKM Desa Pawidean', date: '2026-12-14', grade: 'Standar Kurasi UMKM KDMP Desa Pawidean', ig: 'Bahan baku IG ID G 000000205 & UMKM Lokal', steps: ['Penerimaan bahan baku lokal dari petani anggota Desa Pawidean', 'Pengolahan higienis & kurasi kemasan oleh pengelola UMKM KDMP Desa Pawidean', 'Distribusi di gerai sekitar area Lapangan Bola Desa Pawidean & pemasaran daring'] },
  { code: 'SB-PWD-2026-021', unitSlug: 'pawidean', commodity: 'Sembako Murah Tanpa Tengkulak', productName: 'Beras Medium, Minyak Goreng & Gula Pasir', date: '2026-12-16', grade: 'Pangan Pokok Langsung Distributor', ig: 'Distribusi Resmi KDMP Desa Pawidean', steps: ['Pengadaan langsung dari distributor mitra tanpa tengkulak', 'Pengecekan berat bersih, mutu, dan pencatatan stok digital Simkopdes', 'Siap ditebus warga di gerai sekitar area Lapangan Bola Desa Pawidean'] },
  { code: 'HP-PWD-2026-009', unitSlug: 'pawidean', commodity: 'Pengelolaan Hasil Panen', productName: 'Konsolidasi Hasil Pertanian Desa Pawidean', date: '2026-12-18', grade: 'Lolos Timbang & Sortasi Usaha Tani', ig: 'Unit Usaha Tani KDMP Desa Pawidean', steps: ['Pencatatan hasil panen petani Desa Pawidean pada log koperasi', 'Penimbangan transparan & pencatatan digital terintegrasi Simkopdes', 'Distribusi ke pasar grosir dan mitra penyerapan B2B'] },
  { code: 'SP-PWD-2026-004', unitSlug: 'pawidean', commodity: 'Pupuk & Saprotan HET', productName: 'Pupuk Bersubsidi Alokasi Kelompok Tani Pawidean', date: '2026-12-12', grade: 'Sesuai Harga Eceran Tertinggi (HET) Resmi', ig: 'Distribusi Saprotan KDMP Desa Pawidean', steps: ['Penerimaan kuota resmi distributor pupuk bersubsidi', 'Pencocokan alokasi e-RDKK petani anggota Desa Pawidean', 'Penyaluran transparan sesuai HET resmi pemerintah'] }
];

export const GALLERY_ITEMS = [
  { id: 'g1', cat: 'Musdesus & Kelembagaan', title: 'Musyawarah Desa Khusus (Musdesus) Pembentukan KDMP Desa Pawidean', date: 'Mei 2025', img: ASSETS.hero, caption: 'Pembentukan KDMP Desa Pawidean melalui Musdesus Mei 2025 dihadiri Kuwu Desa Pawidean (H. Warsono), Camat Jatibarang (Rory Firmansyah), serta unsur Koramil.' },
  { id: 'g2', cat: 'Usaha Tani & Panen', title: 'Pengelolaan Hasil Panen & Sortasi Komoditas Petani Pawidean', date: 'Desember 2026', img: ASSETS.buah, caption: 'Seleksi buah segar dan hasil tani petani Desa Pawidean, termasuk Mangga Gedong Gincu Indramayu (ID G 000000205).' },
  { id: 'g3', cat: 'Usaha Tani & Panen', title: 'Penguatan Bibit & Sarana Usaha Tani Desa Pawidean', date: 'November 2026', img: ASSETS.bibit, caption: 'Dukungan bibit unggul dan sarana usaha tani bagi anggota koperasi di Desa Pawidean, Kecamatan Jatibarang.' },
  { id: 'g4', cat: 'UMKM Lokal', title: 'Pengelolaan & Pemasaran Produk UMKM Lokal Desa Pawidean', date: 'Desember 2026', img: ASSETS.olahan, caption: 'Kurasi kemasan dan pemasaran produk UMKM lokal warga Desa Pawidean di gerai sekitar area Lapangan Bola.' },
  { id: 'g5', cat: 'Sembako & Operasional', title: 'Soft Opening & Gerai Sembako Murah Area Lapangan Bola Pawidean', date: 'Desember 2026', img: ASSETS.sembako, caption: 'Aktivitas operasional gerai kebutuhan pokok murah tanpa tengkulak di sekitar area Lapangan Bola Desa Pawidean.' }
];

export const INITIAL_ARTICLES = [
  { id: 'art-1', slug: 'pembentukan-musdesus-dan-soft-opening-kdmp-pawidean', category: 'Profil & Kelembagaan', date: 'Mei 2025', title: 'KDMP Desa Pawidean Resmi Dibentuk Melalui Musdesus Mei 2025 dan Beroperasi di Area Lapangan Bola', image: ASSETS.hero, summary: 'Dibentuk lewat Musyawarah Desa Khusus (Musdesus) Mei 2025 bersama Kuwu H. Warsono, Camat Jatibarang Rory Firmansyah, dan unsur Koramil untuk memperkuat ekonomi Desa Pawidean.', body: 'Koperasi Desa Merah Putih (KDMP) Desa Pawidean merupakan bagian dari program koperasi nasional yang dibentuk di Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu untuk memperkuat ekonomi desa. Pembentukannya dilaksanakan melalui Musyawarah Desa Khusus (Musdesus) pada Mei 2025 yang dihadiri oleh Kuwu Desa Pawidean (H. Warsono), Camat Jatibarang (Rory Firmansyah), serta unsur Koramil. Aktivitas operasional dan soft opening KDMP Pawidean berlokasi di sekitar area Lapangan Bola Desa Pawidean.' },
  { id: 'art-2', slug: 'integrasi-simkopdes-dan-pembiayaan-bank-himbara-6-persen', category: 'Pembiayaan & Digital', date: '15 Desember 2026', title: 'Integrasi Platform Digital Simkopdes & Dukungan Pembiayaan Bank Himbara (BRI, BNI, Mandiri, BSI) Bunga 6%/Tahun', image: ASSETS.sembako, summary: 'KDMP Desa Pawidean terhubung dengan platform digital Simkopdes dan memperoleh dukungan akses pembiayaan Bank Himbara dengan bunga ringan 6% per tahun.', body: 'Untuk memastikan tata kelola koperasi desa yang modern, transparan, dan akuntabel, KDMP Desa Pawidean terintegrasi dengan platform digital Simkopdes. Di sisi permodalan dan penguatan usaha warga, koperasi ini juga mendapat dukungan pembiayaan melalui Bank Himbara (BRI, BNI, Mandiri, dan BSI) dengan tingkat bunga 6% per tahun guna mendukung simpan pinjam, usaha tani, dan pengembangan UMKM lokal.' },
  { id: 'art-3', slug: 'bidang-usaha-tani-sembako-murah-dan-umkm-pawidean', category: 'Bidang Usaha', date: '20 Desember 2026', title: 'Sinergi Usaha Tani, Sembako Murah Tanpa Tengkulak & Pengelolaan Produk UMKM Lokal Desa Pawidean', image: ASSETS.buah, summary: 'Empat sektor penggerak ekonomi KDMP Desa Pawidean menyatukan pengelolaan hasil panen, kebutuhan pokok terjangkau, dan pemasaran produk UMKM warga.', body: 'KDMP Desa Pawidean bergerak aktif di sektor simpan pinjam, usaha tani (pengelolaan hasil panen termasuk komoditas unggulan Indramayu seperti Mangga Gedong Gincu IG ID G 000000205), penyediaan kebutuhan pokok murah tanpa tengkulak, serta pengelolaan produk UMKM lokal. Melalui portal PWA ini, warga dan mitra pembeli dapat memeriksa katalog, menelusuri QR Traceability batch, hingga mengajukan kemitraan B2B secara langsung.' }
];

export const TESTIMONIALS = [
  { role: 'Petani Anggota Usaha Tani — Desa Pawidean', rating: 5, quote: 'Pengelolaan hasil panen melalui KDMP Desa Pawidean membuat sortasi lebih transparan dan memutus rantai tengkulak saat musim panen.' },
  { role: 'Warga Pembeli Gerai Sembako — Area Lapangan Bola Pawidean', rating: 5, quote: 'Belanja beras, minyak goreng, dan gula di gerai KDMP Pawidean lebih hemat karena kebutuhan pokok disalurkan langsung tanpa tengkulak.' },
  { role: 'Pelaku UMKM Lokal — Desa Pawidean', rating: 5, quote: 'Produk olahan UMKM kami dibantu pengemasan dan pemasarannya melalui KDMP Desa Pawidean serta didukung akses pembiayaan bunga 6% per tahun.' }
];

export function safeLoad(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

export function safeSave(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) { /* ignore */ }
}

function loadPersistedUnits() {
  const saved = safeLoad('kdmp_pawidean_units', null);
  if (!Array.isArray(saved) || !saved.length) return JSON.parse(JSON.stringify(INITIAL_UNITS));
  return saved.map((u, idx) => {
    const base = INITIAL_UNITS[idx] || INITIAL_UNITS[0];
    const merged = { ...JSON.parse(JSON.stringify(base)), ...u };
    merged.legalSkPdfUrl = toAbsAsset(merged.legalSkPdfUrl || base.legalSkPdfUrl);
    if (merged.documents) {
      Object.keys(merged.documents).forEach((k) => {
        if (Array.isArray(merged.documents[k])) {
          merged.documents[k] = merged.documents[k].map((d) => ({
            ...d,
            fileUrl: toAbsAsset(d.fileUrl || '')
          }));
        }
      });
    }
    return merged;
  });
}

export const state = {
  lang: safeLoad('kdmp_pawidean_lang', 'id'),
  route: (window.location.pathname || '/').replace(/\/+$/, '') || '/',
  supabaseConfig: {
    url: window.KDMP_SUPABASE_URL || safeLoad('kdmp_sb_url', ''),
    anonKey: window.KDMP_SUPABASE_ANON_KEY || safeLoad('kdmp_sb_key', '')
  },
  supabaseConnected: false,
  realtimeStatus: 'offline',
  services: safeLoad('kdmp_pawidean_services', JSON.parse(JSON.stringify(INITIAL_SERVICES))).map((s) => ({
    ...s,
    contactWa: !s.contactWa || s.contactWa === '6280000000001' ? '6285951672870' : s.contactWa
  })),
  partnerships: safeLoad('kdmp_pawidean_partnerships', JSON.parse(JSON.stringify(INITIAL_PARTNERSHIPS))).map((p) => ({
    ...p,
    logoUrl: toAbsAsset(p.logoUrl === '/Logo_Koperasi_Desa_Merah_Putih.webp' || p.logoUrl === 'Logo_Koperasi_Desa_Merah_Putih.webp' ? ASSETS.logoSm : (p.logoUrl || ASSETS.logoSm))
  })),
  units: loadPersistedUnits(),
  catalog: safeLoad('kdmp_pawidean_catalog', INITIAL_CATALOG).map((c, idx) => ({
    sortOrder: idx + 1, isActive: true, syncSource: 'admin', ...c,
    image: toAbsAsset(c.image || ASSETS.buah)
  })),
  qrBatches: safeLoad('kdmp_pawidean_qr', INITIAL_QR_BATCHES),
  articles: safeLoad('kdmp_pawidean_articles', INITIAL_ARTICLES).map((a) => ({
    ...a,
    image: toAbsAsset(a.image || ASSETS.hero)
  })),
  cart: safeLoad('kdmp_pawidean_cart', []),
  shippingZone: 'indramayu',
  needsWoodCrate: false,
  orders: safeLoad('kdmp_pawidean_orders', [
    { orderCode: 'ORD-PWD-2026-001', unitSlug: 'pawidean', customerName: 'Pembeli Kolektif (Sampel Sistem)', customerWa: '[Nomor WA Pembeli]', itemsSummary: 'Paket Sembako Murah Tanpa Tengkulak x1 paket', total: 98000, status: 'pending_payment', createdAt: '2026-12-20 10:15' }
  ]),
  inbox: safeLoad('kdmp_pawidean_inbox', [
    { id: 'inq-1', type: 'kemitraan_ekspor', sender: 'Mitra Distributor Pangan (Sampel Sistem)', org: 'Distributor Pangan Regional', contact: '[Kontak Mitra]', topic: 'Hasil Panen Mangga & Produk UMKM Desa Pawidean', volume: '500 kg / minggu', message: 'Mohon penawaran harga grosir dan jadwal pasokan musim panen dari KDMP Desa Pawidean.', status: 'new', createdAt: '2026-12-19 14:20' }
  ]),
  syncLogs: safeLoad('kdmp_pawidean_sync_logs', [
    { time: '2026-12-22 10:00', direction: 'scheduled_10m', table: 'units, unit_documents, unit_bank_accounts, unit_officers, members', rows: 16, status: 'success', note: 'Skema kdmp_pawidean_schema.sql siap sinkronisasi' }
  ]),
  session: safeLoad('kdmp_pawidean_session', null),
  pendingRedirect: null,
  catalogFilter: { cat: 'Semua', unit: 'Semua', query: '' },
  catalogPage: 1,
  galleryFilter: 'Semua',
  galleryPage: 1,
  unitMainTab: 'profil',
  unitDocTab: 'akta_pendirian',
  adminTab: 'overview',
  adminDocTab: 'akta_pendirian',
  adminSidebarCollapsed: false,
  adminRailExpanded: false,
  adminQuickSearch: '',
  lastSessionVerifiedAt: 0,
  memberFilter: { query: '', gender: 'ALL', status: 'ALL', sort: 'date_desc' },
  deferredInstallPrompt: null
};

export function persistState() {
  safeSave('kdmp_pawidean_lang', state.lang);
  safeSave('kdmp_pawidean_units', state.units);
  safeSave('kdmp_pawidean_services', state.services);
  safeSave('kdmp_pawidean_partnerships', state.partnerships);
  safeSave('kdmp_pawidean_catalog', state.catalog);
  safeSave('kdmp_pawidean_qr', state.qrBatches);
  safeSave('kdmp_pawidean_articles', state.articles);
  safeSave('kdmp_pawidean_cart', state.cart);
  safeSave('kdmp_pawidean_orders', state.orders);
  safeSave('kdmp_pawidean_inbox', state.inbox);
  safeSave('kdmp_pawidean_sync_logs', state.syncLogs);
  safeSave('kdmp_pawidean_session', state.session);
}

export function getActiveServices() {
  return state.services
    .filter((s) => s.isActive !== false)
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
}

export function getActiveCatalog() {
  return state.catalog
    .filter((c) => c.isActive !== false)
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
}

export const ITEMS_PER_PAGE = 12;

export function paginateList(items, page = 1, pageSize = ITEMS_PER_PAGE) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    currentPage,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: Math.min(start + pageSize, totalItems)
  };
}

export function getActivePartnerships() {
  return state.partnerships
    .filter((p) => p.isActive !== false)
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
}

// ============================================================================
// HELPERS
// ============================================================================
export function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.id[key] || key;
}

export function formatRp(num) {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function getUnit(slug) {
  return state.units.find((u) => u.slug === slug) || state.units[0];
}

export function getCartUnitSlug() {
  if (state.cart.length === 0) return null;
  const first = state.catalog.find((c) => c.id === state.cart[0].id);
  return first ? first.unitSlug : null;
}

export function formatIndoDate(dateStr) {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (isNaN(m) || isNaN(d) || !months[m]) return dateStr;
  return `${d} ${months[m]} ${parts[0]}`;
}

export function formatPhoneDisplay(hp, mask) {
  const clean = String(hp || '').trim();
  if (!clean || clean.toLowerCase() === 'belum diisi') return 'Belum diisi';
  if (!mask || clean.length < 7) return clean;
  return clean.slice(0, 4) + '••••' + clean.slice(-3);
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const colors = type === 'error'
    ? 'bg-red-900 text-white border-red-700'
    : type === 'success'
    ? 'bg-emerald-800 text-white border-emerald-600'
    : 'bg-slate-900 text-white border-slate-700';
  el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs sm:text-sm font-medium fade-in ${colors}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

export async function copyText(text, toastMsg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  showToast(toastMsg || 'Disalin ke clipboard!', 'success');
}

export function openModal(title, htmlContent, options = {}) {
  const dialog = document.getElementById('app-modal-dialog');
  if (dialog) {
    dialog.classList.toggle('max-w-4xl', Boolean(options.wide));
    dialog.classList.toggle('max-w-lg', !options.wide);
  }
  document.getElementById('app-modal-title').textContent = title;
  document.getElementById('app-modal-body').innerHTML = htmlContent;
  document.getElementById('app-modal').classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

export function closeModal() {
  document.getElementById('app-modal').classList.add('hidden');
  document.getElementById('app-modal-body').innerHTML = '';
}

export function updateCartBadge() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  if (totalQty > 0) {
    badge.textContent = String(totalQty);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

export function renderQrisSvg(unitName, qrisLabel) {
  return `
    <div class="bg-white border border-slate-200 rounded-xl p-3 text-center">
      <svg viewBox="0 0 160 160" width="144" height="144" class="w-36 h-36 mx-auto mb-2" role="img" aria-label="Slot QRIS Resmi ${escapeHtml(unitName)}">
        <rect width="160" height="160" rx="10" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
        <rect x="14" y="14" width="38" height="38" rx="4" fill="none" stroke="#0F172A" stroke-width="6"/>
        <rect x="25" y="25" width="16" height="16" fill="#991B1B"/>
        <rect x="108" y="14" width="38" height="38" rx="4" fill="none" stroke="#0F172A" stroke-width="6"/>
        <rect x="119" y="25" width="16" height="16" fill="#0F172A"/>
        <rect x="14" y="108" width="38" height="38" rx="4" fill="none" stroke="#0F172A" stroke-width="6"/>
        <rect x="25" y="119" width="16" height="16" fill="#0F172A"/>
        <rect x="64" y="18" width="10" height="10" fill="#0F172A"/>
        <rect x="82" y="18" width="10" height="10" fill="#0F172A"/>
        <rect x="64" y="36" width="28" height="10" fill="#991B1B"/>
        <rect x="18" y="64" width="16" height="10" fill="#0F172A"/>
        <rect x="44" y="64" width="14" height="28" fill="#0F172A"/>
        <rect x="68" y="64" width="24" height="24" rx="4" fill="#991B1B"/>
        <rect x="102" y="64" width="16" height="12" fill="#0F172A"/>
        <rect x="128" y="64" width="16" height="26" fill="#0F172A"/>
        <rect x="68" y="98" width="14" height="14" fill="#0F172A"/>
        <rect x="92" y="98" width="24" height="12" fill="#0F172A"/>
        <rect x="68" y="124" width="30" height="16" fill="#0F172A"/>
        <rect x="110" y="122" width="34" height="18" fill="#991B1B"/>
      </svg>
      <div class="text-xs font-bold text-kdmp-ink">${escapeHtml(qrisLabel)}</div>
      <div class="text-[11px] text-kdmp-muted mt-0.5">Unggah PNG/SVG QRIS resmi unit di Panel Admin</div>
    </div>
  `;
}

// ============================================================================
// SUPABASE CLIENT — ALIGNED 100% TO kdmp_pawidean_schema.sql
// Tables: units, users, unit_documents, unit_bank_accounts, unit_officers,
//         unit_services, members, products, orders, order_items, payments,
//         traceability_batches, inquiries, posts
// ============================================================================
export const supabaseApi = {
  async loadRuntimeConfig() {
    if (this.isConfigured()) return true;
    try {
      const res = await fetch('/api/public/config', { cache: 'default' });
      if (!res.ok) return false;
      const cfg = await res.json();
      if (cfg && cfg.supabaseUrl && cfg.supabaseAnonKey) {
        state.supabaseConfig.url = cfg.supabaseUrl;
        state.supabaseConfig.anonKey = cfg.supabaseAnonKey;
        return true;
      }
    } catch (_) { /* ignore on local static preview */ }
    return this.isConfigured();
  },
  isConfigured() {
    return Boolean(state.supabaseConfig.url && state.supabaseConfig.anonKey);
  },
  headers(extra = {}) {
    const token = (state.session && state.session.accessToken) || state.supabaseConfig.anonKey;
    return Object.assign({
      apikey: state.supabaseConfig.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }, extra);
  },
  async request(path, method = 'GET', body, extraHeaders = {}) {
    if (!this.isConfigured()) return null;
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    const res = await fetch(`${base}/rest/v1/${path}`, {
      method,
      headers: this.headers(extraHeaders),
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase HTTP ${res.status}: ${txt}`);
    }
    if (res.status === 204) return [];
    const txt = await res.text();
    return txt ? JSON.parse(txt) : [];
  },
  async signOut(explicitToken) {
    if (!explicitToken) {
      try {
        await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
      } catch (_) { /* ignore on static local server */ }
    }
    const token = explicitToken || (state.session && state.session.accessToken);
    if (this.isConfigured() && token) {
      const base = state.supabaseConfig.url.replace(/\/+$/, '');
      try {
        await fetch(`${base}/auth/v1/logout`, {
          method: 'POST',
          headers: { apikey: state.supabaseConfig.anonKey, Authorization: `Bearer ${token}` }
        });
      } catch (_) { /* ignore network errors during signOut */ }
    }
    if (!explicitToken) {
      state.session = null;
      state.lastSessionVerifiedAt = 0;
      persistState();
    }
  },
  async fetchVerifiedAdminProfile(accessToken, userId) {
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    const profRes = await fetch(
      `${base}/rest/v1/users?id=eq.${encodeURIComponent(userId)}&select=id,full_name,email,role,unit_id,is_active&limit=1`,
      {
        headers: {
          apikey: state.supabaseConfig.anonKey,
          Authorization: `Bearer ${accessToken}`
        }
      }
    );
    if (!profRes.ok) return null;
    const arr = await profRes.json().catch(() => []);
    const profile = Array.isArray(arr) ? arr[0] : null;
    if (!profile || profile.is_active !== true) return null;
    if (profile.role !== 'super_admin' && profile.role !== 'unit_admin') return null;
    return profile;
  },
  async signIn(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    // Jalur Utama (Hybrid): POST /api/admin/login (HttpOnly Cookie aman — bekerja langsung tanpa wajib setup Supabase)
    try {
      const apiRes = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });
      if (apiRes.status !== 404) {
        const apiData = await apiRes.json().catch(() => ({}));
        if (!apiRes.ok || !apiData.ok) {
          throw new Error(apiData.error || 'Email atau kata sandi admin salah.');
        }
        return {
          mfaRequired: false,
          mode: apiData.mode || 'hybrid_fallback',
          session: apiData.session
        };
      }
    } catch (err) {
      if (err && err.message && !/failed to fetch|networkerror|load failed/i.test(err.message)) {
        throw err;
      }
    }

    // Jalur Alternatif: Direct Supabase Auth jika dijalankan di server statis tanpa /api namun env Supabase tersedia
    await this.loadRuntimeConfig();
    if (this.isConfigured()) {
      const base = state.supabaseConfig.url.replace(/\/+$/, '');
      const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: state.supabaseConfig.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const rawErr = data.error_description || data.msg || '';
        if (/invalid login credentials/i.test(rawErr)) {
          throw new Error('Email atau kata sandi salah. Periksa kembali kredensial admin Anda.');
        }
        throw new Error(rawErr || 'Autentikasi gagal.');
      }

      const accessToken = data.access_token;
      const user = data.user;
      if (!accessToken || !user || !user.id) {
        throw new Error('Respons autentikasi tidak valid.');
      }

      const profile = await this.fetchVerifiedAdminProfile(accessToken, user.id);
      if (!profile) {
        await this.signOut(accessToken);
        throw new Error('Akses ditolak: akun ini tidak memiliki hak akses Admin KDMP');
      }

      const verifiedTotp = Array.isArray(user.factors)
        ? user.factors.find((f) => f.factor_type === 'totp' && f.status === 'verified')
        : null;

      if (verifiedTotp) {
        const chalRes = await fetch(`${base}/auth/v1/factors/${encodeURIComponent(verifiedTotp.id)}/challenge`, {
          method: 'POST',
          headers: { apikey: state.supabaseConfig.anonKey, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
        });
        if (chalRes.ok) {
          const chalData = await chalRes.json().catch(() => ({}));
          if (chalData && chalData.id) {
            return {
              mfaRequired: true,
              factorId: verifiedTotp.id,
              challengeId: chalData.id,
              accessToken,
              refreshToken: data.refresh_token || '',
              user,
              profile
            };
          }
        }
      }

      const roleLabel = profile.role === 'super_admin' ? 'Super Admin Kecamatan' : 'Admin Unit Desa Pawidean';
      return {
        mfaRequired: false,
        mode: 'supabase',
        session: {
          email: profile.email || user.email,
          label: profile.full_name || user.email,
          role: profile.role,
          roleLabel,
          unitSlug: 'pawidean',
          authMode: 'supabase',
          accessToken,
          mfaEnabled: Array.isArray(user.factors) && user.factors.some((f) => f.status === 'verified')
        }
      };
    }

    throw new Error('Endpoint /api/admin/login belum aktif pada server statis lokal ini. Deploy ke Vercel atau jalankan dengan `vercel dev`.');
  },
  async verifyMfaChallenge(accessToken, factorId, challengeId, code) {
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    const res = await fetch(`${base}/auth/v1/factors/${encodeURIComponent(factorId)}/verify`, {
      method: 'POST',
      headers: { apikey: state.supabaseConfig.anonKey, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge_id: challengeId, code: String(code || '').trim() })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || 'Kode verifikasi 2FA tidak valid.');
    return { accessToken: data.access_token || accessToken, refreshToken: data.refresh_token || '' };
  },
  async enrollTotpMfa() {
    if (!this.isConfigured() || !state.session || !state.session.accessToken) {
      throw new Error('Aktifkan koneksi Supabase Auth untuk menggunakan 2FA Authenticator.');
    }
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    const res = await fetch(`${base}/auth/v1/factors`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ factor_type: 'totp', friendly_name: 'KDMP Admin Authenticator' })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || 'Gagal membuat faktor 2FA TOTP.');
    return data;
  },
  async verifySession(force = false) {
    if (!force && state.session && Date.now() - (state.lastSessionVerifiedAt || 0) < 60000) return true;

    // 1) Cek HttpOnly Cookie via GET /api/admin/session
    try {
      const res = await fetch('/api/admin/session', { method: 'GET', credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data && data.authenticated && data.session) {
          const prevToken = state.session && state.session.accessToken ? state.session.accessToken : '';
          state.session = {
            ...data.session,
            accessToken: data.session.accessToken || prevToken || ''
          };
          state.lastSessionVerifiedAt = Date.now();
          persistState();
          return true;
        }
        if (state.session && state.session.authMode === 'cookie') {
          state.session = null;
          state.lastSessionVerifiedAt = 0;
          persistState();
          return false;
        }
      }
    } catch (_) { /* ignore on static local preview */ }

    // 2) Fallback: cek sesi Supabase JWT jika mode supabase
    if (!state.session || !state.session.accessToken) return false;
    await this.loadRuntimeConfig();
    if (!this.isConfigured()) return state.session.authMode === 'cookie';
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    try {
      const userRes = await fetch(`${base}/auth/v1/user`, {
        headers: { apikey: state.supabaseConfig.anonKey, Authorization: `Bearer ${state.session.accessToken}` }
      });
      if (!userRes.ok) {
        await this.signOut();
        return false;
      }
      const user = await userRes.json();
      const profile = await this.fetchVerifiedAdminProfile(state.session.accessToken, user.id);
      if (!profile) {
        await this.signOut();
        return false;
      }
      state.session.role = profile.role;
      state.session.label = profile.full_name || user.email;
      state.session.roleLabel = profile.role === 'super_admin' ? 'Super Admin Kecamatan' : 'Admin Unit Desa Pawidean';
      state.session.email = profile.email || user.email;
      state.session.mfaEnabled = Array.isArray(user.factors) && user.factors.some((f) => f.status === 'verified');
      state.lastSessionVerifiedAt = Date.now();
      persistState();
      return true;
    } catch (_) {
      return false;
    }
  },
  async updatePassword(newPassword) {
    if (!this.isConfigured() || !state.session || !state.session.accessToken) {
      throw new Error('Mode Hybrid Cookie aktif: ubah ADMIN_PASSWORD langsung melalui Vercel Project Settings > Environment Variables.');
    }
    const pwd = String(newPassword || '');
    if (pwd.length < 8) {
      throw new Error('Kata sandi baru minimal 8 karakter.');
    }
    const base = state.supabaseConfig.url.replace(/\/+$/, '');
    const res = await fetch(`${base}/auth/v1/user`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify({ password: pwd })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || 'Gagal memperbarui kata sandi.');
    return true;
  },
  applyUnitSnapshot(slug, u, docs, banks, officers, services, partnerships, products, batches, posts) {
    const unit = getUnit(slug);
    unit.id = u.id;
    unit.code = u.code || unit.code;
    unit.name = u.name || unit.name;
    if (u.about) unit.about = u.about;
    if (u.nik) unit.nikKoperasi = u.nik;
    if (u.nib) unit.legalNib = u.nib;
    if (u.npwp) unit.legalNpwp = u.npwp;
    if (u.sk_ahu_number) unit.legalSkAhu = u.sk_ahu_number;
    if (u.deed_number) unit.deedNumber = u.deed_number;
    if (u.address) unit.address = u.address;
    if (u.postal_code && unit.addressDetail) unit.addressDetail.kodePos = u.postal_code;
    if (u.province && unit.addressDetail) unit.addressDetail.provinsi = u.province;
    if (u.regency && unit.addressDetail) unit.addressDetail.kabupaten = u.regency;
    if (u.district && unit.addressDetail) unit.addressDetail.kecamatan = u.district;
    if (u.village && unit.addressDetail) unit.addressDetail.desa = u.village;
    if (u.latitude && u.longitude) unit.coords = { lat: Number(u.latitude), lng: Number(u.longitude) };
    if (u.kemendagri_code) unit.kemendagriCode = u.kemendagri_code;

    if (Array.isArray(docs) && docs.length) {
      const grouped = { akta_pendirian: [], nib: [], npwp: [], sk_ahu: [] };
      docs.forEach((d) => {
        if (!grouped[d.doc_type]) return;
        grouped[d.doc_type].push({
          id: d.id, entityName: d.entity_name, number: d.doc_number || '',
          tag: d.tag || 'TERKINI', effectiveDate: d.effective_date || '', expiryDate: d.expiry_date || '',
          note: d.issuer_notes || '-', fileName: d.file_name || '', fileUrl: toAbsAsset(d.file_url || ''), isCurrent: Boolean(d.is_current)
        });
      });
      Object.keys(grouped).forEach((k) => { if (grouped[k].length) unit.documents[k] = grouped[k]; });
    }

    if (Array.isArray(banks) && banks.length) {
      unit.bankAccounts = banks.map((b) => ({
        id: b.id, bank: b.bank_name, nomor: b.account_number, atasNama: b.account_holder,
        cabang: b.branch_notes || '', utama: Boolean(b.is_primary), isActive: Boolean(b.is_active)
      }));
    }

    if (Array.isArray(officers) && officers.length) {
      unit.pengurus = officers.filter((o) => o.officer_group === 'Pengurus').map((o) => ({
        id: o.id, officerGroup: 'Pengurus', name: o.full_name, role: o.position, sortOrder: o.sort_order
      }));
      unit.pengawas = officers.filter((o) => o.officer_group === 'Pengawas').map((o) => ({
        id: o.id, officerGroup: 'Pengawas', name: o.full_name, role: o.position, sortOrder: o.sort_order
      }));
    }

    if (Array.isArray(services) && services.length) {
      state.services = services.map((sv, idx) => ({
        id: sv.id, slug: sv.slug, icon: sv.icon || 'grid-2x2',
        title: sv.title, badge: sv.badge || 'Layanan Resmi',
        short: sv.description || '', requirements: sv.requirements || 'Terbuka bagi anggota & warga Desa Pawidean.',
        hours: sv.service_hours || 'Senin–Sabtu, 08.00–16.00 WIB',
        contactWa: sv.contact_wa || '6285951672870',
        waText: `Halo Pengurus KDMP Desa Pawidean, saya ingin informasi layanan ${sv.title}.`,
        sortOrder: Number(sv.sort_order ?? idx + 1),
        isActive: sv.is_active !== false,
        syncSource: sv.sync_source || 'admin',
        updatedAt: sv.updated_at || new Date().toISOString()
      }));
    }

    if (Array.isArray(partnerships) && partnerships.length) {
      state.partnerships = partnerships.map((p, idx) => ({
        id: p.id, unitSlug: slug, name: p.name, category: p.category || 'B2B',
        logoUrl: toAbsAsset(p.logo_url || ASSETS.logo), description: p.description || '',
        websiteUrl: p.website_url || '', sortOrder: Number(p.sort_order ?? idx + 1),
        isActive: p.is_active !== false, syncSource: p.sync_source || 'admin',
        updatedAt: p.updated_at || new Date().toISOString()
      }));
    }

    if (Array.isArray(products) && products.length) {
      state.catalog = products.map((p, idx) => ({
        id: p.id, sku: p.sku || p.slug, unitSlug: slug, name: p.name,
        category: CATEGORY_MAP[p.category] || 'Buah & Hasil Panen', dbCategory: p.category,
        isMangoIG: ['bibit', 'buah', 'olahan'].includes(p.category),
        price: Number(p.price), unitLabel: p.unit_label, stock: Number(p.stock_qty || 0),
        sortOrder: Number(p.sort_order ?? idx + 1), isActive: p.is_active !== false,
        syncSource: p.sync_source || 'admin', updatedAt: p.updated_at || new Date().toISOString(),
        image: toAbsAsset(p.image_url || ASSETS.buah), desc: p.description || ''
      }));
    }

    if (Array.isArray(batches) && batches.length) {
      state.qrBatches = batches.map((b) => ({
        code: b.batch_code, unitSlug: slug, commodity: CATEGORY_MAP[b.category] || b.category,
        productName: b.quantity_label || b.batch_code, date: b.harvest_or_prod_date,
        grade: b.status === 'verified' ? 'Terverifikasi Resmi KDMP' : b.status,
        ig: `IG ${b.ig_certificate_no}`, steps: [b.origin_location || 'Desa Pawidean', b.notes || 'Tercatat di sistem Supabase KDMP']
      }));
    }

    if (Array.isArray(posts) && posts.length) {
      const arts = posts.filter((p) => p.type === 'article');
      if (arts.length) {
        state.articles = arts.map((a) => ({
          id: a.id, slug: a.slug, category: a.location_label || 'Berita KDMP',
          date: formatIndoDate((a.published_at || a.created_at || '').slice(0, 10)),
          title: a.title, image: a.cover_image_url || ASSETS.hero,
          summary: a.excerpt || '', body: a.content || a.excerpt || ''
        }));
      }
    }
    return unit;
  },
  async syncFromEdgeCdn(slug = 'pawidean') {
    try {
      const res = await fetch(`/api/public/catalog?slug=${encodeURIComponent(slug)}`);
      if (!res.ok) return false;
      const json = await res.json();
      if (!json || !json.ok || !json.data || !json.data.unit) return false;
      const d = json.data;
      this.applyUnitSnapshot(slug, d.unit, d.docs, d.banks, d.officers, d.services, d.partnerships, d.products, d.batches, d.posts);
      state.supabaseConnected = true;
      return true;
    } catch (_) {
      return false;
    }
  },
  async syncUnitFromSupabase(slug = 'pawidean') {
    const isAdminAuth = Boolean(state.session && state.session.accessToken && ['super_admin', 'unit_admin'].includes(state.session.role));

    // HIGH CONCURRENCY: Pengunjung publik membaca dari Edge CDN (/api/public/catalog) terlebih dahulu
    if (!isAdminAuth) {
      const edgeOk = await this.syncFromEdgeCdn(slug);
      if (edgeOk) return true;
    }

    if (!this.isConfigured()) {
      state.supabaseConnected = false;
      return false;
    }
    try {
      const units = await this.request(`units?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1`);
      if (!units || !units.length) return false;
      const u = units[0];
      const activeFilter = isAdminAuth ? '' : '&is_active=eq.true';
      const [docs, banks, officers, services, partnerships, products, batches, posts] = await Promise.all([
        this.request(`unit_documents?unit_id=eq.${u.id}&order=is_current.desc,created_at.desc`).catch(() => []),
        this.request(`unit_bank_accounts?unit_id=eq.${u.id}&is_active=eq.true&order=is_primary.desc,created_at.asc`).catch(() => []),
        this.request(`unit_officers?unit_id=eq.${u.id}&is_active=eq.true&order=sort_order.asc`).catch(() => []),
        this.request(`unit_services?unit_id=eq.${u.id}${activeFilter}&order=sort_order.asc,created_at.asc`).catch(() => []),
        this.request(`partnerships?unit_id=eq.${u.id}${activeFilter}&order=sort_order.asc,created_at.asc`).catch(() => []),
        this.request(`products?unit_id=eq.${u.id}${activeFilter}&order=sort_order.asc,created_at.desc`).catch(() => []),
        this.request(`traceability_batches?unit_id=eq.${u.id}&order=harvest_or_prod_date.desc`).catch(() => []),
        this.request(`posts?is_published=eq.true&order=published_at.desc`).catch(() => [])
      ]);

      const unit = this.applyUnitSnapshot(slug, u, docs, banks, officers, services, partnerships, products, batches, posts);

      // STRICT RLS: Fetch members & sync_logs ONLY when authenticated as unit_admin / super_admin
      if (isAdminAuth) {
        const [mems, logs] = await Promise.all([
          this.request(`members?unit_id=eq.${u.id}&order=registered_at.desc,created_at.desc`).catch(() => null),
          this.request('sync_logs?order=created_at.desc&limit=50').catch(() => null)
        ]);
        if (Array.isArray(mems)) {
          unit.members = mems.map((m) => ({
            id: m.id, nama: m.full_name, tanggalTerdaftar: m.registered_at,
            jenisKelamin: m.gender, noHp: m.phone || 'Belum diisi',
            status: m.status || 'Aktif', peran: m.role_label || 'Anggota',
            alamat: m.address || 'Blok Desa Pawidean', custom: m.custom_fields || {}
          }));
        }
        if (Array.isArray(logs)) {
          state.syncLogs = logs.map((l) => ({
            id: l.id,
            time: (l.created_at || '').slice(0, 19).replace('T', ' '),
            direction: l.direction,
            table: l.sheet_name,
            action: l.action,
            recordId: l.record_id || '-',
            status: l.status,
            retryCount: l.retry_count || 0,
            note: l.error_message || `sync_source=${l.sync_source}`
          }));
        }
      }

      state.supabaseConnected = true;
      return true;
    } catch (_) {
      state.supabaseConnected = false;
      return false;
    }
  },
  async saveUnitMeta(unit) {
    if (!this.isConfigured() || !unit.id) return;
    await this.request(`units?id=eq.${unit.id}`, 'PATCH', {
      nik: unit.nikKoperasi,
      nib: unit.legalNib,
      npwp: unit.legalNpwp,
      sk_ahu_number: unit.legalSkAhu,
      deed_number: unit.deedNumber || '18',
      postal_code: unit.addressDetail ? unit.addressDetail.kodePos : '45273',
      address: unit.address
    });
  },
  async saveDocument(unit, docType, entry, isNew) {
    if (!this.isConfigured() || !unit.id) return;
    const isIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(entry.effectiveDate || '');
    const isIsoExp = /^\d{4}-\d{2}-\d{2}$/.test(entry.expiryDate || '');
    const payload = {
      unit_id: unit.id, doc_type: docType, entity_name: entry.entityName,
      doc_number: entry.number, tag: entry.tag,
      effective_date: isIsoDate ? entry.effectiveDate : null,
      expiry_date: isIsoExp ? entry.expiryDate : null,
      issuer_notes: entry.note, file_name: entry.fileName || null,
      file_url: entry.fileUrl || null, is_current: Boolean(entry.isCurrent)
    };
    if (isNew) {
      await this.request(`unit_documents?unit_id=eq.${unit.id}&doc_type=eq.${docType}`, 'PATCH', { is_current: false });
      const created = await this.request('unit_documents', 'POST', [payload], { Prefer: 'return=representation' });
      if (created && created[0]) entry.id = created[0].id;
    } else if (entry.id && /^[0-9a-f-]{36}$/i.test(entry.id)) {
      await this.request(`unit_documents?id=eq.${entry.id}`, 'PATCH', payload);
    }
  },
  async saveBankAccount(unit, acc, isNew) {
    if (!this.isConfigured() || !unit.id) return;
    if (acc.utama) await this.request(`unit_bank_accounts?unit_id=eq.${unit.id}`, 'PATCH', { is_primary: false });
    const payload = {
      unit_id: unit.id, bank_name: acc.bank, account_number: acc.nomor,
      account_holder: acc.atasNama, branch_notes: acc.cabang,
      is_primary: Boolean(acc.utama), is_active: true
    };
    if (isNew) {
      const created = await this.request('unit_bank_accounts', 'POST', [payload], { Prefer: 'return=representation' });
      if (created && created[0]) acc.id = created[0].id;
    } else if (acc.id && /^[0-9a-f-]{36}$/i.test(acc.id)) {
      await this.request(`unit_bank_accounts?id=eq.${acc.id}`, 'PATCH', payload);
    }
  },
  async deleteBankAccount(accId) {
    if (!this.isConfigured() || !accId || !/^[0-9a-f-]{36}$/i.test(accId)) return;
    await this.request(`unit_bank_accounts?id=eq.${accId}`, 'DELETE');
  },
  async saveOfficer(unit, officer, isNew) {
    if (!this.isConfigured() || !unit.id) return;
    const payload = {
      unit_id: unit.id, officer_group: officer.officerGroup,
      full_name: officer.name, position: officer.role,
      sort_order: officer.sortOrder || 0, is_active: true
    };
    if (isNew) {
      const created = await this.request('unit_officers', 'POST', [payload], { Prefer: 'return=representation' });
      if (created && created[0]) officer.id = created[0].id;
    } else if (officer.id && /^[0-9a-f-]{36}$/i.test(officer.id)) {
      await this.request(`unit_officers?id=eq.${officer.id}`, 'PATCH', payload);
    }
  },
  async saveMember(unit, member, isNew) {
    const nowIso = new Date().toISOString();
    const payload = {
      unit_id: unit.id, full_name: member.nama, registered_at: member.tanggalTerdaftar,
      gender: member.jenisKelamin, phone: member.noHp, status: member.status,
      role_label: member.peran, address: member.alamat, custom_fields: member.custom || {},
      sync_source: 'admin'
    };
    if (this.isConfigured() && unit.id) {
      if (isNew) {
        const created = await this.request('members', 'POST', [payload], { Prefer: 'return=representation' });
        if (created && created[0]) member.id = created[0].id;
      } else if (member.id && /^[0-9a-f-]{36}$/i.test(member.id)) {
        await this.request(`members?id=eq.${member.id}`, 'PATCH', payload);
      }
    }
    this.pushToGoogleSheetsAsync('members', isNew ? 'create' : 'update', { id: member.id, ...payload, updated_at: nowIso });
  },
  async deleteMember(memberId) {
    if (this.isConfigured() && memberId && /^[0-9a-f-]{36}$/i.test(memberId)) {
      await this.request(`members?id=eq.${memberId}`, 'DELETE');
    }
    this.pushToGoogleSheetsAsync('members', 'delete', { id: memberId, status: 'Non-Aktif', updated_at: new Date().toISOString() });
  },
  async saveProduct(unit, item, isNew) {
    const nowIso = new Date().toISOString();
    const dbCat = item.dbCategory || CATEGORY_TO_DB[item.category] || 'buah';
    const slug = (item.sku || item.name || 'sku').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `sku-${Date.now()}`;
    const payload = {
      unit_id: unit.id, sku: item.sku, name: item.name, slug,
      category: dbCat, unit_label: item.unitLabel || 'paket',
      price: Number(item.price || 0), stock_qty: Number(item.stock || 0),
      image_url: item.image || ASSETS.buah, description: item.desc || '',
      sort_order: Number(item.sortOrder || 0), is_active: item.isActive !== false,
      sync_source: 'admin'
    };
    if (this.isConfigured() && unit.id) {
      if (isNew || !/^[0-9a-f-]{36}$/i.test(String(item.id || ''))) {
        const created = await this.request('products', 'POST', [payload], { Prefer: 'return=representation' });
        if (created && created[0]) item.id = created[0].id;
      } else {
        await this.request(`products?id=eq.${item.id}`, 'PATCH', payload);
      }
    }
    item.updatedAt = nowIso;
    item.syncSource = 'admin';
    this.pushToGoogleSheetsAsync('catalog_items', isNew ? 'create' : 'update', { id: item.id, ...payload, updated_at: nowIso });
  },
  async deleteProduct(item) {
    if (this.isConfigured() && item && /^[0-9a-f-]{36}$/i.test(String(item.id || ''))) {
      await this.request(`products?id=eq.${item.id}`, 'DELETE');
    }
    this.pushToGoogleSheetsAsync('catalog_items', 'delete', { id: item.id, sku: item.sku, name: item.name, is_active: false, updated_at: new Date().toISOString() });
  },
  async saveService(unit, svc, isNew) {
    const nowIso = new Date().toISOString();
    const slug = (svc.slug || svc.title || 'layanan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `svc-${Date.now()}`;
    svc.slug = slug;
    const payload = {
      unit_id: unit.id, slug, title: svc.title, icon: svc.icon || 'grid-2x2',
      badge: svc.badge || 'Layanan Resmi', description: svc.short || '',
      requirements: svc.requirements || '', service_hours: svc.hours || '',
      contact_wa: svc.contactWa || '6285951672870',
      sort_order: Number(svc.sortOrder || 0), is_active: svc.isActive !== false,
      sync_source: 'admin'
    };
    if (this.isConfigured() && unit.id) {
      if (isNew || !/^[0-9a-f-]{36}$/i.test(String(svc.id || ''))) {
        const created = await this.request('unit_services', 'POST', [payload], { Prefer: 'return=representation' });
        if (created && created[0]) svc.id = created[0].id;
      } else {
        await this.request(`unit_services?id=eq.${svc.id}`, 'PATCH', payload);
      }
    }
    svc.updatedAt = nowIso;
    svc.syncSource = 'admin';
    this.pushToGoogleSheetsAsync('services', isNew ? 'create' : 'update', { id: svc.id, ...payload, updated_at: nowIso });
  },
  async deleteService(svc) {
    if (this.isConfigured() && svc && /^[0-9a-f-]{36}$/i.test(String(svc.id || ''))) {
      await this.request(`unit_services?id=eq.${svc.id}`, 'DELETE');
    }
    this.pushToGoogleSheetsAsync('services', 'delete', { id: svc.id, slug: svc.slug, title: svc.title, is_active: false, updated_at: new Date().toISOString() });
  },
  async savePartnership(unit, partner, isNew) {
    const nowIso = new Date().toISOString();
    const payload = {
      unit_id: unit.id, name: partner.name, category: partner.category || 'B2B',
      logo_url: partner.logoUrl || ASSETS.logo, description: partner.description || '',
      website_url: partner.websiteUrl || '', sort_order: Number(partner.sortOrder || 0),
      is_active: partner.isActive !== false, sync_source: 'admin'
    };
    if (this.isConfigured() && unit.id) {
      if (isNew || !/^[0-9a-f-]{36}$/i.test(String(partner.id || ''))) {
        const created = await this.request('partnerships', 'POST', [payload], { Prefer: 'return=representation' });
        if (created && created[0]) partner.id = created[0].id;
      } else {
        await this.request(`partnerships?id=eq.${partner.id}`, 'PATCH', payload);
      }
    }
    partner.updatedAt = nowIso;
    partner.syncSource = 'admin';
    this.pushToGoogleSheetsAsync('partnerships', isNew ? 'create' : 'update', { id: partner.id, ...payload, updated_at: nowIso });
  },
  async deletePartnership(partner) {
    if (this.isConfigured() && partner && /^[0-9a-f-]{36}$/i.test(String(partner.id || ''))) {
      await this.request(`partnerships?id=eq.${partner.id}`, 'DELETE');
    }
    this.pushToGoogleSheetsAsync('partnerships', 'delete', { id: partner.id, name: partner.name, is_active: false, updated_at: new Date().toISOString() });
  },
  pushToGoogleSheetsAsync(sheetName, action, rowData) {
    // Non-blocking push ke API server-side POST /api/sync/push (tidak pernah menghambat UI Admin)
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const logEntry = {
      id: 'log-' + Date.now(), time: nowStr, direction: 'admin_to_sheets',
      table: sheetName, action, recordId: String(rowData.id || '-'),
      status: 'pending', retryCount: 0, note: 'Mengirim ke /api/sync/push...'
    };
    state.syncLogs.unshift(logEntry);
    if (state.syncLogs.length > 60) state.syncLogs.length = 60;
    persistState();

    const headers = { 'Content-Type': 'application/json' };
    if (state.session && state.session.accessToken) {
      headers.Authorization = `Bearer ${state.session.accessToken}`;
    }
    return fetch('/api/sync/push', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: JSON.stringify({ sheetName, action, rowData })
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          logEntry.status = 'success';
          logEntry.note = `Tersinkron ke tab ${sheetName} (percobaan: ${data.attempts || 1})`;
        } else {
          logEntry.status = 'failed';
          logEntry.note = data.error || `HTTP ${res.status} (atur GOOGLE_APPS_SCRIPT_URL & SHEETS_SYNC_SECRET di .env)`;
        }
        persistState();
        return data;
      })
      .catch((err) => {
        logEntry.status = 'failed';
        logEntry.note = err && err.message ? err.message : 'Endpoint /api/sync/push belum aktif di lokal';
        persistState();
        return { ok: false };
      });
  },
  async submitInquiry(unit, payload) {
    const row = {
      unit_id: unit && unit.id ? unit.id : null,
      topic: payload.topic || 'pendaftaran_anggota',
      is_export_rfq: Boolean(payload.isExportRfq),
      sender_name: payload.sender,
      sender_phone: payload.contact,
      company_name: payload.org || null,
      product_interest: payload.interest || null,
      estimated_volume: payload.volume || null,
      message: payload.message
    };
    try {
      const r = await fetch('/api/public/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'inquiry', payload: row })
      });
      if (r.ok) return;
    } catch (_) { /* fallback to direct REST */ }
    if (!this.isConfigured()) return;
    await this.request('inquiries', 'POST', [row], { Prefer: 'return=minimal' });
  },
  async createOrder(unit, order, items) {
    const orderBody = {
      order_code: order.orderCode, unit_id: unit && unit.id ? unit.id : null,
      customer_name: order.customerName, customer_phone: order.customerWa,
      destination_city: order.destinationCity || 'Indramayu',
      needs_wood_crate: Boolean(order.needsWoodCrate),
      subtotal_amount: order.subtotal, shipping_fee: order.shippingFee,
      packing_fee: order.packingFee, total_amount: order.total,
      payment_scheme: 'full', order_status: 'pending_payment'
    };
    const itemBodies = items.map((it) => ({
      product_id: it.productId, product_name_snapshot: it.name,
      unit_snapshot: it.unitLabel, unit_price_snapshot: it.price, quantity: it.qty
    }));
    try {
      const r = await fetch('/api/public/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'order', order: orderBody, items: itemBodies })
      });
      if (r.ok) return;
    } catch (_) { /* fallback to direct REST */ }
    if (!this.isConfigured() || !unit.id) return;
    const created = await this.request('orders', 'POST', [orderBody], { Prefer: 'return=representation' });
    if (created && created[0] && items.length) {
      const orderId = created[0].id;
      const validItems = itemBodies.filter((it) => /^[0-9a-f-]{36}$/i.test(String(it.product_id || '')));
      if (validItems.length) {
        await this.request('order_items', 'POST', validItems.map((it) => ({ ...it, order_id: orderId })), { Prefer: 'return=minimal' });
      }
      await this.request('payments', 'POST', [{
        order_id: orderId, unit_id: unit.id, stage: 'full',
        method: 'qris_unit', amount: order.total, status: 'pending'
      }], { Prefer: 'return=minimal' });
    }
  }
};
