import type { ReactNode } from 'react'
import Reveal from './Reveal'
import { ButtonLink } from './Buttons'
import { LogoEmblem } from '../layout/Logo'

type Props = {
  badge?: string
  title: ReactNode
  description?: string
  primaryLabel?: string
  primaryTo?: string
  secondaryLabel?: string
  secondaryTo?: string
}

export default function CTASection({
  title,
  description,
  primaryLabel = 'Daftar PPDB Online',
  primaryTo = '/ppdb/daftar',
  secondaryLabel = 'Hubungi Sekolah',
  secondaryTo = '/kontak',
}: Props) {
  return (
    <section className="relative overflow-hidden bg-primary px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      {/* Subtle emblem watermark */}
      <div className="pointer-events-none absolute left-[6%] top-12 hidden opacity-[0.06] md:block">
        <LogoEmblem size={150} light />
      </div>

      <Reveal className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
        <h2 className="text-balance text-2xl font-extrabold leading-[1.15] text-white sm:text-3xl lg:text-4xl">{title}</h2>
        {description && <p className="max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">{description}</p>}
        <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <ButtonLink to={primaryTo} variant="gold" size="lg" className="rounded-xl">
            {primaryLabel}
          </ButtonLink>
          <ButtonLink
            to={secondaryTo}
            variant="white"
            size="lg"
            className="rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            {secondaryLabel}
          </ButtonLink>
        </div>
      </Reveal>
    </section>
  )
}
