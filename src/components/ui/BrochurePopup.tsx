import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RiCloseLine, RiPauseMiniFill, RiPlayMiniFill } from 'react-icons/ri'
import { isLowEndDevice } from '../../lib/devicePerf'
import OptimizedImage from './OptimizedImage'

const BROCHURE_SEEN_KEY = 'mustam_brochure_seen'

const BROCHURE_SLIDES = [
  {
    src: '/images/brosur/brosur-almustam-sisi-2.jpg',
    alt: 'Brosur PPDB 2026/2027 KB & TK Internasional Al Mustam: Sampul, Visi Misi, Fasilitas & Kegiatan',
  },
  {
    src: '/images/brosur/brosur-almustam-sisi-1.jpg',
    alt: 'Brosur PPDB 2026/2027 KB & TK Internasional Al Mustam: Biaya, Jadwal & Informasi Pendaftaran',
  },
]

const AUTO_SWITCH_MS = 4500

function hasSeenBrochure(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(BROCHURE_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export default function BrochurePopup({ ready }: { ready: boolean }) {
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState<boolean>(() => hasSeenBrochure())
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [userPaused, setUserPaused] = useState<boolean>(() => isLowEndDevice())
  const [hoverPaused, setHoverPaused] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)

  const markDismissed = useCallback(() => {
    setOpen(false)
    setDismissed(true)
    try {
      window.sessionStorage.setItem(BROCHURE_SEEN_KEY, '1')
    } catch {
      // ignore private mode
    }
  }, [])

  // Show popup after main thread settles so LCP hero & input are never blocked
  useEffect(() => {
    if (!ready || dismissed || pathname.startsWith('/admin') || pathname.startsWith('/ppdb/daftar')) {
      return
    }
    const timer = window.setTimeout(() => {
      setOpen(true)
    }, 420)
    return () => window.clearTimeout(timer)
  }, [ready, dismissed, pathname])

  // Pause background timer whenever browser tab is hidden
  useEffect(() => {
    if (!open) return
    const onVisibility = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [open])

  // Auto-alternate between both brochure sides when not paused
  useEffect(() => {
    if (!open || userPaused || hoverPaused || tabHidden) return
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BROCHURE_SLIDES.length)
    }, AUTO_SWITCH_MS)
    return () => window.clearInterval(interval)
  }, [open, userPaused, hoverPaused, tabHidden])

  // Keyboard support (Escape to close, arrows to switch sides) + body scroll lock
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markDismissed()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev + 1) % BROCHURE_SLIDES.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, markDismissed])

  if (!open) return null

  const activeSlide = BROCHURE_SLIDES[activeIndex]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Brosur PPDB KB & TK Internasional Al Mustam"
      className="popup-backdrop fixed inset-0 z-[90] flex flex-col items-center justify-center gap-3 bg-black/75 p-4 sm:p-6"
      onClick={markDismissed}
    >
      <div
        className="popup-card relative w-full max-w-[min(860px,94vw)] overflow-hidden rounded-2xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
      >
        {/* Close (X) button — solid dark badge without GPU backdrop blur */}
        <button
          type="button"
          onClick={markDismissed}
          aria-label="Tutup brosur"
          className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:top-4"
        >
          <RiCloseLine className="h-6 w-6" aria-hidden="true" />
        </button>

        {/* Single-slide WebP stage: keeps only 1 decoded 1600x1131 bitmap in RAM */}
        <div className="relative aspect-[1600/1131] w-full bg-cream">
          <OptimizedImage
            key={activeSlide.src}
            src={activeSlide.src}
            alt={activeSlide.alt}
            width={1600}
            height={1131}
            fetchPriority="low"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Indicator dots + accessible Pause/Play toggle */}
      <div
        className="flex items-center gap-2 rounded-full bg-black/75 px-3 py-1.5"
        aria-label="Kontrol sisi brosur"
        onClick={(e) => e.stopPropagation()}
      >
        {BROCHURE_SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Tampilkan sisi brosur ${idx + 1}`}
            aria-current={idx === activeIndex ? 'true' : undefined}
            className={`h-2.5 cursor-pointer rounded-full transition-all duration-200 ${
              idx === activeIndex ? 'w-6 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
        <button
          type="button"
          onClick={() => setUserPaused((v) => !v)}
          aria-label={userPaused ? 'Putar pergantian otomatis brosur' : 'Jeda pergantian otomatis brosur'}
          aria-pressed={userPaused}
          className="ml-1 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
        >
          {userPaused ? (
            <RiPlayMiniFill className="h-4 w-4" aria-hidden="true" />
          ) : (
            <RiPauseMiniFill className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  )
}
