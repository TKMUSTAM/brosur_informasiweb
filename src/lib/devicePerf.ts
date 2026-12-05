type NavigatorConnection = {
  saveData?: boolean
  effectiveType?: string
}

type NavigatorWithPerf = Navigator & {
  deviceMemory?: number
  connection?: NavigatorConnection
}

const KNOWN_LOCAL_WEBP_STEMS = new Set<string>([
  '/images/logo-almustam',
  '/images/brosur/brosur-almustam-sisi-1',
  '/images/brosur/brosur-almustam-sisi-2',
  '/images/content/hero-school',
  '/images/content/ketua-yayasan',
  '/images/content/galeri-1',
  '/images/content/galeri-2',
  '/images/content/galeri-3',
  '/images/content/galeri-4',
  '/images/content/galeri-5',
  '/images/content/galeri-6',
  '/images/content/galeri-7',
  '/images/content/galeri-8',
  '/images/content/galeri-9',
  '/images/content/galeri-10',
  '/images/content/galeri-11',
  '/images/content/galeri-12',
  '/images/content/news-baksos',
  '/images/content/news-beasiswa',
  '/images/content/news-isra-miraj',
  '/images/content/news-murojaah',
  '/images/content/news-outing',
  '/images/content/news-parenting',
  '/images/content/prog-kb',
  '/images/content/prog-tk-a',
  '/images/content/prog-tk-b',
  '/images/content/prog-tpa',
])

let cachedLowEnd: boolean | null = null

/**
 * Deteksi perangkat spesifikasi rendah (RAM <= 2GB, CPU <= 4 core, mode hemat data,
 * atau prefers-reduced-motion) agar efek berat dan animasi non-esensial dilewati.
 */
export function isLowEndDevice(): boolean {
  if (cachedLowEnd !== null) return cachedLowEnd
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false
  }

  const nav = navigator as NavigatorWithPerf
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const saveData = Boolean(nav.connection?.saveData)
  const slowNetwork = nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g'
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4

  cachedLowEnd = reducedMotion || saveData || slowNetwork || lowMemory || lowCores
  return cachedLowEnd
}

export function applyDevicePerfClass(): void {
  if (typeof document === 'undefined') return
  if (isLowEndDevice()) {
    document.documentElement.classList.add('low-perf')
  }
}

/**
 * Memetakan path gambar lokal (/images/*.jpg|png) ke varian .webp yang sudah terverifikasi.
 * Mengembalikan null untuk URL eksternal/S3 agar gambar unggahan CMS tetap aman.
 */
export function toLocalWebp(src?: string | null): string | null {
  if (!src || !src.startsWith('/images/')) return null
  const clean = src.split('?')[0].split('#')[0]
  const stem = clean.replace(/\.(jpe?g|png)$/i, '')
  if (stem === clean) return null
  return KNOWN_LOCAL_WEBP_STEMS.has(stem) ? `${stem}.webp` : null
}
