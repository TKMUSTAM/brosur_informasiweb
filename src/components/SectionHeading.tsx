import type { ReactNode } from 'react'
import Reveal from './Reveal'

type Props = {
  eyebrow?: string
  title: ReactNode
  subtitle?: ReactNode
  align?: 'left' | 'center'
  light?: boolean
  className?: string
}

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  light = false,
  className = '',
}: Props) {
  const alignCls = align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start'
  return (
    <Reveal className={`max-w-3xl flex flex-col gap-2.5 ${alignCls} ${className}`}>
      {eyebrow && (
        <p
          className={`text-[11px] font-bold uppercase tracking-[0.15em] sm:text-xs ${
            light ? 'text-gold-light' : 'text-gold-dark'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`text-balance text-2xl font-extrabold leading-[1.15] tracking-[-0.025em] sm:text-3xl lg:text-[2.35rem] ${
          light ? 'text-white' : 'text-primary'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className={`max-w-2xl text-pretty text-sm leading-relaxed sm:text-base ${light ? 'text-white/75' : 'text-ink-soft'}`}>
          {subtitle}
        </p>
      )}
    </Reveal>
  )
}
