import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { navItems, type NavItem } from '../../data/site'
import { useCMS } from '../../hooks/useCMS'
import { getPageIcon } from '../icons/pageIconUtils'
import {
  RiSearchLine,
  RiMenu3Line,
  RiCloseLine,
  RiArrowDownSLine,
  RiArrowRightLine,
} from '../icons/PageIcons'

const loadSearchOverlay = () => import('./SearchOverlay')
const SearchOverlay = lazy(loadSearchOverlay)

export default function Navbar() {
  const { data } = useCMS()
  const site = data.site

  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchActivated, setSearchActivated] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null)
  const location = useLocation()
  const dropdownTimer = useRef<number | null>(null)
  const scrolledRef = useRef(false)

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 16
      if (next !== scrolledRef.current) {
        scrolledRef.current = next
        setScrolled(next)
      }
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Tutup menu saat pindah rute
  useEffect(() => {
    setMobileOpen(false)
    setActiveDropdown(null)
    setSearchOpen(false)
  }, [location.pathname])

  // Cegah scroll saat mobile drawer terbuka
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const openSearch = () => {
    setMobileOpen(false)
    setSearchActivated(true)
    setSearchOpen(true)
  }

  const handleDropdownEnter = (label: string) => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current)
    setActiveDropdown(label)
  }

  const handleDropdownLeave = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current)
    dropdownTimer.current = window.setTimeout(() => setActiveDropdown(null), 180)
  }

  const isItemActive = (item: NavItem) => {
    if (location.pathname === item.href) return true
    if (item.children) {
      return item.children.some((child) => location.pathname === child.href)
    }
    return false
  }

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* MAIN NAVIGATION BAR */}
      <div
        className={`w-full transition-colors duration-200 ${
          scrolled
            ? 'border-b border-primary/10 bg-white py-2.5 shadow-soft'
            : 'bg-white py-3'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          
          {/* LOGO */}
          <Logo />

          {/* DESKTOP NAV LINKS — clean editorial typography without icon clutter */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const active = isItemActive(item)
              const hasDropdown = Boolean(item.children && item.children.length > 0)

              return (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => hasDropdown && handleDropdownEnter(item.label)}
                  onMouseLeave={handleDropdownLeave}
                >
                  <NavLink
                    to={item.href}
                    end={item.href === '/'}
                    className={() =>
                      `inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-[13px] xl:text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-softgreen text-primary font-bold'
                          : 'text-ink-soft hover:bg-cream hover:text-primary'
                      }`
                    }
                  >
                    <span>{item.label}</span>
                    {hasDropdown && (
                      <RiArrowDownSLine
                        className={`h-4 w-4 transition-transform duration-200 ${
                          activeDropdown === item.label ? 'rotate-180 text-primary' : 'text-ink-mute'
                        }`}
                      />
                    )}
                  </NavLink>

                  {/* FLYOUT DROPDOWN MENU */}
                  {hasDropdown && activeDropdown === item.label && (
                    <div
                      className="absolute left-0 top-full z-50 w-72 pt-2"
                      onMouseEnter={() => handleDropdownEnter(item.label)}
                    >
                      <div className="dropdown-in overflow-hidden rounded-2xl bg-white p-2 shadow-lift">
                        <div className="flex flex-col gap-0.5">
                          {item.children?.map((child) => {
                            const ChildIcon = getPageIcon(child.label)
                            return (
                              <Link
                                key={child.href}
                                to={child.href}
                                onClick={() => {
                                  setActiveDropdown(null)
                                  if (child.href.includes('#')) {
                                    const hashId = child.href.split('#')[1]
                                    const el = document.getElementById(hashId)
                                    if (el) {
                                      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                    }
                                  }
                                }}
                                className="group flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-cream"
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-softgreen text-primary transition-colors group-hover:bg-primary group-hover:text-gold">
                                  <ChildIcon className="h-3.5 w-3.5" />
                                </span>
                                <span className="flex-1 text-[13px] font-semibold text-primary">
                                  {child.label}
                                </span>
                                {child.badge && (
                                  <span className="rounded-md bg-softyellow px-1.5 py-0.5 text-[10px] font-bold text-gold-ink shrink-0">
                                    {child.badge}
                                  </span>
                                )}
                              </Link>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* DESKTOP RIGHT ACTIONS */}
          <div className="hidden items-center gap-2 lg:flex">
            {/* Search Button */}
            <button
              type="button"
              onPointerEnter={() => {
                void loadSearchOverlay()
              }}
              onFocus={() => {
                void loadSearchOverlay()
              }}
              onClick={openSearch}
              aria-label="Cari di website"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 bg-white text-ink-soft transition-colors hover:border-primary/40 hover:bg-cream hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RiSearchLine className="h-4.5 w-4.5" />
            </button>

            {/* PPDB Action Button */}
            {data.pageContent.ppdb.registrationOpen && (data.pageContent.ppdb.waves?.some((w) => w.status === 'OPEN') ?? true) ? (
              <Link
                to="/ppdb/daftar"
                className="group inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:text-sm"
              >
                <span>Daftar PPDB</span>
                <RiArrowRightLine className="h-4 w-4 text-gold transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <Link
                to="/ppdb"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/20 bg-cream px-3.5 py-2 text-xs font-bold text-ink-soft transition-colors hover:bg-softgreen sm:text-sm"
              >
                <span>Info PPDB</span>
              </Link>
            )}
          </div>

          {/* MOBILE TOGGLES (SEARCH & HAMBURGER) */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Cari di website"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/12 bg-white text-primary"
            >
              <RiSearchLine className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                mobileOpen ? 'border-primary bg-primary text-white' : 'border-primary/12 bg-white text-primary'
              }`}
              aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <RiCloseLine className="h-6 w-6" /> : <RiMenu3Line className="h-6 w-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* SEARCH OVERLAY */}
      {searchActivated && (
        <Suspense fallback={null}>
          <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}

      {/* MOBILE DRAWER OVERLAY */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[68px] z-40 max-h-[calc(100vh-68px)] overflow-y-auto bg-white px-4 pb-10 pt-3 shadow-lift lg:hidden">
          <div className="mx-auto max-w-lg space-y-4">
            {/* Mobile Nav Accordion — bersih tanpa badge slop & tanpa garis tipis */}
            <nav className="space-y-1" aria-label="Navigasi Mobile">
              {navItems.map((item) => {
                const hasChildren = Boolean(item.children && item.children.length > 0)
                const isAccordionOpen = mobileAccordion === item.label
                const active = isItemActive(item)

                if (!hasChildren) {
                  return (
                    <NavLink
                      key={item.label}
                      to={item.href}
                      end={item.href === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={() =>
                        `flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                          active
                            ? 'bg-softgreen text-primary'
                            : 'text-ink-soft hover:bg-cream hover:text-primary'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                    </NavLink>
                  )
                }

                return (
                  <div key={item.label} className="overflow-hidden rounded-xl bg-cream/60">
                    <button
                      type="button"
                      onClick={() => setMobileAccordion(isAccordionOpen ? null : item.label)}
                      className="flex min-h-11 w-full items-center justify-between px-4 py-2.5 text-left text-sm font-bold text-primary"
                    >
                      <span>{item.label}</span>
                      <RiArrowDownSLine
                        className={`h-5 w-5 text-ink-mute transition-transform duration-200 ${
                          isAccordionOpen ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>

                    {isAccordionOpen && (
                      <div className="space-y-0.5 px-2 pb-2">
                        {item.children?.map((child) => (
                          <NavLink
                            key={child.href}
                            to={child.href}
                            onClick={() => {
                              setMobileOpen(false)
                              if (child.href.includes('#')) {
                                const hashId = child.href.split('#')[1]
                                const el = document.getElementById(hashId)
                                if (el) {
                                  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                }
                              }
                            }}
                            className="flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-white hover:text-primary"
                          >
                            {child.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </nav>

            {/* Mobile Primary Action */}
            <div>
              {data.pageContent.ppdb.registrationOpen && (data.pageContent.ppdb.waves?.some((w) => w.status === 'OPEN') ?? true) ? (
                <Link
                  to="/ppdb/daftar"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-light"
                >
                  <span>Daftar PPDB Online</span>
                  <RiArrowRightLine className="h-4 w-4 text-gold" />
                </Link>
              ) : (
                <Link
                  to="/ppdb"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-12 w-full items-center justify-center rounded-xl bg-cream px-4 text-sm font-bold text-primary"
                >
                  Info PPDB
                </Link>
              )}
            </div>

            {/* Alamat Singkat */}
            <p className="text-center text-xs text-ink-mute">
              {site.contact.addressShort}
            </p>
          </div>
        </div>
      )}
    </header>
  )
}
