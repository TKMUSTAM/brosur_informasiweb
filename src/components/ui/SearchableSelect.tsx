import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Edit3, Search, X } from 'lucide-react'

export type SelectOptionItem = {
  value: string
  label: string
  group?: string
}

type SearchableSelectProps = {
  id: string
  labelId: string
  name: string
  value: string
  options: SelectOptionItem[]
  placeholder: string
  searchPlaceholder?: string
  disabled?: boolean
  required?: boolean
  searchable?: boolean
  /** Tampilkan opsi ketik manual yang selalu bisa dipilih (mis. Kecamatan / Desa pemekaran baru). */
  manualOptionValue?: string
  manualOptionLabel?: string
  /** Izinkan memakai teks pencarian secara langsung bila tidak ada di daftar (mis. Tempat Lahir). */
  allowCustomQueryValue?: boolean
  emptyMessage?: string
  loading?: boolean
  loadingMessage?: string
  hasError?: boolean
  ariaDescribedBy?: string
  onChange: (nextValue: string, meta?: { fromCustomQuery?: boolean; customQueryText?: string }) => void
}

const MAX_RENDERED_OPTIONS = 80

export default function SearchableSelect({
  id,
  labelId,
  name,
  value,
  options,
  placeholder,
  searchPlaceholder = 'Ketik untuk mencari...',
  disabled = false,
  required = false,
  searchable = true,
  manualOptionValue,
  manualOptionLabel = 'Lainnya (Ketik Manual)',
  allowCustomQueryValue = false,
  emptyMessage = 'Pilihan tidak ditemukan.',
  loading = false,
  loadingMessage = 'Memuat daftar pilihan...',
  hasError = false,
  ariaDescribedBy,
  onChange,
}: SearchableSelectProps) {
  const reactId = useId()
  const valueSpanId = `${id}-val-${reactId}`
  const listboxId = `${id}-listbox-${reactId}`
  const searchInputId = `${id}-search-${reactId}`

  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const selectedLabel = useMemo(() => {
    if (!value) return ''
    if (manualOptionValue && value === manualOptionValue) return manualOptionLabel
    const matched = options.find((opt) => opt.value === value)
    return matched ? matched.label : value
  }, [value, options, manualOptionValue, manualOptionLabel])

  const { visibleOptions, totalMatched } = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) {
      return {
        visibleOptions: options.slice(0, MAX_RENDERED_OPTIONS),
        totalMatched: options.length,
      }
    }
    const startsWith: SelectOptionItem[] = []
    const contains: SelectOptionItem[] = []
    for (const item of options) {
      const lower = item.label.toLowerCase()
      if (lower.startsWith(trimmed)) {
        startsWith.push(item)
      } else if (lower.includes(trimmed)) {
        contains.push(item)
      }
    }
    const combined = [...startsWith, ...contains]
    return {
      visibleOptions: combined.slice(0, MAX_RENDERED_OPTIONS),
      totalMatched: combined.length,
    }
  }, [options, query])

  // Susun daftar akhir yang bisa dinavigasi tombol panah (termasuk opsi manual / kustom bila ada)
  const navigableItems = useMemo(() => {
    const list: Array<SelectOptionItem & { isManualAction?: boolean; isCustomQueryAction?: boolean }> = [
      ...visibleOptions,
    ]
    const cleanQuery = query.trim()
    if (
      allowCustomQueryValue &&
      cleanQuery.length >= 2 &&
      !visibleOptions.some((o) => o.label.toLowerCase() === cleanQuery.toLowerCase())
    ) {
      list.push({
        value: cleanQuery,
        label: `Gunakan "${cleanQuery}"`,
        isCustomQueryAction: true,
      })
    }
    if (manualOptionValue) {
      list.push({
        value: manualOptionValue,
        label:
          cleanQuery.length >= 2 && visibleOptions.length === 0
            ? `Gunakan ketikan manual: "${cleanQuery}"`
            : manualOptionLabel,
        isManualAction: true,
      })
    }
    return list
  }, [visibleOptions, query, allowCustomQueryValue, manualOptionValue, manualOptionLabel])

  // Tutup saat klik/tap di luar komponen
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // Pastikan panel selalu membuka ke arah BAWAH dengan ruang baca cukup di layar mobile & desktop
  useEffect(() => {
    if (!open) return
    const raf = window.requestAnimationFrame(() => {
      const triggerEl = triggerRef.current
      if (triggerEl) {
        const rect = triggerEl.getBoundingClientRect()
        const neededBelow = searchable ? 310 : 250
        const availableBelow = window.innerHeight - rect.bottom
        if (availableBelow < neededBelow) {
          const delta = Math.min(neededBelow - availableBelow + 16, Math.max(0, rect.top - 84))
          if (delta > 12) {
            window.scrollBy({ top: delta, behavior: 'smooth' })
          }
        }
      }

      // Di desktop (pointer presisi), langsung fokus ke kotak pencarian agar bisa langsung ketik.
      // Di mobile (layar sentuh), biarkan daftar terlihat penuh dulu tanpa memaksa keyboard muncul sebelum disentuh.
      const isCoarsePointer =
        typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
      if (searchable && !isCoarsePointer) {
        searchInputRef.current?.focus({ preventScroll: true })
      } else if (!searchable) {
        listRef.current?.focus({ preventScroll: true })
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [open, searchable])

  const openDropdown = (initialQuery = '') => {
    if (disabled) return
    setQuery(initialQuery)
    const selectedIdx = options.findIndex((o) => o.value === value)
    setActiveIndex(selectedIdx >= 0 && selectedIdx < MAX_RENDERED_OPTIONS && !initialQuery ? selectedIdx : 0)
    setOpen(true)
  }

  const closeDropdown = (restoreFocus = false) => {
    setOpen(false)
    setQuery('')
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus({ preventScroll: true })
      })
    }
  }

  const commitSelection = (item: (typeof navigableItems)[number]) => {
    const cleanQuery = query.trim()
    if (item.isManualAction) {
      closeDropdown(false)
      onChange(manualOptionValue ?? item.value, {
        fromCustomQuery: cleanQuery.length >= 2 && visibleOptions.length === 0,
        customQueryText: cleanQuery,
      })
      return
    }
    closeDropdown(true)
    onChange(item.value, {
      fromCustomQuery: Boolean(item.isCustomQueryAction),
      customQueryText: cleanQuery,
    })
  }

  const scrollOptionIntoView = (idx: number) => {
    window.requestAnimationFrame(() => {
      const optEl = listRef.current?.querySelector(`[data-opt-idx="${idx}"]`) as HTMLElement | null
      optEl?.scrollIntoView({ block: 'nearest' })
    })
  }

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) openDropdown('')
      return
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      closeDropdown(true)
      return
    }
    if (
      searchable &&
      !open &&
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.key !== ' '
    ) {
      e.preventDefault()
      openDropdown(e.key)
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus({ preventScroll: true })
      })
    }
  }

  const handleListNavigationKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeDropdown(true)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (navigableItems.length === 0) return
      const next = (activeIndex + 1) % navigableItems.length
      setActiveIndex(next)
      scrollOptionIntoView(next)
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (navigableItems.length === 0) return
      const prev = (activeIndex - 1 + navigableItems.length) % navigableItems.length
      setActiveIndex(prev)
      scrollOptionIntoView(prev)
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      const target = navigableItems[activeIndex] ?? navigableItems[0]
      if (target) {
        commitSelection(target)
      }
      return
    }
    if (e.key === 'Tab') {
      setOpen(false)
      setQuery('')
    }
  }

  // Kelompokkan opsi jika query kosong dan ada atribut group
  const groupedSections = useMemo(() => {
    if (query.trim() || !visibleOptions.some((o) => o.group)) {
      return null
    }
    const groups: Array<{ title: string; items: Array<{ item: SelectOptionItem; flatIdx: number }> }> = []
    const map = new Map<string, Array<{ item: SelectOptionItem; flatIdx: number }>>()
    visibleOptions.forEach((item, flatIdx) => {
      const g = item.group ?? ''
      let bucket = map.get(g)
      if (!bucket) {
        bucket = []
        map.set(g, bucket)
        groups.push({ title: g, items: bucket })
      }
      bucket.push({ item, flatIdx })
    })
    return groups
  }, [visibleOptions, query])

  const activeDescendantId =
    open && navigableItems[activeIndex] ? `${id}-opt-${activeIndex}-${reactId}` : undefined

  return (
    <div ref={containerRef} className={`relative scroll-mt-24 ${open ? 'z-40' : ''}`}>
      <input type="hidden" name={name} value={value} required={required} />

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-labelledby={`${labelId} ${valueSpanId}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={hasError}
        aria-describedby={ariaDescribedBy}
        onClick={() => (open ? closeDropdown(false) : openDropdown(''))}
        onKeyDown={handleTriggerKeyDown}
        className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border-2 bg-cream px-4 py-3 text-left text-base font-medium transition-colors sm:text-sm disabled:opacity-60 ${
          hasError
            ? 'border-warmred-dark bg-softred/40 text-ink'
            : open
              ? 'border-primary bg-white text-ink'
              : 'border-primary/45 text-ink hover:border-primary/75'
        }`}
      >
        <span
          id={valueSpanId}
          className={`block truncate ${selectedLabel ? 'font-semibold text-ink' : 'font-normal text-ink-soft'}`}
        >
          {loading && options.length === 0 ? loadingMessage : selectedLabel || placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-primary transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {/* Panel Dropdown: dikunci membuka KE BAWAH (top-full mt-1.5), tidak pernah membalik ke atas */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-2xl border-2 border-primary/45 bg-white shadow-lift">
          {searchable && (
            <div className="border-b border-primary/15 bg-cream/80 p-2">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-ink-soft"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id={searchInputId}
                  type="search"
                  role="combobox"
                  aria-label={searchPlaceholder}
                  aria-expanded={open}
                  aria-controls={listboxId}
                  aria-activedescendant={activeDescendantId}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={query}
                  onFocus={() => {
                    const isCoarse =
                      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
                    if (isCoarse) {
                      containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  }}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setActiveIndex(0)
                  }}
                  onKeyDown={handleListNavigationKeyDown}
                  placeholder={searchPlaceholder}
                  className="min-h-11 w-full rounded-xl border border-primary/35 bg-white py-2 pl-9 pr-9 text-base font-medium text-ink placeholder:text-ink-soft/80 focus:border-primary sm:text-sm"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Hapus kata pencarian"
                    onClick={() => {
                      setQuery('')
                      setActiveIndex(0)
                      searchInputRef.current?.focus({ preventScroll: true })
                    }}
                    className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft hover:bg-cream hover:text-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          <ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            tabIndex={searchable ? -1 : 0}
            onKeyDown={searchable ? undefined : handleListNavigationKeyDown}
            className="thin-scroll max-h-60 overflow-y-auto overscroll-contain p-1.5"
          >
            {loading && options.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-xs font-semibold text-ink-soft">
                {loadingMessage}
              </li>
            ) : visibleOptions.length === 0 && !allowCustomQueryValue && !manualOptionValue ? (
              <li className="px-3.5 py-4 text-center text-xs font-semibold text-ink-soft">
                {emptyMessage}
              </li>
            ) : (
              <>
                {visibleOptions.length === 0 && query.trim() && (
                  <li className="px-3 py-2 text-xs text-ink-soft">
                    Tidak ada nama wilayah yang persis cocok dengan <strong>"{query.trim()}"</strong>.
                  </li>
                )}

                {groupedSections
                  ? groupedSections.map((section) => (
                      <li key={section.title || 'default'} role="presentation" className="mb-1 last:mb-0">
                        {section.title && (
                          <div className="px-3 pb-1 pt-2 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                            {section.title}
                          </div>
                        )}
                        <ul role="group" aria-label={section.title || undefined} className="space-y-0.5">
                          {section.items.map(({ item, flatIdx }) => {
                            const isSelected = item.value === value
                            const isActive = flatIdx === activeIndex
                            return (
                              <li
                                key={`${section.title}-${item.value}`}
                                id={`${id}-opt-${flatIdx}-${reactId}`}
                                data-opt-idx={flatIdx}
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActiveIndex(flatIdx)}
                                onClick={() => commitSelection(item)}
                                className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                                  isSelected
                                    ? 'bg-softgreen font-extrabold text-primary'
                                    : isActive
                                      ? 'bg-cream-dark font-semibold text-ink'
                                      : 'font-medium text-ink hover:bg-cream'
                                }`}
                              >
                                <span className="truncate">{item.label}</span>
                                {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                              </li>
                            )
                          })}
                        </ul>
                      </li>
                    ))
                  : visibleOptions.map((item, flatIdx) => {
                      const isSelected = item.value === value
                      const isActive = flatIdx === activeIndex
                      return (
                        <li
                          key={item.value}
                          id={`${id}-opt-${flatIdx}-${reactId}`}
                          data-opt-idx={flatIdx}
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={() => commitSelection(item)}
                          className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                            isSelected
                              ? 'bg-softgreen font-extrabold text-primary'
                              : isActive
                                ? 'bg-cream-dark font-semibold text-ink'
                                : 'font-medium text-ink hover:bg-cream'
                          }`}
                        >
                          <span className="truncate">{item.label}</span>
                          {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                        </li>
                      )
                    })}

                {/* Opsi langsung pakai kata kunci (khusus Tempat Lahir) */}
                {navigableItems
                  .map((item, idx) => ({ item, idx }))
                  .filter(({ item }) => item.isCustomQueryAction || item.isManualAction)
                  .map(({ item, idx }) => {
                    const isActive = idx === activeIndex
                    return (
                      <li
                        key={item.isManualAction ? '__manual_opt__' : '__custom_query__'}
                        id={`${id}-opt-${idx}-${reactId}`}
                        data-opt-idx={idx}
                        role="option"
                        aria-selected={false}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => commitSelection(item)}
                        className={`mt-1 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-t border-primary/15 px-3 py-2.5 text-sm font-bold text-primary transition-colors ${
                          isActive ? 'bg-softgreen' : 'hover:bg-softgreen/70'
                        }`}
                      >
                        <Edit3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </li>
                    )
                  })}

                {totalMatched > MAX_RENDERED_OPTIONS && (
                  <li className="border-t border-primary/10 px-3 py-2 text-[11px] font-medium text-ink-soft">
                    Menampilkan {MAX_RENDERED_OPTIONS} dari {totalMatched} pilihan. Ketik nama wilayah di kotak cari atas untuk menyaring.
                  </li>
                )}
              </>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
