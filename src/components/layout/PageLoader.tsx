import { useEffect, useState } from 'react'

export function LogoRingSpinner({ size = 136 }: { size?: number }) {
  const logoSize = Math.round(size * 0.56)

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Precision SVG circular ring orbiting around the logo */}
      <svg
        viewBox="0 0 144 144"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Subtle base circle track */}
        <circle
          cx="72"
          cy="72"
          r="64"
          stroke="rgba(15, 68, 53, 0.1)"
          strokeWidth="2.5"
        />

        {/* Primary emerald sweeping arc */}
        <circle
          cx="72"
          cy="72"
          r="64"
          stroke="#0F4435"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="130 272"
          className="logo-ring-primary origin-center"
        />

        {/* Secondary gold counter-accent arc */}
        <circle
          cx="72"
          cy="72"
          r="56"
          stroke="#E5B235"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="58 294"
          className="logo-ring-gold origin-center"
        />
      </svg>

      {/* Centered Official Al Mustam Logo */}
      <img
        src="/images/logo-almustam.png"
        alt="Logo KB & TK Internasional Al Mustam"
        width={logoSize}
        height={logoSize}
        className="logo-enter relative z-10 object-contain select-none"
        style={{ width: logoSize, height: logoSize }}
      />
    </div>
  )
}

export default function PageLoader({ onFinish }: { onFinish?: () => void }) {
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'done'>('visible')

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const minDelay = prefersReduced ? 150 : 950

    let leaveTimer: number | undefined
    let unmountTimer: number | undefined
    const startedAt = Date.now()

    const finish = () => {
      const elapsed = Date.now() - startedAt
      const remaining = Math.max(0, minDelay - elapsed)

      leaveTimer = window.setTimeout(() => {
        setPhase('leaving')
        unmountTimer = window.setTimeout(() => {
          setPhase('done')
          onFinish?.()
        }, prefersReduced ? 80 : 380)
      }, remaining)
    }

    if (document.readyState === 'complete') {
      finish()
    } else {
      window.addEventListener('load', finish, { once: true })
      // Failsafe so loader never hangs on slow third-party resources
      const fallback = window.setTimeout(finish, 2200)
      return () => {
        window.removeEventListener('load', finish)
        window.clearTimeout(fallback)
        if (leaveTimer) window.clearTimeout(leaveTimer)
        if (unmountTimer) window.clearTimeout(unmountTimer)
      }
    }

    return () => {
      if (leaveTimer) window.clearTimeout(leaveTimer)
      if (unmountTimer) window.clearTimeout(unmountTimer)
    }
  }, [onFinish])

  if (phase === 'done') return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat website KB & TK Internasional Al Mustam"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-cream transition-all duration-380 ease-out ${
        phase === 'leaving' ? 'pointer-events-none opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
    >
      <LogoRingSpinner size={140} />
      <p className="mt-5 font-heading text-xs font-extrabold uppercase tracking-[0.2em] text-primary/75">
        KB &amp; TK Al Mustam
      </p>
    </div>
  )
}
