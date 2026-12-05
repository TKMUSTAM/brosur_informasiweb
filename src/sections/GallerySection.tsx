import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import SectionHeading from '../components/ui/SectionHeading'
import GalleryCard from '../components/cards/GalleryCard'
import { ButtonLink } from '../components/ui/Buttons'
import Reveal from '../components/ui/Reveal'
import OptimizedImage from '../components/ui/OptimizedImage'
import { useCMS } from '../hooks/useCMS'
import type { GalleryItem } from '../types/cms'

export default function GallerySection() {
  const { data } = useCMS()
  const [selected, setSelected] = useState<GalleryItem | null>(null)
  const gallery = data.gallery.filter((item) => item.status !== 'DRAFT')
  const preview = gallery.slice(0, 6)

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(null)
        return
      }
      if (e.key === 'ArrowRight') {
        setSelected((prev) => {
          const idx = preview.findIndex((g) => g.id === prev?.id)
          return preview[(idx + 1) % preview.length]
        })
      }
      if (e.key === 'ArrowLeft') {
        setSelected((prev) => {
          const idx = preview.findIndex((g) => g.id === prev?.id)
          return preview[(idx - 1 + preview.length) % preview.length]
        })
      }
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [selected, preview])

  if (gallery.length === 0) return null

  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-label="Foto Kegiatan Murid">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Foto Kegiatan Murid"
            title="Dokumentasi Kegiatan Murid Al Mustam"
            subtitle="Potret aktivitas belajar, hafalan Al-Qur’an, bermain edukatif, dan kebersamaan murid di sekolah."
          />
          <ButtonLink to="/galeri" variant="soft" size="md" withArrow className="shrink-0 self-start sm:self-auto">
            Semua Foto ({gallery.length})
          </ButtonLink>
        </div>

        {/* Grid Galeri Responsif */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
          {preview.map((item, i) => (
            <Reveal key={item.id} delay={i * 60} className="h-full">
              <GalleryCard item={item} onClick={() => setSelected(item)} aspectClass="aspect-[4/3]" />
            </Reveal>
          ))}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-primary-deep/95 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="absolute right-4 top-4 sm:right-6 sm:top-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white transition-colors hover:bg-gold hover:text-primary-deep"
            aria-label="Tutup pratinjau foto"
          >
            <X className="h-6 w-6" />
          </button>

          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="overflow-hidden rounded-3xl border border-white/20 bg-black/40 shadow-2xl">
              <OptimizedImage
                src={selected.image ?? '/images/content/galeri-1.jpg'}
                alt={selected.imageAlt || selected.title}
                className="mx-auto max-h-[75vh] w-full object-contain"
              />
            </div>
            <div className="mt-4 flex flex-col justify-between gap-2 text-white sm:flex-row sm:items-center">
              <div>
                <span className="rounded-full bg-gold px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-primary-deep">
                  {selected.category}
                </span>
                <h3 className="mt-1.5 font-heading text-base font-extrabold text-white sm:text-lg">
                  {selected.title}
                </h3>
              </div>
              <p className="text-xs text-white/60">Tekan Esc untuk menutup</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
