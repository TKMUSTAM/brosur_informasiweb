import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RiCloseLine } from 'react-icons/ri'

const BROCHURE_SLIDES = [
  {
    src: '/images/brosur/brosur-almustam-sisi-2.jpg',
    alt: 'Brosur PPDB 2026/2027 KB & TK Internasional Al Mustam — Cover, Visi Misi, Fasilitas & Kegiatan',
  },
  {
    src: '/images/brosur/brosur-almustam-sisi-1.jpg',
    alt: 'Brosur PPDB 2026/2027 KB & TK Internasional Al Mustam — Biaya, Jadwal & Informasi Pendaftaran',
  },
]

const AUTO_SWITCH_MS = 4500

export default function BrochurePopup({ ready }: { ready: boolean }) {
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(false)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  // Preload both brochure images early so popup renders instantaneously
  useEffect(() => {
    BROCHURE_SLIDES.forEach((slide) => {
      const img = new Image()
      img.src = slide.src
    })
  }, [])

  // Show popup smoothly right after PageLoader finishes on public pages
  useEffect(() => {
    if (!ready || dismissed || pathname.startsWith('/admin')) return
    const timer = window.setTimeout(() => {
      setOpen(true)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [ready, dismissed, pathname])

  // Auto-alternate between both brochure sides
  useEffect(() => {
    if (!open || paused) return
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BROCHURE_SLIDES.length)
    }, AUTO_SWITCH_MS)
    return () => window.clearInterval(interval)
  }, [open, paused])

  // Keyboard support (Escape to close, arrows to switch sides) + body scroll lock
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setDismissed(true)
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev + 1) % BROCHURE_SLIDES.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const handleClose = () => {
    setOpen(false)
    setDismissed(true)
  }

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Brosur PPDB KB & TK Internasional Al Mustam"
      className="popup-backdrop fixed inset-0 z-[90] flex flex-col items-center justify-center gap-3 bg-black/65 p-4 backdrop-blur-[2px] sm:p-6"
      onClick={handleClose}
    >
      <div
        className="popup-card relative w-full max-w-[min(860px,94vw)] overflow-hidden rounded-2xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Close (X) button — high contrast on both light and dark brochure edges */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup brosur"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:top-4 sm:h-10 sm:w-10"
        >
          <RiCloseLine className="h-6 w-6" aria-hidden="true" />
        </button>

        {/* Crossfading 2-sided brochure stage */}
        <div className="relative aspect-[1600/1131] w-full bg-cream">
          {BROCHURE_SLIDES.map((slide, idx) => (
            <img
              key={slide.src}
              src={slide.src}
              alt={slide.alt}
              width={1600}
              height={1131}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${
                idx === activeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Minimal indicator dots cleanly below the brochure card */}
      <div
        className="flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 backdrop-blur-xs"
        aria-label="Pilih sisi brosur"
        onClick={(e) => e.stopPropagation()}
      >
        {BROCHURE_SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Tampilkan sisi brosur ${idx + 1}`}
            aria-current={idx === activeIndex ? 'true' : undefined}
            className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
              idx === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
