import { useEffect, useState } from 'react'
import { isLowEndDevice } from '../../lib/devicePerf'
import OptimizedImage from '../ui/OptimizedImage'

const BOOT_SESSION_KEY = 'mustam_booted'

function shouldSkipBootSplash(): boolean {
  if (typeof window === 'undefined') return true
  if (isLowEndDevice()) return true
  try {
    return window.sessionStorage.getItem(BOOT_SESSION_KEY) === '1'
  } catch {
    return false
  }
}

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
        <circle
          cx="72"
          cy="72"
          r="64"
          stroke="rgba(15, 68, 53, 0.1)"
          strokeWidth="2.5"
        />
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

      {/* Centered Official Al Mustam Logo (WebP 11 KB with PNG fallback) */}
      <OptimizedImage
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
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'done'>(() =>
    shouldSkipBootSplash() ? 'done' : 'visible',
  )

  useEffect(() => {
    if (phase === 'done') {
      onFinish?.()
      return
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const minDelay = prefersReduced ? 60 : 180

    let leaveTimer: number | undefined
    let unmountTimer: number | undefined
    const startedAt = Date.now()

    const markBooted = () => {
      try {
        window.sessionStorage.setItem(BOOT_SESSION_KEY, '1')
      } catch {
        // ignore storage quota / private mode
      }
    }

    const finish = () => {
      const elapsed = Date.now() - startedAt
      const remaining = Math.max(0, minDelay - elapsed)

      leaveTimer = window.setTimeout(() => {
        setPhase('leaving')
        unmountTimer = window.setTimeout(() => {
          markBooted()
          setPhase('done')
          onFinish?.()
        }, prefersReduced ? 60 : 160)
      }, remaining)
    }

    if (document.readyState === 'complete') {
      finish()
    } else {
      window.addEventListener('load', finish, { once: true })
      const fallback = window.setTimeout(finish, 900)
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
  }, [onFinish, phase])

  if (phase === 'done') return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat website KB & TK Internasional Al Mustam"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-cream transition-opacity duration-150 ease-out ${
        phase === 'leaving' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <LogoRingSpinner size={140} />
      <p className="mt-5 font-heading text-xs font-extrabold uppercase tracking-[0.2em] text-primary/75">
        KB &amp; TK Al Mustam
      </p>
    </div>
  )
}
