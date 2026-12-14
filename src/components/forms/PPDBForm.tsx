import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  FileCheck,
  LocateFixed,
  MapPin,
  MessageCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
  User,
  Users,
} from 'lucide-react'
import { Button } from '../ui/Buttons'
import SearchableSelect, { type SelectOptionItem } from '../ui/SearchableSelect'
import { useCMS } from '../../hooks/useCMS'
import { programs as defaultPrograms } from '../../data/programs'
import { calculateAgeAtCutoff } from '../../lib/ppdbOperational'
import {
  preflightPpdbRegistration,
  stagePpdbDocument,
  submitPpdbRegistration,
  validateDocumentFileBinary,
} from '../../lib/ppdbApi'
import {
  buildBirthPlaceSuggestions,
  DEFAULT_PROVINCE_CODE,
  DEFAULT_PROVINCE_NAME,
  DEFAULT_REGENCY_NAME,
  findCodeByName,
  loadWilayahIndex,
  loadWilayahProvince,
  MANUAL_WILAYAH_VALUE,
  PRIORITY_DISTRICT_NAMES_BEKASI,
  type WilayahIndexData,
  type WilayahProvinceDetail,
} from '../../lib/wilayah'

const DRAFT_STORAGE_KEY = 'mustam_ppdb_draft_v2'

type FormState = {
  // Calon siswa & lokasi
  nama: string
  nik: string
  tempatLahir: string
  tanggalLahir: string
  jenisKelamin: string
  alamat: string
  rt: string
  rw: string
  provinsi: string
  kabupatenKota: string
  kecamatan: string
  kelurahan: string
  kodePos: string
  latitude: number | null
  longitude: number | null
  lokasiMapsUrl: string
  asalSekolah: string
  program: string
  jalur: 'Reguler'
  // Orang tua, pekerjaan & pendapatan
  namaAyah: string
  namaIbu: string
  nikAyah: string
  nikIbu: string
  pekerjaanAyah: string
  pekerjaanIbu: string
  pendapatanBulanan: string
  noKk: string
  whatsapp: string
  email: string
  alamatOrtu: string
  catatanMedis: string
}

type DocumentMap = Record<string, File | null>

const OCCUPATION_SUGGESTIONS = [
  'Karyawan Swasta',
  'Wiraswasta / Pedagang',
  'ASN / PNS / TNI / Polri',
  'Guru / Tenaga Pendidik',
  'Pekerja Harian / Buruh',
  'Ibu Rumah Tangga',
  'Petani / Peternak',
  'Profesional / Tenaga Medis',
  'Tidak Bekerja',
]

const MONTHLY_INCOME_OPTIONS = [
  'Di bawah Rp 2.500.000',
  'Rp 2.500.000 - Rp 4.500.000',
  'Rp 4.500.000 - Rp 7.000.000',
  'Rp 7.000.000 - Rp 10.000.000',
  'Di atas Rp 10.000.000',
]

function parseCoordsFromInput(raw: string): { lat: number; lng: number } | null {
  const m = raw.match(/(-?\d{1,2}\.\d{3,10})\s*,\s*(-?\d{1,3}\.\d{3,10})/)
  if (!m) return null
  const lat = Number(m[1])
  const lng = Number(m[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null
  }
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
}

const empty: FormState = {
  nama: '',
  nik: '',
  tempatLahir: '',
  tanggalLahir: '',
  jenisKelamin: 'Laki-laki',
  alamat: '',
  rt: '',
  rw: '',
  provinsi: DEFAULT_PROVINCE_NAME,
  kabupatenKota: DEFAULT_REGENCY_NAME,
  kecamatan: '',
  kelurahan: '',
  kodePos: '',
  latitude: null,
  longitude: null,
  lokasiMapsUrl: '',
  asalSekolah: '',
  program: 'tk-a',
  jalur: 'Reguler',
  namaAyah: '',
  namaIbu: '',
  nikAyah: '',
  nikIbu: '',
  pekerjaanAyah: '',
  pekerjaanIbu: '',
  pendapatanBulanan: '',
  noKk: '',
  whatsapp: '',
  email: '',
  alamatOrtu: '',
  catatanMedis: '',
}

const FIELD_DOM_IDS: Record<string, string> = {
  nama: 'nama',
  nik: 'nik',
  tempatLahir: 'tempat-lahir',
  tanggalLahir: 'tanggal-lahir',
  provinsi: 'provinsi-siswa',
  kabupatenKota: 'kabupaten-siswa',
  kecamatan: 'kecamatan-siswa',
  kelurahan: 'kelurahan-siswa',
  alamat: 'alamat-siswa',
  kodePos: 'kodepos-siswa',
  namaAyah: 'nama-ayah',
  nikAyah: 'nik-ayah',
  nikIbu: 'nik-ibu',
  pekerjaanAyah: 'pekerjaan-ayah',
  pendapatanBulanan: 'pendapatan-bulanan',
  noKk: 'no-kk',
  whatsapp: 'wa-ortu',
  email: 'email-ortu',
  alamatOrtu: 'alamat-ortu',
}

export default function PPDBForm() {
  const { data, ppdbOperational } = useCMS()
  const site = data.site
  const programs = data.programs.length > 0 ? data.programs : defaultPrograms
  const ppdb = data.pageContent.ppdb
  const activeDocumentFields = ppdbOperational.documentTypes
  const requiredDocumentFields = activeDocumentFields.filter((doc) => doc.isRequired !== false)
  const customFormFields = [...ppdbOperational.formFields].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const programCustomFields = customFormFields.filter((f) => f.section === 'program')
  const childCustomFields = customFormFields.filter((f) => f.section === 'calon_siswa')
  const parentCustomFields = customFormFields.filter((f) => f.section === 'orang_tua')
  const extraCustomFields = customFormFields.filter((f) => f.section !== 'program' && f.section !== 'calon_siswa' && f.section !== 'orang_tua')

  const validateCustomSection = (fields: typeof customFormFields, errs: Record<string, string>) => {
    for (const field of fields) {
      if (field.isRequired) {
        const val = customValues[field.code]
        if (field.fieldType === 'checkbox' ? val !== true : !String(val ?? '').trim()) {
          errs[`custom_${field.code}`] = `${field.label} wajib diisi`
        }
      }
    }
  }

  const formRef = useRef<HTMLFormElement>(null)
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [form, setForm] = useState<FormState>(empty)
  const [customValues, setCustomValues] = useState<Record<string, string | boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [regNo, setRegNo] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitProgress, setSubmitProgress] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [documents, setDocuments] = useState<DocumentMap>({})
  const stagedCacheRef = useRef<Record<string, { fileKey: string; token: string }>>({})
  const [notifWhatsapp, setNotifWhatsapp] = useState(true)
  const [notifEmail, setNotifEmail] = useState(true)
  const [sameAddressAsChild, setSameAddressAsChild] = useState(true)
  const [locatingGps, setLocatingGps] = useState(false)
  const [gpsStatus, setGpsStatus] = useState<string | null>(null)
  const [draftRestored, setDraftRestored] = useState(false)
  const [draftReady, setDraftReady] = useState(false)

  // State wilayah Indonesia (38 Provinsi, 514 Kab/Kota, 7.285 Kecamatan, 83.762 Desa/Kelurahan)
  const [wilayahIndex, setWilayahIndex] = useState<WilayahIndexData | null>(null)
  const [wilayahProvDetail, setWilayahProvDetail] = useState<WilayahProvinceDetail | null>(null)
  const [wilayahLoading, setWilayahLoading] = useState(true)
  const [wilayahError, setWilayahError] = useState<string | null>(null)
  const [wilayahReloadTick, setWilayahReloadTick] = useState(0)
  const [manualKecamatan, setManualKecamatan] = useState(false)
  const [manualKelurahan, setManualKelurahan] = useState(false)

  useEffect(() => {
    let active = true
    setWilayahLoading(true)
    setWilayahError(null)
    loadWilayahIndex()
      .then((idx) => {
        if (!active) return
        setWilayahIndex(idx)
        setWilayahLoading(false)
      })
      .catch(() => {
        if (!active) return
        setWilayahError('Daftar wilayah otomatis sedang tidak dapat dimuat. Anda tetap dapat mengetik wilayah secara manual di bawah.')
        setWilayahLoading(false)
      })
    return () => {
      active = false
    }
  }, [wilayahReloadTick])

  const selectedProvinceCode = useMemo(() => {
    if (!wilayahIndex) {
      return form.provinsi === DEFAULT_PROVINCE_NAME ? DEFAULT_PROVINCE_CODE : null
    }
    return findCodeByName(wilayahIndex.provinces, form.provinsi)
  }, [wilayahIndex, form.provinsi])

  useEffect(() => {
    if (!selectedProvinceCode) {
      setWilayahProvDetail(null)
      return
    }
    let active = true
    setWilayahLoading(true)
    loadWilayahProvince(selectedProvinceCode)
      .then((detail) => {
        if (!active) return
        setWilayahProvDetail(detail)
        setWilayahError(null)
        setWilayahLoading(false)
      })
      .catch(() => {
        if (!active) return
        setWilayahProvDetail(null)
        setWilayahError('Data kecamatan dan desa sedang tidak dapat dimuat otomatis. Silakan ketik nama kecamatan dan desa secara manual.')
        setWilayahLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedProvinceCode, wilayahReloadTick])

  const birthPlaceSuggestions = useMemo(() => buildBirthPlaceSuggestions(wilayahIndex), [wilayahIndex])

  const regencyOptions = useMemo(() => {
    if (!wilayahIndex || !selectedProvinceCode) return []
    return wilayahIndex.regencies[selectedProvinceCode] ?? []
  }, [wilayahIndex, selectedProvinceCode])

  const selectedRegencyCode = useMemo(
    () => findCodeByName(regencyOptions, form.kabupatenKota),
    [regencyOptions, form.kabupatenKota],
  )

  const districtOptions = useMemo(() => {
    if (!wilayahProvDetail || !selectedRegencyCode) return []
    return wilayahProvDetail.districts[selectedRegencyCode] ?? []
  }, [wilayahProvDetail, selectedRegencyCode])

  const prioritizedBekasiDistricts = useMemo(() => {
    if (form.kabupatenKota !== DEFAULT_REGENCY_NAME || districtOptions.length === 0) return null
    const prioritySet = new Set(PRIORITY_DISTRICT_NAMES_BEKASI.map((n) => n.toLowerCase()))
    const priority = PRIORITY_DISTRICT_NAMES_BEKASI.map((target) =>
      districtOptions.find(([, name]) => name.toLowerCase() === target.toLowerCase()),
    ).filter((item): item is [string, string] => Boolean(item))
    const rest = districtOptions.filter(([, name]) => !prioritySet.has(name.toLowerCase()))
    return { priority, rest }
  }, [form.kabupatenKota, districtOptions])

  const selectedDistrictCode = useMemo(
    () => findCodeByName(districtOptions, form.kecamatan),
    [districtOptions, form.kecamatan],
  )

  const villageOptions = useMemo(() => {
    if (!wilayahProvDetail || !selectedDistrictCode) return []
    return wilayahProvDetail.villages[selectedDistrictCode] ?? []
  }, [wilayahProvDetail, selectedDistrictCode])

  const birthPlaceSelectOptions = useMemo<SelectOptionItem[]>(
    () => birthPlaceSuggestions.map((city) => ({ value: city, label: city })),
    [birthPlaceSuggestions],
  )

  const provinceSelectOptions = useMemo<SelectOptionItem[]>(
    () => (wilayahIndex?.provinces ?? []).map(([, name]) => ({ value: name, label: name })),
    [wilayahIndex],
  )

  const regencySelectOptions = useMemo<SelectOptionItem[]>(
    () => regencyOptions.map(([, name]) => ({ value: name, label: name })),
    [regencyOptions],
  )

  const districtSelectOptions = useMemo<SelectOptionItem[]>(() => {
    if (prioritizedBekasiDistricts) {
      return [
        ...prioritizedBekasiDistricts.priority.map(([, name]) => ({
          value: name,
          label: name,
          group: 'Sekitar Sekolah (Terdekat)',
        })),
        ...prioritizedBekasiDistricts.rest.map(([, name]) => ({
          value: name,
          label: name,
          group: 'Kecamatan Lainnya di Kabupaten Bekasi',
        })),
      ]
    }
    return districtOptions.map(([, name]) => ({ value: name, label: name }))
  }, [prioritizedBekasiDistricts, districtOptions])

  const villageSelectOptions = useMemo<SelectOptionItem[]>(
    () => villageOptions.map((name) => ({ value: name, label: name })),
    [villageOptions],
  )

  const incomeSelectOptions = useMemo<SelectOptionItem[]>(
    () => MONTHLY_INCOME_OPTIONS.map((opt) => ({ value: opt, label: opt })),
    [],
  )

  const useManualRegionFallback = Boolean(wilayahError)
  const isCustomKecamatan =
    useManualRegionFallback ||
    manualKecamatan ||
    (Boolean(form.kecamatan) && districtOptions.length > 0 && !selectedDistrictCode)
  const isCustomKelurahan =
    isCustomKecamatan ||
    manualKelurahan ||
    (Boolean(form.kelurahan) && villageOptions.length > 0 && !villageOptions.includes(form.kelurahan))

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY) ?? window.localStorage.getItem('mustam_ppdb_draft_v1')
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: Partial<FormState>
          customValues?: Record<string, string | boolean>
          notifWhatsapp?: boolean
          notifEmail?: boolean
        }
        if (parsed?.form && Object.values(parsed.form).some((v) => typeof v === 'string' && v.trim() !== '')) {
          setForm({
            ...empty,
            ...parsed.form,
            provinsi: parsed.form.provinsi?.trim() || DEFAULT_PROVINCE_NAME,
            kabupatenKota: parsed.form.kabupatenKota?.trim() || DEFAULT_REGENCY_NAME,
            jalur: 'Reguler',
          })
          if (parsed.customValues) setCustomValues(parsed.customValues)
          if (typeof parsed.notifWhatsapp === 'boolean') setNotifWhatsapp(parsed.notifWhatsapp)
          if (typeof parsed.notifEmail === 'boolean') setNotifEmail(parsed.notifEmail)
          setDraftRestored(true)
        }
      }
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia
    } finally {
      setDraftReady(true)
    }
  }, [])

  useEffect(() => {
    if (!draftReady || regNo) return
    try {
      const ignoredDefaults = new Set(['jenisKelamin', 'program', 'jalur', 'provinsi', 'kabupatenKota'])
      const hasAnyValue =
        Object.entries(form).some(([k, v]) => !ignoredDefaults.has(k) && typeof v === 'string' && v.trim() !== '') ||
        form.provinsi !== DEFAULT_PROVINCE_NAME ||
        form.kabupatenKota !== DEFAULT_REGENCY_NAME ||
        form.latitude !== null ||
        Object.keys(customValues).length > 0
      if (!hasAnyValue) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY)
        return
      }
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ form, customValues, notifWhatsapp, notifEmail }),
      )
    } catch {
      // Abaikan jika penyimpanan lokal penuh atau dibatasi
    }
  }, [draftReady, regNo, form, customValues, notifWhatsapp, notifEmail])

  const clearError = (...keys: string[]) => {
    setErrors((prev) => {
      let changed = false
      const next = { ...prev }
      for (const k of keys) {
        if (k in next) {
          delete next[k]
          changed = true
        }
      }
      return changed ? next : prev
    })
  }

  const focusFirstInvalid = (errs: Record<string, string>) => {
    const firstKey = Object.keys(errs)[0]
    if (!firstKey) return
    const domId = FIELD_DOM_IDS[firstKey] ?? firstKey
    window.requestAnimationFrame(() => {
      const target =
        document.getElementById(domId) ??
        (formRef.current?.querySelector(`[data-field-key="${firstKey}"]`) as HTMLElement | null)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        target.focus({ preventScroll: true })
      }
    })
  }

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY)
      window.localStorage.removeItem('mustam_ppdb_draft_v1')
    } catch {
      // ignore
    }
    setForm(empty)
    setManualKecamatan(false)
    setManualKelurahan(false)
    setCustomValues({})
    setDocuments({})
    stagedCacheRef.current = {}
    setErrors({})
    setStep(1)
    setDraftRestored(false)
  }

  const set =
    (key: keyof FormState, numericOnly = false) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const rawVal = e.target.value
      const nextVal = numericOnly ? rawVal.replace(/\D/g, '') : rawVal
      setForm((f) => ({ ...f, [key]: nextVal }))
      clearError(key)
    }

  const applyProvinceValue = (val: string) => {
    setManualKecamatan(false)
    setManualKelurahan(false)
    setForm((prev) => ({
      ...prev,
      provinsi: val,
      kabupatenKota: '',
      kecamatan: '',
      kelurahan: '',
    }))
    clearError('provinsi', 'kabupatenKota', 'kecamatan', 'kelurahan')
  }

  const applyRegencyValue = (val: string) => {
    setManualKecamatan(false)
    setManualKelurahan(false)
    setForm((prev) => ({
      ...prev,
      kabupatenKota: val,
      kecamatan: '',
      kelurahan: '',
    }))
    clearError('kabupatenKota', 'kecamatan', 'kelurahan')
  }

  const applyDistrictSelection = (val: string, meta?: { fromCustomQuery?: boolean; customQueryText?: string }) => {
    if (val === MANUAL_WILAYAH_VALUE) {
      const prefill = meta?.fromCustomQuery && meta.customQueryText ? meta.customQueryText : ''
      setManualKecamatan(true)
      setManualKelurahan(true)
      setForm((prev) => ({ ...prev, kecamatan: prefill, kelurahan: '' }))
      window.requestAnimationFrame(() => {
        document.getElementById('kecamatan-siswa')?.focus({ preventScroll: true })
      })
    } else {
      setManualKecamatan(false)
      setManualKelurahan(false)
      setForm((prev) => ({ ...prev, kecamatan: val, kelurahan: '' }))
    }
    clearError('kecamatan', 'kelurahan')
  }

  const applyVillageSelection = (val: string, meta?: { fromCustomQuery?: boolean; customQueryText?: string }) => {
    if (val === MANUAL_WILAYAH_VALUE) {
      const prefill = meta?.fromCustomQuery && meta.customQueryText ? meta.customQueryText : ''
      setManualKelurahan(true)
      setForm((prev) => ({ ...prev, kelurahan: prefill }))
      window.requestAnimationFrame(() => {
        document.getElementById('kelurahan-siswa')?.focus({ preventScroll: true })
      })
    } else {
      setManualKelurahan(false)
      setForm((prev) => ({ ...prev, kelurahan: val }))
    }
    clearError('kelurahan')
  }

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('Perangkat atau browser ini tidak mendukung deteksi GPS otomatis. Silakan tempel tautan Google Maps rumah Anda.')
      return
    }
    setLocatingGps(true)
    setGpsStatus(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lng = Number(pos.coords.longitude.toFixed(6))
        const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`
        setForm((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lng,
          lokasiMapsUrl: mapsUrl,
        }))
        setGpsStatus(`Titik lokasi berhasil diambil (${lat}, ${lng}).`)
        setLocatingGps(false)
      },
      () => {
        setGpsStatus('Izin lokasi belum diberikan atau sinyal GPS lemah. Anda tetap dapat menempel tautan Google Maps secara manual.')
        setLocatingGps(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const handleLocationUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    const coords = parseCoordsFromInput(val)
    setForm((prev) => ({
      ...prev,
      lokasiMapsUrl: val,
      latitude: coords ? coords.lat : prev.latitude,
      longitude: coords ? coords.lng : prev.longitude,
    }))
  }

  const formattedRtRw = useMemo(() => {
    const rtClean = form.rt.trim()
    const rwClean = form.rw.trim()
    if (!rtClean && !rwClean) return ''
    const rtPart = rtClean ? `RT ${rtClean.padStart(3, '0')}` : ''
    const rwPart = rwClean ? `RW ${rwClean.padStart(3, '0')}` : ''
    return [rtPart, rwPart].filter(Boolean).join(' / ')
  }, [form.rt, form.rw])

  const streetWithRtRw = useMemo(
    () => [form.alamat.trim(), formattedRtRw].filter(Boolean).join(', '),
    [form.alamat, formattedRtRw],
  )

  const fullChildAddress = useMemo(
    () =>
      [
        streetWithRtRw,
        form.kelurahan.trim() ? `Kel./Desa ${form.kelurahan.trim()}` : '',
        form.kecamatan.trim() ? `Kec. ${form.kecamatan.trim()}` : '',
        form.kabupatenKota.trim(),
        form.provinsi.trim(),
        form.kodePos.trim(),
      ]
        .filter(Boolean)
        .join(', '),
    [streetWithRtRw, form.kelurahan, form.kecamatan, form.kabupatenKota, form.provinsi, form.kodePos],
  )

  const computeStep1Errors = () => {
    const errs: Record<string, string> = {}
    if (!form.nama.trim()) errs.nama = 'Nama lengkap anak wajib diisi'
    if (!/^\d{16}$/.test(form.nik)) errs.nik = 'NIK anak wajib terdiri dari 16 digit angka'
    if (!form.tempatLahir.trim()) errs.tempatLahir = 'Tempat lahir wajib diisi sesuai Akta Kelahiran'
    if (!form.tanggalLahir) {
      errs.tanggalLahir = 'Tanggal lahir wajib diisi'
    } else {
      const ageCheck = calculateAgeAtCutoff(
        form.tanggalLahir,
        ppdbOperational.ageCutoffDate,
        ppdbOperational.ageRules,
      )
      if (!ageCheck.valid && ageCheck.error) {
        errs.tanggalLahir = ageCheck.error
      }
    }
    if (!form.provinsi.trim()) errs.provinsi = 'Provinsi tempat tinggal wajib dipilih'
    if (!form.kabupatenKota.trim()) errs.kabupatenKota = 'Kabupaten / Kota wajib dipilih'
    if (!form.kecamatan.trim()) errs.kecamatan = 'Kecamatan wajib dipilih'
    if (!form.kelurahan.trim()) errs.kelurahan = 'Desa / Kelurahan wajib dipilih'
    if (!form.alamat.trim()) errs.alamat = 'Alamat jalan, perumahan, atau nomor rumah wajib diisi'
    if (form.kodePos.trim() && !/^\d{5}$/.test(form.kodePos.trim())) {
      errs.kodePos = 'Kode pos harus terdiri dari 5 digit angka'
    }
    validateCustomSection(programCustomFields, errs)
    validateCustomSection(childCustomFields, errs)
    return errs
  }

  const computeStep2Errors = () => {
    const errs: Record<string, string> = {}
    if (!form.namaAyah.trim() && !form.namaIbu.trim()) {
      errs.namaAyah = 'Nama ayah/wali atau nama ibu wajib diisi'
    }
    if (!form.pekerjaanAyah.trim() && !form.pekerjaanIbu.trim()) {
      errs.pekerjaanAyah = 'Pekerjaan ayah/wali atau ibu wajib diisi'
    }
    if (!form.pendapatanBulanan.trim()) {
      errs.pendapatanBulanan = 'Pendapatan per bulan wajib dipilih untuk pertimbangan penyesuaian biaya'
    }
    if (!form.noKk.trim() || !/^\d{16}$/.test(form.noKk)) {
      errs.noKk = 'Nomor Kartu Keluarga wajib terdiri dari 16 digit angka'
    }
    if (!form.whatsapp.trim()) {
      errs.whatsapp = 'Nomor WhatsApp aktif wajib diisi'
    } else if (form.whatsapp.replace(/\D/g, '').length < 9) {
      errs.whatsapp = 'Nomor WhatsApp minimal 9 digit angka'
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Format alamat email tidak valid'
    }
    if (form.nikAyah && !/^\d{16}$/.test(form.nikAyah)) errs.nikAyah = 'NIK ayah harus 16 digit angka'
    if (form.nikIbu && !/^\d{16}$/.test(form.nikIbu)) errs.nikIbu = 'NIK ibu harus 16 digit angka'
    const resolvedOrtuAddr = sameAddressAsChild ? fullChildAddress : form.alamatOrtu.trim()
    if (!resolvedOrtuAddr) errs.alamatOrtu = 'Alamat domisili orang tua/wali wajib diisi'
    validateCustomSection(parentCustomFields, errs)
    validateCustomSection(extraCustomFields, errs)
    for (const doc of activeDocumentFields) {
      const required = 'isRequired' in doc ? doc.isRequired !== false : true
      if (required && !documents[doc.code]) {
        errs[doc.code] = `${doc.name} wajib diunggah`
      }
    }
    return errs
  }

  const selectDocument = (code: string) => async (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.target
    const file = inputEl.files?.[0] ?? null
    delete stagedCacheRef.current[code]
    if (!file) {
      setDocuments((current) => ({ ...current, [code]: null }))
      return
    }
    const check = await validateDocumentFileBinary(file)
    if (!check.ok) {
      setDocuments((current) => ({ ...current, [code]: null }))
      setErrors((current) => ({ ...current, [code]: check.error }))
      inputEl.value = ''
      return
    }
    setDocuments((current) => ({ ...current, [code]: file }))
    clearError(code)
  }

  const goToStep = (nextStep: 1 | 2 | 3) => {
    setStep(nextStep)
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 280, behavior: 'smooth' })
      stepHeadingRef.current?.focus({ preventScroll: true })
    })
  }

  const handleNext = () => {
    if (step === 1) {
      const errs = computeStep1Errors()
      setErrors(errs)
      if (Object.keys(errs).length > 0) {
        focusFirstInvalid(errs)
        return
      }
      goToStep(2)
    } else if (step === 2) {
      const errs = computeStep2Errors()
      setErrors(errs)
      if (Object.keys(errs).length > 0) {
        focusFirstInvalid(errs)
        return
      }
      goToStep(3)
    }
  }

  const selectedProgramName = programs.find((p) => p.slug === form.program)?.name ?? form.program

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const step1Errs = computeStep1Errors()
    if (Object.keys(step1Errs).length > 0) {
      setErrors(step1Errs)
      setStep(1)
      focusFirstInvalid(step1Errs)
      return
    }
    const step2Errs = computeStep2Errors()
    if (Object.keys(step2Errs).length > 0) {
      setErrors(step2Errs)
      setStep(2)
      focusFirstInvalid(step2Errs)
      return
    }

    setIsSubmitting(true)
    setSubmitProgress('Memeriksa kelengkapan data...')
    setSubmitError(null)
    try {
      const resolvedGuardianAddress = sameAddressAsChild ? fullChildAddress : form.alamatOrtu.trim()
      const basePayload = {
        name: form.nama.trim(),
        nik: form.nik.trim(),
        birthPlace: form.tempatLahir.trim(),
        birthDate: form.tanggalLahir,
        gender: form.jenisKelamin,
        address: streetWithRtRw || resolvedGuardianAddress,
        rt: form.rt.trim() ? form.rt.trim().padStart(3, '0') : undefined,
        rw: form.rw.trim() ? form.rw.trim().padStart(3, '0') : undefined,
        kelurahan: form.kelurahan.trim(),
        kecamatan: form.kecamatan.trim(),
        kabupatenKota: form.kabupatenKota.trim() || DEFAULT_REGENCY_NAME,
        provinsi: form.provinsi.trim() || DEFAULT_PROVINCE_NAME,
        kodePos: form.kodePos.trim() || undefined,
        latitude: form.latitude,
        longitude: form.longitude,
        locationMapsUrl: form.lokasiMapsUrl.trim() || undefined,
        previousSchool: form.asalSekolah.trim(),
        program: selectedProgramName,
        track: form.jalur,
        parentFather: form.namaAyah.trim(),
        parentMother: form.namaIbu.trim(),
        fatherNik: form.nikAyah.trim(),
        motherNik: form.nikIbu.trim(),
        fatherOccupation: form.pekerjaanAyah.trim(),
        motherOccupation: form.pekerjaanIbu.trim(),
        monthlyIncome: form.pendapatanBulanan,
        familyCardNumber: form.noKk.trim(),
        medicalNotes: form.catatanMedis.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        guardianAddress: resolvedGuardianAddress,
        waveId: ppdbOperational.activeOpenWave?.id,
        customFields: customValues,
        notificationPreferences: {
          whatsapp: notifWhatsapp,
          email: Boolean(form.email.trim()) && notifEmail,
        },
      }

      // 1. Preflight validasi biodata & kuota sebelum mengunggah berkas
      const preflight = await preflightPpdbRegistration(basePayload)
      if (preflight.existingComplete) {
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY)
          window.localStorage.removeItem('mustam_ppdb_draft_v1')
        } catch {
          // ignore
        }
        setDraftRestored(false)
        setRegNo(preflight.existingComplete.applicationNumber)
        return
      }

      // 2. Unggah & verifikasi kelima berkas (5/5) ke Object Storage terlebih dahulu sebelum INSERT database
      const stagedTokens: string[] = []
      const totalDocs = activeDocumentFields.length
      for (let i = 0; i < totalDocs; i += 1) {
        const field = activeDocumentFields[i]
        const file = documents[field.code]
        const required = 'isRequired' in field ? field.isRequired !== false : true
        if (!file) {
          if (required) {
            throw new Error(`Berkas ${field.name} wajib diunggah lengkap (${i}/${totalDocs}).`)
          }
          continue
        }
        const fileKey = `${file.name}:${file.size}:${file.lastModified}`
        const cached = stagedCacheRef.current[field.code]
        if (cached && cached.fileKey === fileKey) {
          stagedTokens.push(cached.token)
          continue
        }
        setSubmitProgress(`Mengunggah berkas (${i + 1}/${totalDocs}): ${field.name}...`)
        const token = await stagePpdbDocument({
          documentType: field.code,
          documentLabel: field.name,
          file,
        })
        stagedCacheRef.current[field.code] = { fileKey, token }
        stagedTokens.push(token)
      }

      // 3. Simpan biodata + kelima berkas dalam satu transaksi database atomik
      setSubmitProgress('Menyimpan pendaftaran...')
      const result = await submitPpdbRegistration({
        ...basePayload,
        stagedDocuments: stagedTokens,
      })

      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY)
        window.localStorage.removeItem('mustam_ppdb_draft_v1')
      } catch {
        // ignore
      }
      stagedCacheRef.current = {}
      setDraftRestored(false)
      setRegNo(result.applicationNumber)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Pendaftaran belum dapat dikirim.')
    } finally {
      setSubmitProgress(null)
      setIsSubmitting(false)
    }
  }

  if (!ppdbOperational.isOpen) {
    return (
      <div className="rounded-3xl border border-primary/15 bg-white p-8 text-center shadow-soft sm:p-12">
        <h2 className="font-heading text-2xl font-extrabold text-primary">Pendaftaran belum dibuka</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-soft">
          {ppdbOperational.error || ppdb.closedMessage || ppdb.notice}
        </p>
        <a
          href={`https://wa.me/${site.contact.whatsapp}`}
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-primary px-6 text-sm font-bold text-white"
        >
          Hubungi admin PPDB
        </a>
      </div>
    )
  }

  if (regNo) {
    const waText = `Assalamualaikum Admin PPDB TK Islam Al-Mustam,\n\nSaya telah mengisi formulir pendaftaran online:\n- Nomor Registrasi: ${regNo}\n- Nama Calon Siswa: ${form.nama}\n- Pilihan Jenjang: ${selectedProgramName}\n- Jalur: ${form.jalur}\n- Domisili: ${fullChildAddress}\n- Nama Orang Tua: ${form.namaAyah || form.namaIbu}\n- No. WhatsApp: ${form.whatsapp}\n\nMohon informasi verifikasi berkas dan jadwal observasi selanjutnya. Terima kasih.`

    const waUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(waText)}`

    return (
      <div id="daftar-top" className="flex flex-col items-center gap-6 rounded-3xl border border-primary/15 bg-white p-8 text-center shadow-lift sm:p-12">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-softgreen shadow-soft">
          <Check className="h-10 w-10 text-primary" strokeWidth={3} aria-hidden="true" />
        </span>

        <div>
          <span className="inline-block rounded-full bg-softgreen px-4 py-1 text-xs font-extrabold text-primary">
            Registrasi Berhasil
          </span>
          <h3 className="mt-2 font-heading text-2xl font-extrabold text-primary sm:text-3xl">
            Alhamdulillah, Data Telah Diterima!
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
            Terima kasih telah mendaftarkan ananda <strong>{form.nama}</strong> di {site.name}.
            Berikut adalah nomor registrasi resmi Anda:
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-gold/50 bg-softyellow px-5 py-4">
          <span className="font-heading text-lg font-extrabold tracking-wider text-gold-ink sm:text-2xl break-all">
            {regNo}
          </span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(regNo)
              setCopied(true)
              setTimeout(() => setCopied(false), 2500)
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/30 bg-white px-3.5 text-xs font-bold text-primary shadow-soft transition-colors hover:bg-softgreen"
            aria-label="Salin nomor pendaftaran"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            <span>{copied ? 'Tersalin' : 'Salin'}</span>
          </button>
        </div>

        <div className="flex w-full max-w-md flex-col gap-3 print:hidden">
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lift transition-all duration-300 hover:bg-primary-light"
          >
            <MessageCircle className="h-5 w-5 text-gold" aria-hidden="true" />
            <span>Kirim Format ke WhatsApp Admin PPDB</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-white px-5 text-xs font-bold text-primary hover:bg-softgreen transition-colors"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak / Simpan PDF Bukti Pendaftaran</span>
          </button>
          <Link
            to={`/ppdb/status?no=${encodeURIComponent(regNo)}&phone=${encodeURIComponent(form.whatsapp)}`}
            className="flex min-h-11 items-center justify-center rounded-2xl border border-primary/35 bg-softgreen px-5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            Pantau Status Verifikasi &amp; Jadwal Wawancara
          </Link>
        </div>

        <div className="border-t border-primary/10 pt-4 print:hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              clearDraft()
              setRegNo(null)
            }}
          >
            Daftarkan Calon Siswa Lain
          </Button>
        </div>
      </div>
    )
  }

  // Border >= 3:1 terhadap #faf7f2 (border-primary/45) sesuai WCAG 1.4.11 & font 16px di mobile (text-base sm:text-sm)
  const inputCls = (key: string) =>
    `min-h-12 w-full rounded-2xl border-2 bg-cream px-4 py-3 text-base font-medium text-ink transition-colors focus:border-primary sm:text-sm disabled:opacity-60 ${
      errors[key] ? 'border-warmred-dark bg-softred/40' : 'border-primary/45 hover:border-primary/75'
    }`

  const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink-soft'

  const renderFieldError = (key: string, idSuffix?: string) => {
    const message = errors[key]
    if (!message) return null
    const errId = `${idSuffix ?? FIELD_DOM_IDS[key] ?? key}-error`
    return (
      <p id={errId} className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-warmred-dark">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </p>
    )
  }

  const fieldAria = (key: string, idSuffix?: string) => {
    const hasErr = Boolean(errors[key])
    const errId = `${idSuffix ?? FIELD_DOM_IDS[key] ?? key}-error`
    return {
      'aria-invalid': hasErr,
      'aria-describedby': hasErr ? errId : undefined,
    }
  }

  const renderCustomFieldsSection = (
    title: string,
    fields: typeof customFormFields,
    extraClass = '',
  ) => {
    if (fields.length === 0) return null
    return (
      <fieldset className={`rounded-2xl border border-primary/20 bg-cream p-5 space-y-4 ${extraClass}`}>
        <legend className="px-2 text-xs font-bold uppercase tracking-wider text-primary">
          {title}
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const errKey = `custom_${field.code}`
            const val = customValues[field.code]
            return (
              <div key={field.code} className={field.fieldType === 'textarea' ? 'sm:col-span-2' : ''}>
                {field.fieldType === 'checkbox' ? (
                  <label className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-primary/35 bg-white p-3.5 text-sm font-semibold text-ink">
                    <input
                      id={errKey}
                      name={errKey}
                      type="checkbox"
                      checked={val === true}
                      onChange={(e) => {
                        setCustomValues((prev) => ({ ...prev, [field.code]: e.target.checked }))
                        clearError(errKey)
                      }}
                      className="h-4 w-4 accent-primary"
                      {...fieldAria(errKey, errKey)}
                    />
                    <span>
                      {field.label}
                      {field.isRequired ? ' *' : ''}
                    </span>
                  </label>
                ) : (
                  <>
                    <label id={`label-${errKey}`} htmlFor={errKey} className={labelCls}>
                      {field.label}
                      {field.isRequired ? ' *' : ''}
                    </label>
                    {field.fieldType === 'select' ? (
                      <SearchableSelect
                        id={errKey}
                        labelId={`label-${errKey}`}
                        name={errKey}
                        required={field.isRequired}
                        searchable={(field.options ?? []).length >= 6}
                        value={String(val ?? '')}
                        options={(field.options ?? []).map((opt) => ({ value: opt, label: opt }))}
                        placeholder="Pilih salah satu"
                        searchPlaceholder={`Cari ${field.label.toLowerCase()}...`}
                        hasError={Boolean(errors[errKey])}
                        ariaDescribedBy={errors[errKey] ? `${errKey}-error` : undefined}
                        onChange={(nextVal) => {
                          setCustomValues((prev) => ({ ...prev, [field.code]: nextVal }))
                          clearError(errKey)
                        }}
                      />
                    ) : field.fieldType === 'textarea' ? (
                      <textarea
                        id={errKey}
                        name={errKey}
                        rows={3}
                        required={field.isRequired}
                        value={String(val ?? '')}
                        onChange={(e) => {
                          setCustomValues((prev) => ({ ...prev, [field.code]: e.target.value }))
                          clearError(errKey)
                        }}
                        placeholder={field.placeholder || ''}
                        className={inputCls(errKey)}
                        {...fieldAria(errKey, errKey)}
                      />
                    ) : (
                      <input
                        id={errKey}
                        name={errKey}
                        required={field.isRequired}
                        type={field.fieldType === 'number' ? 'number' : field.fieldType === 'date' ? 'date' : 'text'}
                        value={String(val ?? '')}
                        onChange={(e) => {
                          setCustomValues((prev) => ({ ...prev, [field.code]: e.target.value }))
                          clearError(errKey)
                        }}
                        placeholder={field.placeholder || ''}
                        className={inputCls(errKey)}
                        {...fieldAria(errKey, errKey)}
                      />
                    )}
                  </>
                )}
                {renderFieldError(errKey, errKey)}
              </div>
            )
          })}
        </div>
      </fieldset>
    )
  }

  return (
    <form
      ref={formRef}
      id="daftar-top"
      method="POST"
      action="#daftar-top"
      onSubmit={submit}
      className="rounded-3xl border border-primary/15 bg-white p-5 shadow-lift sm:p-10"
      noValidate
    >
      {draftRestored && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/30 bg-softgreen/80 px-4 py-3 text-xs font-semibold text-primary"
        >
          <span>Draf isian sebelumnya dipulihkan otomatis. Berkas lampiran tetap perlu dipilih ulang.</span>
          <button
            type="button"
            onClick={clearDraft}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/40 bg-white px-3.5 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Draf</span>
          </button>
        </div>
      )}

      {/* Progress Steps Header */}
      <nav aria-label="Tahapan formulir pendaftaran" className="mb-8 border-b border-primary/15 pb-6">
        <ol className="flex items-center justify-between">
          <li className="flex items-center gap-2" aria-current={step === 1 ? 'step' : undefined}>
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 1 ? 'bg-primary text-white' : 'border border-primary/35 bg-cream text-ink-soft'}`}>
              1
            </span>
            <span className="hidden text-xs font-extrabold text-primary sm:inline">Data Siswa</span>
          </li>
          <li aria-hidden="true" className={`mx-3 h-1 flex-1 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-cream-dark'}`} />
          <li className="flex items-center gap-2" aria-current={step === 2 ? 'step' : undefined}>
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 2 ? 'bg-primary text-white' : 'border border-primary/35 bg-cream text-ink-soft'}`}>
              2
            </span>
            <span className="hidden text-xs font-extrabold text-primary sm:inline">Orang Tua &amp; Berkas</span>
          </li>
          <li aria-hidden="true" className={`mx-3 h-1 flex-1 rounded-full ${step >= 3 ? 'bg-primary' : 'bg-cream-dark'}`} />
          <li className="flex items-center gap-2" aria-current={step === 3 ? 'step' : undefined}>
            <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 3 ? 'bg-primary text-white' : 'border border-primary/35 bg-cream text-ink-soft'}`}>
              3
            </span>
            <span className="hidden text-xs font-extrabold text-primary sm:inline">Konfirmasi Data</span>
          </li>
        </ol>
      </nav>

      {/* ===== STEP 1: Data Calon Siswa ===== */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-extrabold text-primary outline-none">
                Langkah 1: Identitas &amp; Domisili Calon Siswa
              </h2>
              <p className="text-xs text-ink-soft">Masukkan data ananda sesuai Akta Kelahiran dan Kartu Keluarga</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="nama" className={labelCls}>Nama Lengkap Anak *</label>
              <input
                id="nama"
                name="nama"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                value={form.nama}
                onChange={set('nama')}
                placeholder="Contoh: Muhammad Rayhan Al-Fatih"
                className={inputCls('nama')}
                {...fieldAria('nama')}
              />
              {renderFieldError('nama')}
            </div>

            <div>
              <label htmlFor="nik" className={labelCls}>NIK Anak (16 Digit) *</label>
              <input
                id="nik"
                name="nik"
                type="text"
                required
                inputMode="numeric"
                maxLength={16}
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={form.nik}
                onChange={set('nik', true)}
                placeholder="16 digit sesuai Kartu Keluarga"
                className={inputCls('nik')}
                {...fieldAria('nik')}
              />
              {renderFieldError('nik')}
            </div>

            <div>
              <label id="label-tempat-lahir" htmlFor="tempat-lahir" className={labelCls}>Tempat Lahir *</label>
              {useManualRegionFallback || birthPlaceSelectOptions.length === 0 ? (
                <input
                  id="tempat-lahir"
                  name="tempatLahir"
                  type="text"
                  required
                  enterKeyHint="next"
                  value={form.tempatLahir}
                  onChange={set('tempatLahir')}
                  placeholder="Ketik kota kelahiran sesuai Akta"
                  className={inputCls('tempatLahir')}
                  {...fieldAria('tempatLahir')}
                />
              ) : (
                <SearchableSelect
                  id="tempat-lahir"
                  labelId="label-tempat-lahir"
                  name="tempatLahir"
                  required
                  value={form.tempatLahir}
                  options={birthPlaceSelectOptions}
                  placeholder="Pilih atau cari kota kelahiran"
                  searchPlaceholder="Cari kota atau ketik nama tempat lahir..."
                  allowCustomQueryValue
                  loading={wilayahLoading && birthPlaceSelectOptions.length === 0}
                  hasError={Boolean(errors.tempatLahir)}
                  ariaDescribedBy={errors.tempatLahir ? 'tempat-lahir-error' : undefined}
                  onChange={(val) => {
                    setForm((prev) => ({ ...prev, tempatLahir: val }))
                    clearError('tempatLahir')
                  }}
                />
              )}
              {renderFieldError('tempatLahir')}
            </div>

            <div>
              <label htmlFor="tanggal-lahir" className={labelCls}>Tanggal Lahir *</label>
              <input
                id="tanggal-lahir"
                name="tanggalLahir"
                type="date"
                required
                autoComplete="bday"
                value={form.tanggalLahir}
                onChange={set('tanggalLahir')}
                className={inputCls('tanggalLahir')}
                {...fieldAria('tanggalLahir')}
              />
              {renderFieldError('tanggalLahir')}
            </div>

            <fieldset className="sm:col-span-1">
              <legend className={labelCls}>Jenis Kelamin *</legend>
              <div className="grid grid-cols-2 gap-3">
                {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                  <label
                    key={g}
                    className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-sm font-bold transition-all ${
                      form.jenisKelamin === g
                        ? 'border-primary bg-softgreen text-primary'
                        : 'border-primary/40 bg-cream text-ink-soft hover:border-primary/75'
                    }`}
                  >
                    <input
                      type="radio"
                      name="jenisKelamin"
                      value={g}
                      checked={form.jenisKelamin === g}
                      onChange={() => setForm((f) => ({ ...f, jenisKelamin: g }))}
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{g}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="sm:col-span-2">
              <legend className={labelCls}>Pilihan Jenjang Kelas *</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {programs.map((p) => {
                  const active = form.program === p.slug
                  return (
                    <label
                      key={p.slug}
                      className={`flex min-h-12 items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition-all ${
                        active
                          ? 'border-primary bg-softgreen text-primary'
                          : 'border-primary/40 bg-cream text-ink-soft hover:border-primary/75'
                      }`}
                    >
                      <input
                        type="radio"
                        name="program"
                        value={p.slug}
                        checked={active}
                        onChange={() => setForm((f) => ({ ...f, program: p.slug }))}
                        className="mt-1 h-4 w-4 shrink-0 accent-primary"
                      />
                      <span>
                        <span className="block text-sm font-extrabold text-primary">{p.code}: {p.name}</span>
                        <span className="block text-xs text-ink-soft">{p.age}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {renderCustomFieldsSection('Pilihan Program & Layanan', programCustomFields, 'sm:col-span-2')}

            <div className="sm:col-span-2">
              <label htmlFor="asal-sekolah" className={labelCls}>Asal Daycare / PAUD Sebelumnya (Bila Ada)</label>
              <input
                id="asal-sekolah"
                name="asalSekolah"
                type="text"
                enterKeyHint="next"
                value={form.asalSekolah}
                onChange={set('asalSekolah')}
                placeholder="Kosongkan jika belum pernah bersekolah"
                className={inputCls('asalSekolah')}
              />
            </div>

            {/* Lokasi Tempat Tinggal Calon Siswa/i */}
            <fieldset className="sm:col-span-2 rounded-2xl border border-primary/25 bg-cream/70 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
                Lokasi Tempat Tinggal Calon Siswa/i
              </legend>

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-ink-soft">
                    Pilih wilayah berurutan dari <strong>Provinsi</strong> hingga <strong>Desa / Kelurahan</strong> (seluruh Indonesia tersedia, default diatur ke Kabupaten Bekasi), lalu lengkapi alamat rumah dan RT/RW sesuai Kartu Keluarga.
                  </p>
                </div>
                {wilayahLoading && (
                  <span role="status" className="shrink-0 rounded-lg border border-primary/25 bg-white px-2.5 py-1 text-[11px] font-bold text-primary">
                    Memuat wilayah...
                  </span>
                )}
              </div>

              {wilayahError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warmred-dark/40 bg-softred/60 px-3.5 py-2.5 text-xs font-semibold text-warmred-dark"
                >
                  <span>{wilayahError}</span>
                  <button
                    type="button"
                    onClick={() => setWilayahReloadTick((n) => n + 1)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-warmred-dark/40 bg-white px-3 py-1.5 text-xs font-bold text-warmred-dark hover:bg-softred"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Muat Ulang Wilayah</span>
                  </button>
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                {/* 1. Provinsi */}
                <div>
                  <label id="label-provinsi-siswa" htmlFor="provinsi-siswa" className={labelCls}>Provinsi *</label>
                  {useManualRegionFallback || !wilayahIndex ? (
                    <input
                      id="provinsi-siswa"
                      name="provinsi"
                      type="text"
                      required
                      autoComplete="address-level1"
                      value={form.provinsi}
                      onChange={(e) => applyProvinceValue(e.target.value)}
                      placeholder={wilayahLoading ? 'Memuat daftar provinsi...' : 'Contoh: Jawa Barat'}
                      className={inputCls('provinsi')}
                      {...fieldAria('provinsi')}
                    />
                  ) : (
                    <SearchableSelect
                      id="provinsi-siswa"
                      labelId="label-provinsi-siswa"
                      name="provinsi"
                      required
                      value={form.provinsi}
                      options={provinceSelectOptions}
                      placeholder="Pilih Provinsi"
                      searchPlaceholder="Cari nama provinsi..."
                      loading={wilayahLoading && provinceSelectOptions.length === 0}
                      hasError={Boolean(errors.provinsi)}
                      ariaDescribedBy={errors.provinsi ? 'provinsi-siswa-error' : undefined}
                      onChange={applyProvinceValue}
                    />
                  )}
                  {renderFieldError('provinsi')}
                </div>

                {/* 2. Kabupaten / Kota */}
                <div>
                  <label id="label-kabupaten-siswa" htmlFor="kabupaten-siswa" className={labelCls}>Kabupaten / Kota *</label>
                  {useManualRegionFallback || (Boolean(form.provinsi) && wilayahIndex && regencySelectOptions.length === 0) ? (
                    <input
                      id="kabupaten-siswa"
                      name="kabupatenKota"
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={form.kabupatenKota}
                      onChange={(e) => applyRegencyValue(e.target.value)}
                      placeholder="Contoh: Kabupaten Bekasi"
                      className={inputCls('kabupatenKota')}
                      {...fieldAria('kabupatenKota')}
                    />
                  ) : (
                    <SearchableSelect
                      id="kabupaten-siswa"
                      labelId="label-kabupaten-siswa"
                      name="kabupatenKota"
                      required
                      disabled={!form.provinsi}
                      value={form.kabupatenKota}
                      options={regencySelectOptions}
                      placeholder={!form.provinsi ? 'Pilih Provinsi terlebih dahulu' : 'Pilih Kabupaten / Kota'}
                      searchPlaceholder="Cari kabupaten atau kota..."
                      loading={wilayahLoading && regencySelectOptions.length === 0}
                      hasError={Boolean(errors.kabupatenKota)}
                      ariaDescribedBy={errors.kabupatenKota ? 'kabupaten-siswa-error' : undefined}
                      onChange={applyRegencyValue}
                    />
                  )}
                  {renderFieldError('kabupatenKota')}
                </div>

                {/* 3. Kecamatan */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label id="label-kecamatan-siswa" htmlFor="kecamatan-siswa" className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                      Kecamatan *
                    </label>
                    {isCustomKecamatan && !useManualRegionFallback && districtSelectOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualKecamatan(false)
                          setManualKelurahan(false)
                          setForm((prev) => ({ ...prev, kecamatan: '', kelurahan: '' }))
                        }}
                        className="text-xs font-bold text-primary underline hover:text-primary-light"
                      >
                        Pilih dari daftar
                      </button>
                    )}
                  </div>
                  {isCustomKecamatan ? (
                    <input
                      id="kecamatan-siswa"
                      name="kecamatan"
                      type="text"
                      required
                      autoComplete="address-level3"
                      value={form.kecamatan}
                      onChange={set('kecamatan')}
                      placeholder="Ketik nama kecamatan sesuai KK"
                      className={inputCls('kecamatan')}
                      {...fieldAria('kecamatan')}
                    />
                  ) : (
                    <SearchableSelect
                      id="kecamatan-siswa"
                      labelId="label-kecamatan-siswa"
                      name="kecamatan"
                      required
                      disabled={!form.kabupatenKota || (wilayahLoading && districtSelectOptions.length === 0)}
                      value={form.kecamatan}
                      options={districtSelectOptions}
                      placeholder={!form.kabupatenKota ? 'Pilih Kabupaten / Kota dulu' : 'Pilih Kecamatan'}
                      searchPlaceholder="Cari nama kecamatan..."
                      manualOptionValue={form.kabupatenKota ? MANUAL_WILAYAH_VALUE : undefined}
                      manualOptionLabel="Lainnya (Ketik Manual)"
                      loading={wilayahLoading && districtSelectOptions.length === 0}
                      loadingMessage="Memuat daftar kecamatan..."
                      hasError={Boolean(errors.kecamatan)}
                      ariaDescribedBy={errors.kecamatan ? 'kecamatan-siswa-error' : undefined}
                      onChange={applyDistrictSelection}
                    />
                  )}
                  {renderFieldError('kecamatan')}
                </div>

                {/* 4. Desa / Kelurahan */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label id="label-kelurahan-siswa" htmlFor="kelurahan-siswa" className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                      Desa / Kelurahan *
                    </label>
                    {isCustomKelurahan && !isCustomKecamatan && villageSelectOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualKelurahan(false)
                          setForm((prev) => ({ ...prev, kelurahan: '' }))
                        }}
                        className="text-xs font-bold text-primary underline hover:text-primary-light"
                      >
                        Pilih dari daftar
                      </button>
                    )}
                  </div>
                  {isCustomKelurahan ? (
                    <input
                      id="kelurahan-siswa"
                      name="kelurahan"
                      type="text"
                      required
                      autoComplete="address-level4"
                      value={form.kelurahan}
                      onChange={set('kelurahan')}
                      placeholder="Ketik nama desa atau kelurahan sesuai KK"
                      className={inputCls('kelurahan')}
                      {...fieldAria('kelurahan')}
                    />
                  ) : (
                    <SearchableSelect
                      id="kelurahan-siswa"
                      labelId="label-kelurahan-siswa"
                      name="kelurahan"
                      required
                      disabled={!form.kecamatan || (wilayahLoading && villageSelectOptions.length === 0)}
                      value={form.kelurahan}
                      options={villageSelectOptions}
                      placeholder={!form.kecamatan ? 'Pilih Kecamatan dulu' : 'Pilih Desa / Kelurahan'}
                      searchPlaceholder="Cari nama desa atau kelurahan..."
                      manualOptionValue={form.kecamatan ? MANUAL_WILAYAH_VALUE : undefined}
                      manualOptionLabel="Lainnya (Ketik Manual)"
                      loading={wilayahLoading && villageSelectOptions.length === 0}
                      loadingMessage="Memuat daftar desa/kelurahan..."
                      hasError={Boolean(errors.kelurahan)}
                      ariaDescribedBy={errors.kelurahan ? 'kelurahan-siswa-error' : undefined}
                      onChange={applyVillageSelection}
                    />
                  )}
                  {renderFieldError('kelurahan')}
                </div>

                {/* 5. Alamat Jalan / Perumahan / Nomor Rumah */}
                <div className="sm:col-span-2">
                  <label htmlFor="alamat-siswa" className={labelCls}>Alamat Jalan / Perumahan / Nomor Rumah *</label>
                  <textarea
                    id="alamat-siswa"
                    name="alamat"
                    rows={2}
                    required
                    autoComplete="street-address"
                    value={form.alamat}
                    onChange={set('alamat')}
                    placeholder="Contoh: Jl. Sengon Raya No. 73B, Kp. Lubang Buaya / Perum Griya Setu Blok C2"
                    className={inputCls('alamat')}
                    {...fieldAria('alamat')}
                  />
                  {renderFieldError('alamat')}
                </div>

                {/* 6. RT, RW & Kode Pos */}
                <div className="grid grid-cols-3 gap-2.5 sm:col-span-1">
                  <div>
                    <label htmlFor="rt-siswa" className={labelCls}>RT</label>
                    <input
                      id="rt-siswa"
                      name="rt"
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      enterKeyHint="next"
                      value={form.rt}
                      onChange={set('rt', true)}
                      placeholder="003"
                      className={inputCls('rt')}
                    />
                  </div>
                  <div>
                    <label htmlFor="rw-siswa" className={labelCls}>RW</label>
                    <input
                      id="rw-siswa"
                      name="rw"
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      enterKeyHint="next"
                      value={form.rw}
                      onChange={set('rw', true)}
                      placeholder="005"
                      className={inputCls('rw')}
                    />
                  </div>
                  <div>
                    <label htmlFor="kodepos-siswa" className={labelCls}>Kode Pos</label>
                    <input
                      id="kodepos-siswa"
                      name="kodePos"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={5}
                      enterKeyHint="next"
                      value={form.kodePos}
                      onChange={set('kodePos', true)}
                      placeholder="17320"
                      className={inputCls('kodePos')}
                      {...fieldAria('kodePos')}
                    />
                  </div>
                  {errors.kodePos && <div className="col-span-3">{renderFieldError('kodePos')}</div>}
                </div>

                {/* 7. Titik Peta / Tautan Google Maps */}
                <div className="sm:col-span-1">
                  <label htmlFor="lokasi-maps" className={labelCls}>Titik Peta / Tautan Google Maps (Opsional)</label>
                  <input
                    id="lokasi-maps"
                    name="lokasiMapsUrl"
                    type="url"
                    autoCorrect="off"
                    spellCheck={false}
                    value={form.lokasiMapsUrl}
                    onChange={handleLocationUrlChange}
                    placeholder="Klik tombol GPS atau tempel link Maps"
                    className={inputCls('lokasiMapsUrl')}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={locatingGps}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/45 bg-white px-4 py-2 text-xs font-extrabold text-primary shadow-xs hover:bg-primary hover:text-white transition-colors disabled:opacity-60"
                >
                  <LocateFixed className="h-4 w-4" aria-hidden="true" />
                  <span>{locatingGps ? 'Mendeteksi Titik GPS...' : 'Ambil Titik Lokasi Saya Saat Ini (GPS)'}</span>
                </button>
                {form.latitude !== null && form.longitude !== null && (
                  <span className="rounded-lg border border-primary/25 bg-softgreen px-3 py-1.5 font-mono text-xs font-bold text-primary">
                    Koordinat: {form.latitude}, {form.longitude}
                  </span>
                )}
              </div>

              {gpsStatus && (
                <p role="status" className="text-xs font-medium text-ink-soft">
                  {gpsStatus}
                </p>
              )}

              {(form.latitude !== null && form.longitude !== null) || (form.kelurahan.trim() && form.kecamatan.trim()) ? (
                <div className="overflow-hidden rounded-xl border border-primary/25 bg-white">
                  <iframe
                    title="Pratinjau Lokasi Calon Siswa"
                    width="600"
                    height="176"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      form.latitude !== null && form.longitude !== null
                        ? `${form.latitude},${form.longitude}`
                        : `${form.alamat ? form.alamat + ', ' : ''}${form.kelurahan}, ${form.kecamatan}, ${form.kabupatenKota}, ${form.provinsi}`,
                    )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                    className="h-44 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}
            </fieldset>

            {renderCustomFieldsSection('Informasi Tambahan Calon Siswa', childCustomFields, 'sm:col-span-2')}
          </div>

          <div className="flex justify-end pt-4">
            <Button type="button" variant="primary" size="lg" onClick={handleNext} className="gap-2">
              <span>Lanjut ke Data Orang Tua</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 2: Data Orang Tua & Berkas ===== */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-extrabold text-primary outline-none">
                Langkah 2: Data Orang Tua &amp; Berkas
              </h2>
              <p className="text-xs text-ink-soft">
                Kontak aktif untuk koordinasi observasi serta unggah berkas persyaratan pendaftaran
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nama-ayah" className={labelCls}>Nama Ayah / Wali *</label>
              <input
                id="nama-ayah"
                name="namaAyah"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                value={form.namaAyah}
                onChange={set('namaAyah')}
                placeholder="Nama lengkap ayah atau wali"
                className={inputCls('namaAyah')}
                {...fieldAria('namaAyah')}
              />
              {renderFieldError('namaAyah')}
            </div>

            <div>
              <label htmlFor="nama-ibu" className={labelCls}>Nama Ibu</label>
              <input
                id="nama-ibu"
                name="namaIbu"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                value={form.namaIbu}
                onChange={set('namaIbu')}
                placeholder="Nama lengkap ibu"
                className={inputCls('namaIbu')}
              />
            </div>

            <div>
              <label htmlFor="nik-ayah" className={labelCls}>NIK Ayah / Wali (Opsional, 16 Digit)</label>
              <input
                id="nik-ayah"
                name="nikAyah"
                type="text"
                inputMode="numeric"
                maxLength={16}
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={form.nikAyah}
                onChange={set('nikAyah', true)}
                placeholder="16 digit sesuai KTP/KK"
                className={inputCls('nikAyah')}
                {...fieldAria('nikAyah')}
              />
              {renderFieldError('nikAyah')}
            </div>

            <div>
              <label htmlFor="nik-ibu" className={labelCls}>NIK Ibu (Opsional, 16 Digit)</label>
              <input
                id="nik-ibu"
                name="nikIbu"
                type="text"
                inputMode="numeric"
                maxLength={16}
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={form.nikIbu}
                onChange={set('nikIbu', true)}
                placeholder="16 digit sesuai KTP/KK"
                className={inputCls('nikIbu')}
                {...fieldAria('nikIbu')}
              />
              {renderFieldError('nikIbu')}
            </div>

            {/* Data Pekerjaan & Pendapatan Per Bulan untuk Penyesuaian Biaya */}
            <fieldset className="sm:col-span-2 rounded-2xl border border-primary/25 bg-cream/70 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
                Pekerjaan &amp; Pendapatan Orang Tua (Dasar Penyesuaian Biaya)
              </legend>
              <p className="text-xs text-ink-soft">
                Data ini dijaga kerahasiaannya dan digunakan oleh pihak sekolah sebagai dasar pertimbangan penyesuaian skema biaya pendidikan.
              </p>

              <datalist id="daftar-pekerjaan-ortu">
                {OCCUPATION_SUGGESTIONS.map((job) => (
                  <option key={job} value={job} />
                ))}
              </datalist>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pekerjaan-ayah" className={labelCls}>Pekerjaan Ayah / Wali *</label>
                  <input
                    id="pekerjaan-ayah"
                    name="pekerjaanAyah"
                    type="text"
                    list="daftar-pekerjaan-ortu"
                    enterKeyHint="next"
                    value={form.pekerjaanAyah}
                    onChange={set('pekerjaanAyah')}
                    placeholder="Pilih atau ketik pekerjaan ayah/wali"
                    className={inputCls('pekerjaanAyah')}
                    {...fieldAria('pekerjaanAyah')}
                  />
                  {renderFieldError('pekerjaanAyah')}
                </div>

                <div>
                  <label htmlFor="pekerjaan-ibu" className={labelCls}>Pekerjaan Ibu</label>
                  <input
                    id="pekerjaan-ibu"
                    name="pekerjaanIbu"
                    type="text"
                    list="daftar-pekerjaan-ortu"
                    enterKeyHint="next"
                    value={form.pekerjaanIbu}
                    onChange={set('pekerjaanIbu')}
                    placeholder="Pilih atau ketik pekerjaan ibu"
                    className={inputCls('pekerjaanIbu')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label id="label-pendapatan-bulanan" htmlFor="pendapatan-bulanan" className={labelCls}>
                    Pendapatan Gabungan Orang Tua per Bulan *
                  </label>
                  <SearchableSelect
                    id="pendapatan-bulanan"
                    labelId="label-pendapatan-bulanan"
                    name="pendapatanBulanan"
                    required
                    searchable={false}
                    value={form.pendapatanBulanan}
                    options={incomeSelectOptions}
                    placeholder="Pilih rentang pendapatan per bulan"
                    hasError={Boolean(errors.pendapatanBulanan)}
                    ariaDescribedBy={errors.pendapatanBulanan ? 'pendapatan-bulanan-error' : undefined}
                    onChange={(val) => {
                      setForm((prev) => ({ ...prev, pendapatanBulanan: val }))
                      clearError('pendapatanBulanan')
                    }}
                  />
                  {renderFieldError('pendapatanBulanan')}
                </div>
              </div>
            </fieldset>

            <div className="sm:col-span-2">
              <label htmlFor="no-kk" className={labelCls}>Nomor Kartu Keluarga (16 Digit) *</label>
              <input
                id="no-kk"
                name="noKk"
                type="text"
                required
                inputMode="numeric"
                maxLength={16}
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={form.noKk}
                onChange={set('noKk', true)}
                placeholder="16 digit nomor Kartu Keluarga"
                className={inputCls('noKk')}
                {...fieldAria('noKk')}
              />
              {renderFieldError('noKk')}
            </div>

            <div>
              <label htmlFor="wa-ortu" className={labelCls}>Nomor WhatsApp Aktif *</label>
              <input
                id="wa-ortu"
                name="whatsapp"
                type="tel"
                required
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                value={form.whatsapp}
                onChange={set('whatsapp')}
                placeholder="08xxxxxxxxxx"
                className={inputCls('whatsapp')}
                {...fieldAria('whatsapp')}
              />
              {renderFieldError('whatsapp')}
            </div>

            <div>
              <label htmlFor="email-ortu" className={labelCls}>Alamat Email (Opsional)</label>
              <input
                id="email-ortu"
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={form.email}
                onChange={set('email')}
                placeholder="email@contoh.com"
                className={inputCls('email')}
                {...fieldAria('email')}
              />
              {renderFieldError('email')}
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="alamat-ortu" className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Alamat Domisili Orang Tua *
                </label>
                <label className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-primary">
                  <input
                    type="checkbox"
                    checked={sameAddressAsChild}
                    onChange={(e) => {
                      setSameAddressAsChild(e.target.checked)
                      clearError('alamatOrtu')
                    }}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Sama dengan alamat lokasi calon siswa</span>
                </label>
              </div>
              {sameAddressAsChild ? (
                <p className="rounded-2xl border border-primary/30 bg-cream px-4 py-3 text-xs font-semibold text-ink-soft">
                  {fullChildAddress || 'Mengikuti alamat calon siswa pada Langkah 1'}
                </p>
              ) : (
                <textarea
                  id="alamat-ortu"
                  name="alamatOrtu"
                  rows={2}
                  required
                  autoComplete="street-address"
                  value={form.alamatOrtu}
                  onChange={set('alamatOrtu')}
                  placeholder="Alamat jalan, RT/RW, desa/kelurahan, kecamatan, kabupaten/kota, provinsi"
                  className={inputCls('alamatOrtu')}
                  {...fieldAria('alamatOrtu')}
                />
              )}
              {renderFieldError('alamatOrtu')}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="catatan-medis" className={labelCls}>Alergi / Catatan Kesehatan Anak (Opsional)</label>
              <input
                id="catatan-medis"
                name="catatanMedis"
                type="text"
                value={form.catatanMedis}
                onChange={set('catatanMedis')}
                placeholder="Contoh: alergi susu sapi, obat tertentu, atau kebutuhan pendampingan"
                className={inputCls('catatanMedis')}
              />
            </div>

            <fieldset className="sm:col-span-2 rounded-2xl border border-primary/25 bg-softgreen/50 p-4 space-y-2.5">
              <legend className="px-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
                Notifikasi Hasil Penetapan PPDB (Opsional)
              </legend>
              <p className="text-xs text-ink-soft">
                Pilih kanal pemberitahuan saat hasil seleksi dan penetapan diterbitkan. Website tetap menjadi rujukan utama untuk surat penetapan resmi.
              </p>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/35 bg-white px-3.5 py-2 text-xs font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={notifWhatsapp}
                    onChange={(e) => setNotifWhatsapp(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Kirim info ke WhatsApp</span>
                </label>
                <label
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/35 bg-white px-3.5 py-2 text-xs font-bold ${
                    form.email.trim() ? 'text-ink' : 'text-ink-soft opacity-65'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!form.email.trim()}
                    checked={Boolean(form.email.trim()) && notifEmail}
                    onChange={(e) => setNotifEmail(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Kirim info ke Email {form.email.trim() ? '' : '(isi email di atas dulu)'}</span>
                </label>
              </div>
            </fieldset>
          </div>

          {renderCustomFieldsSection('Informasi Tambahan Orang Tua / Wali', parentCustomFields)}
          {renderCustomFieldsSection(`Informasi Tambahan PPDB ${ppdbOperational.academicYear ?? ''}`, extraCustomFields)}

          <fieldset className="rounded-2xl border border-primary/20 bg-cream p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider text-primary">
              Berkas Pendaftaran (
              {requiredDocumentFields.filter((doc) => Boolean(documents[doc.code])).length}/
              {requiredDocumentFields.length} Wajib)
            </legend>
            {activeDocumentFields.length === 0 ? (
              <p className="text-xs leading-relaxed text-ink-soft">
                Tidak ada unggahan berkas persyaratan yang diwajibkan oleh panitia pada konfigurasi periode ini. Anda dapat langsung melanjutkan ke konfirmasi pendaftaran.
              </p>
            ) : (
              <>
                <p className="mb-4 text-xs leading-relaxed text-ink-soft">
                  Unggah berkas sesuai ketentuan di bawah dalam format PDF, JPG, PNG, atau WebP (maksimal 5 MB per berkas).
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeDocumentFields.map((doc) => {
                    const docInputId = `doc-${doc.code}`
                    const isRequired = doc.isRequired !== false
                    return (
                      <div
                        key={doc.code}
                        className={`rounded-2xl border-2 bg-white p-4 transition-colors ${
                          errors[doc.code] ? 'border-warmred-dark bg-softred/30' : 'border-primary/35 hover:border-primary/70'
                        }`}
                      >
                        <label htmlFor={docInputId} className="flex items-center gap-2 text-sm font-bold text-primary">
                          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {doc.name} ({isRequired ? 'Wajib' : 'Opsional'})
                          </span>
                        </label>
                        {doc.description && (
                          <span className="mt-1 block text-xs text-ink-soft">{doc.description}</span>
                        )}
                        <input
                          id={docInputId}
                          name={docInputId}
                          data-field-key={doc.code}
                          type="file"
                          required={isRequired}
                          accept="application/pdf,image/jpeg,image/png,image/webp"
                          onChange={selectDocument(doc.code)}
                          className="mt-3 block min-h-11 w-full text-xs text-ink-soft file:mr-3 file:min-h-10 file:rounded-full file:border file:border-primary/30 file:bg-softgreen file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-primary"
                          {...fieldAria(doc.code, docInputId)}
                        />
                        {documents[doc.code] && (
                          <span className="mt-2 block truncate text-xs font-semibold text-primary">
                            Terpilih: {documents[doc.code]?.name}
                          </span>
                        )}
                        {renderFieldError(doc.code, docInputId)}
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </fieldset>

          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <Button type="button" variant="ghost" size="lg" onClick={() => goToStep(1)}>
              Kembali
            </Button>
            <Button type="button" variant="primary" size="lg" onClick={handleNext} className="gap-2">
              <span>Lanjut ke Konfirmasi</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 3: Jalur & Konfirmasi ===== */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <FileCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-extrabold text-primary outline-none">
                Langkah 3: Konfirmasi Pendaftaran
              </h2>
              <p className="text-xs text-ink-soft">Periksa kembali ringkasan data calon siswa sebelum mengirim formulir</p>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/25 bg-softgreen/50 p-5">
            <p className="font-heading text-sm font-extrabold text-primary">Jalur Pendaftaran Reguler</p>
            <p className="mt-1 text-xs text-ink-soft">
              Pendaftaran peserta didik baru dengan skema pembayaran transparan dan opsi cicilan uang pangkal hingga 3 kali.
            </p>
          </div>

          <div className="rounded-2xl border border-primary/20 bg-cream p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary">Ringkasan Pendaftaran</h3>
            <dl className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-soft">Calon Siswa:</dt>
                <dd className="font-bold text-ink">{form.nama} ({form.jenisKelamin})</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Tempat, Tanggal Lahir:</dt>
                <dd className="font-bold text-ink">{form.tempatLahir || '-'}, {form.tanggalLahir || '-'}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Jenjang Pilihan:</dt>
                <dd className="font-bold text-primary">{selectedProgramName}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">No. WhatsApp:</dt>
                <dd className="font-bold text-ink">{form.whatsapp}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-soft">Alamat &amp; Wilayah Domisili Siswa:</dt>
                <dd className="font-bold text-ink">{fullChildAddress || '-'}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Pekerjaan Orang Tua:</dt>
                <dd className="font-bold text-ink">
                  {[
                    form.pekerjaanAyah ? `Ayah: ${form.pekerjaanAyah}` : '',
                    form.pekerjaanIbu ? `Ibu: ${form.pekerjaanIbu}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft">Pendapatan / Bulan:</dt>
                <dd className="font-bold text-primary">{form.pendapatanBulanan || '-'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-soft">Kelengkapan Berkas Persyaratan:</dt>
                <dd className="font-bold text-primary">
                  {Object.values(documents).filter(Boolean).length}/{activeDocumentFields.length} Berkas Siap Diunggah
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center gap-2 text-xs text-ink-soft">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Data ananda terlindungi dan hanya digunakan untuk keperluan pendaftaran resmi yayasan.</span>
          </div>

          <div className="flex flex-wrap justify-between gap-3 pt-4">
            <Button type="button" variant="ghost" size="lg" onClick={() => goToStep(2)}>
              Kembali
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="shadow-lift disabled:opacity-60"
              disabled={isSubmitting}
            >
              {isSubmitting ? (submitProgress || 'Menyimpan Pendaftaran...') : 'Kirim Formulir Pendaftaran'}
            </Button>
          </div>
          {submitError && (
            <p role="alert" className="flex items-start gap-2 rounded-2xl border border-warmred-dark/40 bg-softred/50 px-4 py-3 text-sm font-semibold text-warmred-dark">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          )}
        </div>
      )}
    </form>
  )
}
