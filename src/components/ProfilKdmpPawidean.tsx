'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  FileText,
  MapPin,
  Building2,
  ShieldCheck,
  Store,
  Sprout,
  X,
  ExternalLink,
  Download,
  History,
  Landmark
} from 'lucide-react';

type MainTab = 'profil' | 'dokumen' | 'bank' | 'gerai' | 'potensi';
type DocTab = 'akta_pendirian' | 'nib' | 'npwp' | 'sk_ahu';

interface Person {
  name: string;
  role: string;
}

interface LegalDocRow {
  no: number;
  entityName: string;
  statusBadge: string;
  typeBadge: string;
  number: string;
  effectiveDate: string;
  expiryDate: string;
  note: string;
  fileUrl: string;
}

const KDMP_PAWIDEAN = {
  name: 'Koperasi Desa Merah Putih Pawidean',
  nikKoperasi: '3212130140003',
  nib: '1507250125545',
  npwp: '1000000003774766',
  skAhu: 'AHU-0068189.AH.01.29.TAHUN 2025',
  about: 'Koperasi Desa yang bergerak di bidang perdagangan, hasil bumi (termasuk Mangga Gedong Gincu Indramayu ID G 000000205), dan simpan pinjam sesuai Inpres No. 9 Tahun 2025.',
  address: {
    provinsi: 'JAWA BARAT',
    kabupaten: 'KAB. INDRAMAYU',
    kecamatan: 'JATIBARANG',
    desa: 'PAWIDEAN',
    kodePos: '45273',
    lengkap: 'Blok Desa RT. 014 RW. 004, Desa Pawidean'
  },
  coords: '-6.43667,108.29250',
  pengurus: [
    { name: 'Yahya S Tp', role: 'Ketua' },
    { name: 'Torih', role: 'Wakil Ketua Bidang Usaha' },
    { name: 'Ulwiyah', role: 'Wakil Ketua Bidang Anggota' },
    { name: 'Lutfi Anwar', role: 'Sekretaris' },
    { name: 'Nurismo M Pd', role: 'Bendahara' }
  ] as Person[],
  pengawas: [
    { name: 'Warsono', role: 'Ketua' },
    { name: 'Agus Apriliatno', role: 'Anggota' },
    { name: 'Wartono', role: 'Anggota' }
  ] as Person[],
  bankAccounts: [
    {
      bank: 'Bank Mandiri',
      number: '1340031434763',
      holder: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
      branch: 'Rekening Resmi Utama KDMP Desa Pawidean',
      isPrimary: true
    }
  ],
  documents: {
    akta_pendirian: {
      title: 'Akta Pendirian',
      desc: 'Akta notaris pendirian koperasi beserta riwayat perubahannya.',
      rows: [
        {
          no: 1,
          entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          statusBadge: 'Terkini',
          typeBadge: 'PEMBENTUKAN',
          number: '18',
          effectiveDate: '16 Juni 2025',
          expiryDate: '-',
          note: 'Notaris Kusni Triharto, S.H., M.Kn. (Kab. Indramayu)',
          fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf'
        }
      ] as LegalDocRow[]
    },
    nib: {
      title: 'Nomor Induk Berusaha (NIB)',
      desc: 'Identitas resmi berusaha koperasi yang diterbitkan melalui OSS.',
      rows: [
        {
          no: 1,
          entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          statusBadge: 'Terkini',
          typeBadge: 'TERBIT OSS',
          number: '1507250125545',
          effectiveDate: '2025',
          expiryDate: '-',
          note: 'Lembaga OSS — Bidang Perdagangan, Hasil Bumi & Simpan Pinjam',
          fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf'
        }
      ] as LegalDocRow[]
    },
    npwp: {
      title: 'Nomor Pokok Wajib Pajak (NPWP)',
      desc: 'Identitas perpajakan resmi badan hukum Koperasi Desa Merah Putih Pawidean (KPP Pratama Indramayu).',
      rows: [
        {
          no: 1,
          entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          statusBadge: 'Terkini',
          typeBadge: 'TERDAFTAR DJP',
          number: '1000000003774766',
          effectiveDate: '10 Juli 2025',
          expiryDate: '-',
          note: 'KPP Pratama Indramayu — Blok Desa RT. 014 RW. 004, Pawidean, Jatibarang',
          fileUrl: '/dokumen/npwp-kdmp-pawidean.pdf'
        }
      ] as LegalDocRow[]
    },
    sk_ahu: {
      title: 'Surat Keputusan Kemenkumham (SK AHU)',
      desc: 'Keputusan Menteri Hukum RI tentang Pengesahan Pendirian Badan Hukum Koperasi.',
      rows: [
        {
          no: 1,
          entityName: 'KOPERASI DESA MERAH PUTIH PAWIDEAN',
          statusBadge: 'Terkini',
          typeBadge: 'PENGESAHAN',
          number: 'AHU-0068189.AH.01.29.TAHUN 2025',
          effectiveDate: '24 Juni 2025',
          expiryDate: '-',
          note: 'Ditetapkan di Jakarta a.n. Menteri Hukum RI (Dirjen AHU: Widodo)',
          fileUrl: '/dokumen/sk-ahu-kdmp-pawidean.pdf'
        }
      ] as LegalDocRow[]
    }
  }
};

export default function ProfilKdmpPawidean() {
  const [activeTab, setActiveTab] = useState<MainTab>('profil');
  const [activeDocTab, setActiveDocTab] = useState<DocTab>('akta_pendirian');
  const [copied, setCopied] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);
  const [showKlasifikasi, setShowKlasifikasi] = useState(false);
  const [showStrukturZoom, setShowStrukturZoom] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; row: LegalDocRow } | null>(null);

  const fullAddressText = `${KDMP_PAWIDEAN.name}, ${KDMP_PAWIDEAN.address.lengkap}, Desa ${KDMP_PAWIDEAN.address.desa}, Kec. ${KDMP_PAWIDEAN.address.kecamatan}, ${KDMP_PAWIDEAN.address.kabupaten}, ${KDMP_PAWIDEAN.address.provinsi} ${KDMP_PAWIDEAN.address.kodePos}`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(fullAddressText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullAddressText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const currentDoc = KDMP_PAWIDEAN.documents[activeDocTab];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-[#0F172A]">
      {/* TOP SUB-NAVIGATION TABS (Adopsi Baris Tab Profil) */}
      <div
        role="tablist"
        aria-label="Navigasi Profil KDMP Pawidean"
        className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 mb-6 pb-px"
      >
        {[
          { id: 'profil', label: 'Profil' },
          { id: 'dokumen', label: 'Dokumen Koperasi' },
          { id: 'bank', label: 'Akun Bank' },
          { id: 'gerai', label: 'Gerai & 6 Layanan' },
          { id: 'potensi', label: 'Potensi Desa & KBLI' }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id as MainTab)}
              className={`shrink-0 px-4 py-3 text-sm font-bold border-b-2 transition ${
                isActive
                  ? 'border-[#991B1B] text-[#991B1B]'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFIL (Layout 2 Kolom Asimetris + Kedudukan/Peta + Pengurus/Pengawas) */}
      {activeTab === 'profil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI (~30%): Kartu Identitas Koperasi */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Banner + Overlapping Avatar */}
            <div className="relative h-36 bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-slate-900">
              <div className="absolute -bottom-8 left-5 w-16 h-16 rounded-full bg-white p-1 shadow-md border border-slate-200">
                <div className="w-full h-full rounded-full bg-red-50 text-[#991B1B] flex items-center justify-center">
                  <Building2 className="w-7 h-7" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="pt-11 px-5 pb-5 space-y-4">
              <div>
                <h1 className="text-lg font-extrabold text-[#0F172A] leading-snug">
                  {KDMP_PAWIDEAN.name}
                </h1>
                <p className="text-xs font-medium text-[#475569] mt-0.5">
                  Unit Desa Resmi • Kecamatan Jatibarang
                </p>
              </div>

              <dl className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">NIK Koperasi:</dt>
                  <dd className="font-mono font-bold text-[#0F172A]">{KDMP_PAWIDEAN.nikKoperasi}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">NIB:</dt>
                  <dd className="font-mono font-bold text-[#0F172A]">{KDMP_PAWIDEAN.nib}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#475569]">NPWP:</dt>
                  <dd className="font-mono font-bold text-[#0F172A]">{KDMP_PAWIDEAN.npwp}</dd>
                </div>
                <div className="pt-1">
                  <dt className="text-[#475569]">SK Pembentukan:</dt>
                  <dd className="font-mono font-bold text-[#0F172A] mt-0.5 break-all">
                    {KDMP_PAWIDEAN.skAhu}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowKlasifikasi(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] text-xs font-bold text-[#0F172A] transition"
                >
                  Lihat Klasifikasi
                </button>
                <div className="w-full py-2.5 px-4 rounded-xl bg-[#D97706] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Berbadan Hukum
                </div>
              </div>
            </div>
          </aside>

          {/* KOLOM KANAN (~70%): Tentang + Kedudukan/Peta + Pengurus/Pengawas */}
          <div className="lg:col-span-8 space-y-6">
            {/* Blok 1: Tentang Koperasi */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <h2 className="text-base font-extrabold text-[#0F172A] mb-1.5">Tentang Koperasi</h2>
              <p className="text-sm text-[#475569] leading-relaxed">{KDMP_PAWIDEAN.about}</p>
            </div>

            {/* Blok 2: Kedudukan & Peta (Split 2 Kolom) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <h2 className="text-base font-extrabold text-[#0F172A] mb-4">Kedudukan</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                {/* Field Administratif + Tombol Salin */}
                <div className="flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Provinsi</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.provinsi}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Kabupaten/Kota</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.kabupaten}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Kecamatan</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.kecamatan}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Kelurahan/Desa</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.desa}</strong>
                    </div>
                    <div className="col-span-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Kode Pos</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.kodePos}</strong>
                    </div>
                    <div className="col-span-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                      <span className="block text-[11px] text-[#475569]">Alamat Lengkap</span>
                      <strong className="text-[#0F172A] mt-0.5 block">{KDMP_PAWIDEAN.address.lengkap}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold flex items-center justify-center gap-2 transition"
                  >
                    {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                    {copied ? 'Alamat Tersalin' : 'Salin Alamat'}
                  </button>
                </div>

                {/* Embed Peta Lazy-Load */}
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[240px] flex flex-col">
                  <iframe
                    title="Peta Lokasi KDMP Desa Pawidean"
                    src={`https://www.google.com/maps?q=${KDMP_PAWIDEAN.coords}&z=15&output=embed`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full flex-1 min-h-[205px] border-0"
                  />
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${KDMP_PAWIDEAN.coords}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 bg-white border-t border-slate-200 text-xs font-bold text-[#991B1B] hover:bg-red-50 flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    Buka di Google Maps
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Blok 3: Kartu Pengurus & Pengawas */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A] mb-3">Pengurus</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {KDMP_PAWIDEAN.pengurus.map((person) => (
                    <div
                      key={person.name}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200"
                    >
                      <span className="w-9 h-9 rounded-full bg-red-100 text-[#991B1B] font-extrabold text-xs flex items-center justify-center shrink-0">
                        {person.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#0F172A] truncate">{person.name}</div>
                        <div className="text-[11px] font-medium text-[#475569] leading-tight">{person.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <h2 className="text-base font-extrabold text-[#0F172A] mb-3">Pengawas</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {KDMP_PAWIDEAN.pengawas.map((person) => (
                    <div
                      key={person.name}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200"
                    >
                      <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-900 font-extrabold text-xs flex items-center justify-center shrink-0">
                        {person.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#0F172A] truncate">{person.name}</div>
                        <div className="text-[11px] font-medium text-[#475569] leading-tight">{person.role}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0F172A]">Bagan Struktur Pengawas &amp; Pengurus</h2>
                    <p className="text-xs text-[#475569]">Bagan resmi struktur organisasi {KDMP_PAWIDEAN.name}.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowStrukturZoom(true)}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] text-xs font-bold text-[#0F172A] transition"
                  >
                    Perbesar Bagan
                  </button>
                </div>
                <figure className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3 sm:p-4 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowStrukturZoom(true)}
                    aria-label="Perbesar bagan struktur pengawas dan pengurus KDMP Pawidean"
                    className="block w-full max-w-2xl mx-auto cursor-zoom-in"
                  >
                    <img
                      src="/assets/struktur-kepengurusan-pawidean.webp"
                      alt="Struktur Pengawas dan Pengurus Koperasi Desa Merah Putih Pawidean"
                      width={883}
                      height={900}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-auto rounded-xl shadow-xs border border-slate-200 bg-white hover:opacity-95 transition"
                    />
                  </button>
                </figure>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DOKUMEN KOPERASI (Repositori Legalitas Publik Read-Only) */}
      {activeTab === 'dokumen' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F172A]">Dokumen Legalitas Publik</h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              Riwayat dokumen legalitas resmi Koperasi Desa Merah Putih Pawidean. Dokumen internal (NPWP, SKT Pajak, Akun Bank, BA Rapat Anggota) dikelola khusus melalui Panel Admin.
            </p>
          </div>

          {/* Sub-Tab Kategori Dokumen dengan Counter & Status Dot */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'akta_pendirian', label: 'Akta Pendirian', count: KDMP_PAWIDEAN.documents.akta_pendirian.rows.length },
                { id: 'nib', label: 'NIB', count: KDMP_PAWIDEAN.documents.nib.rows.length },
                { id: 'npwp', label: 'NPWP', count: KDMP_PAWIDEAN.documents.npwp.rows.length },
                { id: 'sk_ahu', label: 'SK AHU', count: KDMP_PAWIDEAN.documents.sk_ahu.rows.length }
              ] as const
            ).map((sub) => {
              const active = activeDocTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setActiveDocTab(sub.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition ${
                    active
                      ? 'bg-red-50 border-[#991B1B] text-[#991B1B]'
                      : 'bg-white border-slate-200 text-[#475569] hover:border-slate-300'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${active ? 'bg-[#991B1B]' : 'bg-emerald-500'}`} />
                  {sub.label}
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[#0F172A] text-[10px]">
                    {sub.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Header Sub-Dokumen */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200">
            <span className="w-10 h-10 rounded-xl bg-[#991B1B] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">{currentDoc.title}</h3>
              <p className="text-xs text-[#475569] mt-0.5">{currentDoc.desc}</p>
            </div>
          </div>

          {/* Riwayat Dokumen: Tabel Desktop + Kartu Mobile */}
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] mb-3">
              <History className="w-4 h-4 text-[#991B1B]" aria-hidden="true" />
              <span>Riwayat Dokumen</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px]">
                {currentDoc.rows.length}
              </span>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#991B1B] text-white">
                  <tr>
                    <th className="py-3 px-4 font-bold">No.</th>
                    <th className="py-3 px-4 font-bold">Nama Tertera pada Dokumen</th>
                    <th className="py-3 px-4 font-bold">Nomor</th>
                    <th className="py-3 px-4 font-bold">Tanggal Berlaku</th>
                    <th className="py-3 px-4 font-bold">Keterangan</th>
                    <th className="py-3 px-4 font-bold text-center">File</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {currentDoc.rows.map((row) => (
                    <tr key={row.number} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold">{row.no}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-[#0F172A]">{row.entityName}</div>
                        <div className="flex gap-1.5 mt-1">
                          <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">
                            {row.statusBadge}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {row.typeBadge}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0F172A]">{row.number}</td>
                      <td className="py-3.5 px-4 font-semibold">{row.effectiveDate}</td>
                      <td className="py-3.5 px-4 text-[#475569]">{row.note}</td>
                      <td className="py-3.5 px-4 text-center">
                        {row.fileUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc({ title: currentDoc.title, row })}
                            aria-label={`Lihat file PDF ${currentDoc.title}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] font-bold transition"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            Lihat File
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Admin Only</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards (<768px) */}
            <div className="md:hidden space-y-3">
              {currentDoc.rows.map((row) => (
                <div key={row.number} className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">
                      {row.statusBadge} • {row.typeBadge}
                    </span>
                    <span className="font-semibold text-[#475569]">{row.effectiveDate}</span>
                  </div>
                  <div className="font-extrabold text-[#0F172A]">{row.entityName}</div>
                  <div className="font-mono font-bold text-[#991B1B] break-all">No: {row.number}</div>
                  <p className="text-[#475569]">{row.note}</p>
                  {row.fileUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ title: currentDoc.title, row })}
                      className="mt-2 w-full py-2 px-3 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-white font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      Lihat File
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2B: AKUN BANK RESMI */}
      {activeTab === 'bank' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F172A]">Akun Bank Resmi Koperasi</h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              Rekening resmi operasional Koperasi Desa Merah Putih Pawidean. Penambahan atau perubahan rekening dilakukan melalui Panel Admin terlindungi RLS.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {KDMP_PAWIDEAN.bankAccounts.map((acc) => (
              <div
                key={acc.number}
                className="rounded-2xl p-5 text-white shadow-md flex flex-col justify-between gap-4 bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#B91C1C]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold">{acc.bank}</span>
                      {acc.isPrimary && (
                        <span className="px-2 py-0.5 rounded-full bg-[#D97706] text-white text-[10px] font-extrabold">
                          Rekening Utama
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-red-100 mt-0.5">{acc.branch}</p>
                  </div>
                  <span className="w-10 h-10 rounded-xl bg-white/15 text-amber-300 flex items-center justify-center shrink-0">
                    <Landmark className="w-5 h-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-red-200">Nomor Rekening</p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xl sm:text-2xl font-mono font-extrabold tracking-wider">{acc.number}</p>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(acc.number).catch(() => {});
                        setCopiedBank(true);
                        setTimeout(() => setCopiedBank(false), 2500);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#991B1B] hover:bg-red-50 text-xs font-bold transition"
                    >
                      {copiedBank ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                      {copiedBank ? 'Tersalin' : 'Salin No. Rekening'}
                    </button>
                  </div>
                  <p className="text-xs font-bold text-amber-200 pt-1">A.N. {acc.holder}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: GERAI & 6 LAYANAN */}
      {activeTab === 'gerai' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-start gap-4">
          <Store className="w-8 h-8 text-[#991B1B] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-extrabold text-[#0F172A]">Gerai &amp; 6 Layanan KDMP Pawidean</h2>
            <p className="text-sm text-[#475569] mt-1">
              Tautkan tab ini ke komponen 6 Layanan KDMP (Simpan Pinjam Bank Himbara 6%/tahun &amp; Simkopdes, Usaha Tani &amp; Hasil Panen, Sembako Murah Tanpa Tengkulak, Pengelolaan Produk UMKM Lokal, Pupuk &amp; Saprotan HET, serta Apotek &amp; Layanan Kesehatan Desa) dan katalog khusus unit Pawidean.
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: POTENSI DESA & KBLI */}
      {activeTab === 'potensi' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-start gap-4">
          <Sprout className="w-8 h-8 text-[#D97706] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-extrabold text-[#0F172A]">Potensi Desa Pawidean &amp; Bidang Usaha</h2>
            <p className="text-sm text-[#475569] mt-1">
              Perdagangan kebutuhan pokok tanpa tengkulak, penyerapan hasil bumi &amp; komoditas unggulan Mangga Gedong Gincu Indramayu (IG ID G 000000205), pengelolaan produk UMKM lokal, serta layanan simpan pinjam anggota terintegrasi Simkopdes &amp; Bank Himbara (BRI, BNI, Mandiri, BSI) bunga 6%/tahun.
            </p>
          </div>
        </div>
      )}

      {/* MODAL LIHAT KLASIFIKASI */}
      {showKlasifikasi && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setShowKlasifikasi(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-klasifikasi-title"
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="modal-klasifikasi-title" className="text-base font-extrabold text-[#0F172A]">
                Klasifikasi &amp; Legalitas KDMP Pawidean
              </h3>
              <button
                type="button"
                onClick={() => setShowKlasifikasi(false)}
                aria-label="Tutup modal klasifikasi"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-[#475569]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="text-xs sm:text-sm text-[#475569] space-y-2">
              <li><strong className="text-[#0F172A]">Dasar Program:</strong> Inpres No. 9 Tahun 2025</li>
              <li><strong className="text-[#0F172A]">Status:</strong> Berbadan Hukum (SK Kemenkum RI)</li>
              <li><strong className="text-[#0F172A]">NIK Koperasi:</strong> {KDMP_PAWIDEAN.nikKoperasi}</li>
              <li><strong className="text-[#0F172A]">NIB:</strong> {KDMP_PAWIDEAN.nib}</li>
              <li><strong className="text-[#0F172A]">Bidang Utama:</strong> Perdagangan, Hasil Bumi, dan Simpan Pinjam</li>
              <li><strong className="text-[#0F172A]">Nomor SK AHU:</strong> {KDMP_PAWIDEAN.skAhu}</li>
            </ul>
          </div>
        </div>
      )}

      {/* MODAL ZOOM BAGAN STRUKTUR */}
      {showStrukturZoom && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setShowStrukturZoom(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-struktur-title"
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl border border-slate-200 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="modal-struktur-title" className="text-base font-extrabold text-[#0F172A]">
                Struktur Pengawas &amp; Pengurus KDMP Pawidean
              </h3>
              <button
                type="button"
                onClick={() => setShowStrukturZoom(false)}
                aria-label="Tutup pratinjau struktur kepengurusan"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-[#475569]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src="/assets/struktur-kepengurusan-pawidean.webp"
              alt="Struktur Pengawas dan Pengurus Koperasi Desa Merah Putih Pawidean"
              width={883}
              height={900}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-xl border border-slate-200 bg-white"
            />
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU PDF ON-DEMAND */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-pdf-title"
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 id="modal-pdf-title" className="text-base font-extrabold text-[#0F172A]">
                  {previewDoc.title} — {previewDoc.row.entityName}
                </h3>
                <p className="text-xs text-[#475569] font-mono">
                  No: {previewDoc.row.number} • Berlaku: {previewDoc.row.effectiveDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Tutup pratinjau dokumen PDF"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-[#475569]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <iframe
                src={`${previewDoc.row.fileUrl}#view=FitH`}
                title={`Pratinjau ${previewDoc.title}`}
                loading="lazy"
                className="w-full h-[60vh] min-h-[360px] bg-white border-0"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#475569]">{previewDoc.row.note}</span>
              <div className="flex gap-2">
                <a
                  href={previewDoc.row.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#0F172A] hover:bg-slate-100 inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> Buka di Tab Baru
                </a>
                <a
                  href={previewDoc.row.fileUrl}
                  download={previewDoc.row.fileUrl.split('/').pop() || 'dokumen-kdmp-pawidean.pdf'}
                  className="px-3.5 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" /> Unduh PDF
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
