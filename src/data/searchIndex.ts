// ============================================================
// INDEKS PENCARIAN — gabungan program, berita, konten islami,
// doa, dan halaman statis. Dipakai oleh SearchOverlay di navbar.
// ============================================================

import { programs } from './programs'
import { navItems } from './site'

export type SearchResult = {
  id: string
  title: string
  description: string
  href: string
  group: 'Program' | 'Halaman'
  badge?: string
}

const staticPages: Omit<SearchResult, 'id'>[] = [
  { title: 'PPDB: Pendaftaran Peserta Didik Baru', description: 'Alur, jadwal resmi, biaya, syarat, dan formulir pendaftaran.', href: '/ppdb', group: 'Halaman' },
  { title: 'Formulir Pendaftaran PPDB', description: 'Daftar online untuk TPA, KB, TK A, dan TK B.', href: '/ppdb/daftar', group: 'Halaman' },
  { title: 'Kurikulum', description: 'Kurikulum Merdeka & muatan diniyah.', href: '/kurikulum', group: 'Halaman' },
  { title: 'Foto Kegiatan Murid', description: 'Dokumentasi foto kegiatan belajar dan aktivitas murid di sekolah.', href: '/galeri', group: 'Halaman' },
  { title: 'Kontak', description: 'Alamat, WhatsApp, email, dan peta lokasi sekolah.', href: '/kontak', group: 'Halaman' },
]

// perkuat indeks dengan halaman turunan dari nav (profil, sejarah, dll.),
// lalu buang duplikat berdasarkan href agar satu halaman muncul sekali.
const seen = new Set(staticPages.map((p) => p.href))
for (const item of navItems) {
  if (!seen.has(item.href)) {
    staticPages.push({
      title: item.label,
      description: item.children ? `Lihat: ${item.children.slice(0, 4).map((c) => c.label).join(', ')}` : 'Halaman yayasan.',
      href: item.href,
      group: 'Halaman',
    })
    seen.add(item.href)
  }
  for (const child of item.children ?? []) {
    if (seen.has(child.href)) continue
    staticPages.push({
      title: child.label,
      description: `Bagian dari ${item.label}.`,
      href: child.href,
      group: 'Halaman',
    })
    seen.add(child.href)
  }
}

// ===== normalisasi: lowercase + buang aksen & tanda baca =====
function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // buang diakritik
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildIndex(): SearchResult[] {
  const out: SearchResult[] = []

  for (const p of programs) {
    out.push({
      id: `program-${p.slug}`,
      title: `${p.code}: ${p.name}`,
      description: `${p.age} • ${p.subtitle}`,
      href: `/program/${p.slug}`,
      group: 'Program',
      badge: p.code,
    })
  }

  for (const [i, page] of staticPages.entries()) {
    out.push({ ...page, id: `page-${i}` })
  }

  return out
}

const index = buildIndex()

/**
 * Cari di seluruh indeks. query kosong -> daftar program & halaman utama.
 * Skor: judul > deskripsi, dan awalan kata > substring.
 */
export function searchAll(query: string, limit = 8): SearchResult[] {
  const q = normalize(query)

  if (!q) {
    return index.slice(0, limit)
  }

  const scored = index
    .map((item) => {
      const title = normalize(item.title)
      const desc = normalize(item.description)
      let score = 0
      if (title.includes(q)) score += 10
      if (desc.includes(q)) score += 4
      // awalan kata mendapat bonus (mis. "tk" cocok dengan "tk a")
      const titleWords = title.split(' ')
      if (titleWords.some((w) => w.startsWith(q))) score += 3
      if (q.length >= 3) {
        if (item.badge && normalize(item.badge).includes(q)) score += 6
      }
      return { item, score }
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item)

  return scored
}
