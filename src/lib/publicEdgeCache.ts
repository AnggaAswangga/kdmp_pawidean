// ============================================================================
// Next.js App Router Edge/ISR Cache Layer (High Concurrency: 1.000+ Visitors)
// Semua halaman publik (Beranda, Layanan, Katalog, Kemitraan) membaca dari
// Vercel Edge CDN cache via unstable_cache + On-Demand revalidateTag().
// TIDAK PERNAH query langsung ke Google Sheets pada render halaman publik!
// ============================================================================
import { unstable_cache } from 'next/cache';
import { fetchUnitProfileBundle } from './supabaseKdmp';

export const PUBLIC_REVALIDATE_SECONDS = 60;
export const PUBLIC_ITEMS_PER_PAGE = 12;

export const getCachedKdmpPublicBundle = unstable_cache(
  async (slug = 'pawidean') => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
    if (!url || !anonKey) return null;
    return fetchUnitProfileBundle({ url, anonKey }, slug);
  },
  ['kdmp-public-bundle-v1'],
  {
    revalidate: PUBLIC_REVALIDATE_SECONDS,
    tags: ['kdmp-public', 'products', 'unit_services', 'partnerships', 'catalog_items', 'services']
  }
);

export function paginateItems<T>(items: T[], page = 1, pageSize = PUBLIC_ITEMS_PER_PAGE) {
  const safeSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    currentPage,
    totalPages,
    totalItems,
    pageSize: safeSize,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: Math.min(start + safeSize, totalItems)
  };
}
