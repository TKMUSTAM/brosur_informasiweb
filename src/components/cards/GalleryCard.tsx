import { Expand } from 'lucide-react'
import type { GalleryItem } from '../../types/cms'
import OptimizedImage from '../ui/OptimizedImage'

export default function GalleryCard({
  item,
  onClick,
  aspectClass = 'aspect-[4/3]',
}: {
  item: GalleryItem
  onClick?: () => void
  aspectClass?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative block w-full overflow-hidden rounded-2xl bg-cream text-left focus-visible:outline-3 focus-visible:outline-gold ${aspectClass}`}
      aria-label={`Lihat foto dokumentasi: ${item.title}`}
    >
      <OptimizedImage
        src={item.image ?? '/images/content/galeri-1.jpg'}
        alt={item.imageAlt || item.title}
        width="640"
        height="480"
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transform-none"
      />

      {/* Clean Subtle Bottom Scrim */}
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-primary-deep/85 via-primary-deep/15 to-transparent p-4 sm:p-5">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-gold-light">
              {item.category}
            </span>
            <h3 className="font-heading text-sm font-bold leading-snug text-white">
              {item.title}
            </h3>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/45 text-white transition-colors group-hover:bg-gold group-hover:text-primary-deep">
            <Expand className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </button>
  )
}
