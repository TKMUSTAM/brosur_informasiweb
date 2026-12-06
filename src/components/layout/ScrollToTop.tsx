import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Scroll ke atas atau ke elemen anchor target (#hash) setiap berpindah rute/hash. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }

    const id = hash.replace('#', '')
    let attempts = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    let cancelled = false

    const tryScroll = () => {
      if (cancelled) return
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      attempts += 1
      if (attempts < 15) {
        timer = setTimeout(tryScroll, 80)
      }
    }

    timer = setTimeout(tryScroll, 60)
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [pathname, hash])

  return null
}
