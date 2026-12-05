import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isLowEndDevice } from '../../lib/devicePerf'

type RevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  as?: 'div' | 'section' | 'article' | 'li' | 'span' | 'figure'
  id?: string
}

const revealCallbacks = new Map<Element, () => void>()
let sharedObserver: IntersectionObserver | null = null

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const cb = revealCallbacks.get(entry.target)
          if (cb) {
            revealCallbacks.delete(entry.target)
            sharedObserver?.unobserve(entry.target)
            cb()
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' },
    )
  }
  return sharedObserver
}

export default function Reveal({ children, className = '', delay = 0, as: Tag = 'div', id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)
  const [visible, setVisible] = useState<boolean>(() => isLowEndDevice())

  useEffect(() => {
    if (visible) return
    const el = ref.current
    if (!el) return
    const observer = getSharedObserver()
    if (!observer) {
      setVisible(true)
      return
    }
    revealCallbacks.set(el, () => setVisible(true))
    observer.observe(el)
    return () => {
      revealCallbacks.delete(el)
      observer.unobserve(el)
    }
  }, [visible])

  return (
    <Tag
      id={id}
      ref={ref as never}
      className={`reveal ${visible ? 'reveal-visible' : ''} ${className}`}
      style={!visible && delay ? { transitionDelay: `${Math.min(delay, 160)}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
