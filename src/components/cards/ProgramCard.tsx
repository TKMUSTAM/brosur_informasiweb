import { Link } from 'react-router-dom'
import Reveal from '../ui/Reveal'
import OptimizedImage from '../ui/OptimizedImage'
import type { ProgramItem } from '../../types/cms'
import { RiArrowRightLine } from 'react-icons/ri'

export default function ProgramCard({ program, index = 0 }: { program: ProgramItem; index?: number }) {
  return (
    <Reveal delay={index * 80} className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-cream/60 transition-colors duration-200 hover:bg-cream">
        {/* Foto Program */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream">
          <OptimizedImage
            src={program.image}
            alt={program.imageAlt || program.name}
            width="640"
            height="400"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-deep/40 via-transparent to-transparent" />
          <span className="absolute left-3.5 top-3.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-primary">
            {program.age}
          </span>
        </div>

        {/* Konten Kartu Ringkas */}
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">{program.code}</p>
          <h3 className="mt-1 font-heading text-lg font-extrabold text-primary transition-colors group-hover:text-primary-light sm:text-xl">
            {program.name}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {program.subtitle}
          </p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-6">
            <span className="truncate text-xs font-semibold text-ink-mute">{program.capacity}</span>
            <Link
              to={`/program/${program.slug}`}
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-4 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span>Detail</span>
              <RiArrowRightLine className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    </Reveal>
  )
}
