import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, MessageCircle, ArrowRight, ShieldCheck, User, Users, FileCheck, Upload, Printer, RotateCcw, MapPin, LocateFixed } from 'lucide-react'
import { Button } from '../ui/Buttons'
import { useCMS } from '../../hooks/useCMS'
import { programs as defaultPrograms } from '../../data/programs'
import {
  preflightPpdbRegistration,
  stagePpdbDocument,
  submitPpdbRegistration,
  validateDocumentFileBinary,
  type PpdbDocumentType,
} from '../../lib/ppdbApi'

const DRAFT_STORAGE_KEY = 'mustam_ppdb_draft_v1'

function computeChildAge(dateStr: string): { valid: boolean; years: number; months: number; error?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, years: 0, months: 0, error: 'Tanggal lahir tidak valid' }
  }
  const birth = new Date(`${dateStr}T00:00:00`)
  const now = new Date()
  if (Number.isNaN(birth.getTime()) || birth.getTime() > now.getTime()) {
    return { valid: false, years: 0, months: 0, error: 'Tanggal lahir tidak boleh di masa depan' }
  }
  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 0) {
    years -= 1
    months += 12
  }
  const exactYears = years + months / 12
  if (exactYears < 1 || exactYears > 10) {
    return {
      valid: false,
      years,
      months,
      error: 'Usia calon siswa harus berada pada rentang PAUD/TK (1 sampai 10 tahun)',
    }
  }
  return { valid: true, years, months }
}

type FormState = {
  // Calon siswa & lokasi
  nama: string
  nik: string
  tempatLahir: string
  tanggalLahir: string
  jenisKelamin: string
  alamat: string
  kelurahan: string
  kecamatan: string
  kabupatenKota: string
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
  'Rp 2.500.000 – Rp 4.500.000',
  'Rp 4.500.000 – Rp 7.000.000',
  'Rp 7.000.000 – Rp 10.000.000',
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
  kelurahan: '',
  kecamatan: '',
  kabupatenKota: 'Kabupaten Bekasi',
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

const DEFAULT_DOCUMENT_FIELDS: Array<{
  code: PpdbDocumentType
  name: string
  isRequired: boolean
  description?: string | null
}> = [
  { code: 'KARTU_KELUARGA', name: 'Kartu Keluarga', isRequired: true },
  { code: 'AKTA_KELAHIRAN', name: 'Akta Kelahiran Anak', isRequired: true },
  { code: 'KTP_WALI', name: 'KTP Orang Tua / Wali', isRequired: true },
  { code: 'PAS_FOTO', name: 'Pas Foto Calon Siswa', isRequired: true },
  { code: 'RIWAYAT_KESEHATAN', name: 'Riwayat Kesehatan', isRequired: true },
]

export default function PPDBForm() {
  const { data } = useCMS()
  const site = data.site
  const programs = data.programs.length > 0 ? data.programs : defaultPrograms
  const ppdb = data.pageContent.ppdb
  const activeDocumentFields =
    ppdb.documentTypes && ppdb.documentTypes.length > 0 ? ppdb.documentTypes : DEFAULT_DOCUMENT_FIELDS
  const customFormFields = ppdb.formFields ?? []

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

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as {
          form?: Partial<FormState>
          customValues?: Record<string, string | boolean>
          notifWhatsapp?: boolean
          notifEmail?: boolean
        }
        if (parsed?.form && Object.values(parsed.form).some((v) => typeof v === 'string' && v.trim() !== '')) {
          setForm({ ...empty, ...parsed.form, jalur: 'Reguler' })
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
      const hasAnyValue =
        Object.entries(form).some(
          ([k, v]) =>
            k !== 'jenisKelamin' &&
            k !== 'program' &&
            k !== 'jalur' &&
            k !== 'kabupatenKota' &&
            typeof v === 'string' &&
            v.trim() !== '',
        ) ||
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

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY)
    } catch {
      // ignore
    }
    setForm(empty)
    setCustomValues({})
    setDocuments({})
    stagedCacheRef.current = {}
    setErrors({})
    setStep(1)
    setDraftRestored(false)
  }

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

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

  const fullChildAddress = [
    form.alamat.trim(),
    form.kelurahan.trim() ? `Kel./Desa ${form.kelurahan.trim()}` : '',
    form.kecamatan.trim() ? `Kec. ${form.kecamatan.trim()}` : '',
    form.kabupatenKota.trim(),
  ]
    .filter(Boolean)
    .join(', ')

  const validateStep1 = () => {
    const errs: Record<string, string> = {}
    if (!form.nama.trim()) errs.nama = 'Nama lengkap anak wajib diisi'
    if (!/^\d{16}$/.test(form.nik)) errs.nik = 'NIK anak wajib terdiri dari 16 digit'
    if (!form.tanggalLahir) {
      errs.tanggalLahir = 'Tanggal lahir wajib diisi'
    } else {
      const ageCheck = computeChildAge(form.tanggalLahir)
      if (!ageCheck.valid && ageCheck.error) {
        errs.tanggalLahir = ageCheck.error
      }
    }
    if (!form.alamat.trim()) errs.alamat = 'Alamat tempat tinggal calon siswa wajib diisi'
    if (!form.kelurahan.trim()) errs.kelurahan = 'Desa / Kelurahan wajib diisi'
    if (!form.kecamatan.trim()) errs.kecamatan = 'Kecamatan wajib diisi'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateStep2 = () => {
    const errs: Record<string, string> = {}
    if (!form.namaAyah.trim() && !form.namaIbu.trim()) {
      errs.namaAyah = 'Nama orang tua/wali wajib diisi'
    }
    if (!form.pekerjaanAyah.trim() && !form.pekerjaanIbu.trim()) {
      errs.pekerjaanAyah = 'Pekerjaan ayah/wali atau ibu wajib diisi'
    }
    if (!form.pendapatanBulanan.trim()) {
      errs.pendapatanBulanan = 'Pendapatan per bulan wajib dipilih untuk pertimbangan penyesuaian biaya'
    }
    if (!form.whatsapp.trim()) {
      errs.whatsapp = 'Nomor WhatsApp aktif wajib diisi'
    } else if (form.whatsapp.replace(/\D/g, '').length < 9) {
      errs.whatsapp = 'Nomor WhatsApp tidak valid'
    }
    if (!/^\d{16}$/.test(form.noKk)) errs.noKk = 'Nomor KK wajib terdiri dari 16 digit'
    if (form.nikAyah && !/^\d{16}$/.test(form.nikAyah)) errs.nikAyah = 'NIK ayah harus 16 digit'
    if (form.nikIbu && !/^\d{16}$/.test(form.nikIbu)) errs.nikIbu = 'NIK ibu harus 16 digit'
    const resolvedOrtuAddr = sameAddressAsChild ? fullChildAddress : form.alamatOrtu.trim()
    if (!resolvedOrtuAddr) errs.alamatOrtu = 'Alamat domisili wajib diisi'
    for (const field of customFormFields) {
      if (field.isRequired) {
        const val = customValues[field.code]
        if (field.fieldType === 'checkbox' ? val !== true : !String(val ?? '').trim()) {
          errs[`custom_${field.code}`] = `${field.label} wajib diisi`
        }
      }
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateDocuments = () => {
    const errs: Record<string, string> = {}
    for (const doc of activeDocumentFields) {
      if (!documents[doc.code]) {
        errs[doc.code] = `${doc.name} wajib diunggah`
      }
    }
    setErrors((prev) => ({ ...prev, ...errs }))
    return Object.keys(errs).length === 0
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
    setErrors((current) => {
      const next = { ...current }
      delete next[code]
      return next
    })
  }

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2)
      window.scrollTo({ top: 320, behavior: 'smooth' })
    } else if (step === 2 && validateStep2() && validateDocuments()) {
      setStep(3)
      window.scrollTo({ top: 320, behavior: 'smooth' })
    }
  }

  const selectedProgramName = programs.find((p) => p.slug === form.program)?.name ?? form.program

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting || !validateStep1() || !validateStep2() || !validateDocuments()) return

    setIsSubmitting(true)
    setSubmitProgress('Memeriksa kelengkapan data...')
    setSubmitError(null)
    try {
      const resolvedGuardianAddress = sameAddressAsChild ? fullChildAddress : form.alamatOrtu.trim()
      const basePayload = {
        name: form.nama,
        nik: form.nik,
        birthPlace: form.tempatLahir,
        birthDate: form.tanggalLahir,
        gender: form.jenisKelamin,
        address: fullChildAddress || resolvedGuardianAddress,
        kelurahan: form.kelurahan.trim(),
        kecamatan: form.kecamatan.trim(),
        kabupatenKota: form.kabupatenKota.trim() || 'Kabupaten Bekasi',
        latitude: form.latitude,
        longitude: form.longitude,
        locationMapsUrl: form.lokasiMapsUrl.trim() || undefined,
        previousSchool: form.asalSekolah,
        program: selectedProgramName,
        track: form.jalur,
        parentFather: form.namaAyah,
        parentMother: form.namaIbu,
        fatherNik: form.nikAyah,
        motherNik: form.nikIbu,
        fatherOccupation: form.pekerjaanAyah.trim(),
        motherOccupation: form.pekerjaanIbu.trim(),
        monthlyIncome: form.pendapatanBulanan,
        familyCardNumber: form.noKk,
        medicalNotes: form.catatanMedis,
        whatsapp: form.whatsapp,
        email: form.email,
        guardianAddress: resolvedGuardianAddress,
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
        if (!file) {
          throw new Error(`Berkas ${field.name} wajib diunggah lengkap (${i}/${totalDocs}).`)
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

  if (!ppdb.registrationOpen) {
    return (
      <div className="rounded-3xl border border-primary/10 bg-white p-8 text-center shadow-soft sm:p-12">
        <h2 className="font-heading text-2xl font-extrabold text-primary">Pendaftaran belum dibuka</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-soft">{ppdb.notice}</p>
        <a
          href={`https://wa.me/${site.contact.whatsapp}`}
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-bold text-white"
        >
          Hubungi admin PPDB
        </a>
      </div>
    )
  }

  // Hasil pendaftaran sukses
  if (regNo) {
    const waText = `Assalamualaikum Admin PPDB TK Islam Al-Mustam,\n\nSaya telah mengisi formulir pendaftaran online:\n- Nomor Registrasi: ${regNo}\n- Nama Calon Siswa: ${form.nama}\n- Pilihan Jenjang: ${selectedProgramName}\n- Jalur: ${form.jalur}\n- Nama Orang Tua: ${form.namaAyah || form.namaIbu}\n- No. WhatsApp: ${form.whatsapp}\n\nMohon informasi verifikasi berkas dan jadwal observasi selanjutnya. Terima kasih.`

    const waUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(waText)}`

    return (
      <div id="daftar-top" className="flex flex-col items-center gap-6 rounded-3xl border border-primary/10 bg-white p-8 text-center shadow-lift sm:p-12">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-softgreen shadow-soft">
          <Check className="h-10 w-10 text-primary" strokeWidth={3} />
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

        {/* Nomor Pendaftaran Box */}
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-gold/40 bg-softyellow px-5 py-4">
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
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-primary shadow-soft transition-colors hover:bg-softgreen"
            aria-label="Salin nomor pendaftaran"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Tersalin' : 'Salin'}</span>
          </button>
        </div>

        {/* Action WhatsApp, Cetak & Cek Status */}
        <div className="flex w-full max-w-md flex-col gap-3 print:hidden">
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-lift transition-all duration-300 hover:bg-primary-light"
          >
            <MessageCircle className="h-5 w-5 text-gold" />
            <span>Kirim Format ke WhatsApp Admin PPDB</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-primary/25 bg-white px-5 text-xs font-bold text-primary hover:bg-softgreen transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak / Simpan PDF Bukti Pendaftaran</span>
          </button>
          <Link
            to={`/ppdb/status?no=${encodeURIComponent(regNo)}&phone=${encodeURIComponent(form.whatsapp)}`}
            className="flex min-h-11 items-center justify-center rounded-2xl border border-primary/20 bg-softgreen px-5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            Pantau Status Verifikasi &amp; Jadwal Wawancara
          </Link>
        </div>

        <div className="border-t border-primary/5 pt-4 print:hidden">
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

  const inputCls = (key: string) =>
    `min-h-11 w-full rounded-2xl border-2 bg-cream px-4 py-3 text-sm font-medium text-ink transition-colors focus:border-primary ${
      errors[key] ? 'border-warmred bg-softred/30' : 'border-primary/10 hover:border-primary/30'
    }`

  const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink-soft'

  return (
    <form id="daftar-top" onSubmit={submit} className="rounded-3xl border border-primary/10 bg-white p-6 shadow-lift sm:p-10" noValidate>
      {draftRestored && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-softgreen/70 px-4 py-3 text-xs font-semibold text-primary"
        >
          <span>Draf isian sebelumnya dipulihkan otomatis. Berkas lampiran tetap perlu dipilih ulang.</span>
          <button
            type="button"
            onClick={clearDraft}
            className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-primary/25 bg-white px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Draf</span>
          </button>
        </div>
      )}
      {/* Progress Steps Header */}
      <div className="mb-8 flex items-center justify-between border-b border-primary/10 pb-6">
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 1 ? 'bg-primary text-white' : 'bg-cream text-ink-mute'}`}>
            1
          </span>
          <span className="hidden text-xs font-extrabold text-primary sm:inline">Data Siswa</span>
        </div>
        <div className={`h-1 flex-1 mx-3 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-cream'}`} />
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 2 ? 'bg-primary text-white' : 'bg-cream text-ink-mute'}`}>
            2
          </span>
          <span className="hidden text-xs font-extrabold text-primary sm:inline">Orang Tua &amp; Berkas</span>
        </div>
        <div className={`h-1 flex-1 mx-3 rounded-full ${step >= 3 ? 'bg-primary' : 'bg-cream'}`} />
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${step >= 3 ? 'bg-primary text-white' : 'bg-cream text-ink-mute'}`}>
            3
          </span>
          <span className="hidden text-xs font-extrabold text-primary sm:inline">Konfirmasi Data</span>
        </div>
      </div>

      {/* ===== STEP 1: Data Calon Siswa ===== */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-extrabold text-primary">Langkah 1: Identitas Calon Siswa</h2>
              <p className="text-xs text-ink-mute">Masukkan data ananda sesuai akta kelahiran</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="nama" className={labelCls}>Nama Lengkap Anak *</label>
              <input id="nama" type="text" autoComplete="name" value={form.nama} onChange={set('nama')} placeholder="Contoh: Muhammad Rayhan Al-Fatih" className={inputCls('nama')} />
              {errors.nama && <p className="mt-1 text-xs font-semibold text-warmred">{errors.nama}</p>}
            </div>

            <div>
              <label htmlFor="nik" className={labelCls}>NIK Anak *</label>
              <input id="nik" type="text" inputMode="numeric" maxLength={16} value={form.nik} onChange={set('nik')} placeholder="16 digit sesuai Kartu Keluarga" className={inputCls('nik')} />
              {errors.nik && <p className="mt-1 text-xs font-semibold text-warmred">{errors.nik}</p>}
            </div>

            <div>
              <label htmlFor="tempat-lahir" className={labelCls}>Tempat Lahir</label>
              <input id="tempat-lahir" type="text" value={form.tempatLahir} onChange={set('tempatLahir')} placeholder="Kota kelahiran" className={inputCls('tempatLahir')} />
            </div>

            <div>
              <label htmlFor="tanggal-lahir" className={labelCls}>Tanggal Lahir *</label>
              <input id="tanggal-lahir" type="date" autoComplete="bday" value={form.tanggalLahir} onChange={set('tanggalLahir')} className={inputCls('tanggalLahir')} />
              {errors.tanggalLahir && <p className="mt-1 text-xs font-semibold text-warmred">{errors.tanggalLahir}</p>}
            </div>

            <fieldset className="sm:col-span-1">
              <legend className={labelCls}>Jenis Kelamin *</legend>
              <div className="grid grid-cols-2 gap-3">
                {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                  <label
                    key={g}
                    className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-sm font-bold transition-all ${
                      form.jenisKelamin === g
                        ? 'border-primary bg-softgreen text-primary'
                        : 'border-primary/10 bg-cream text-ink-soft hover:border-primary/30'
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
                      className={`flex min-h-12 cursor-pointer items-start gap-2.5 rounded-2xl border-2 p-3 text-left transition-all ${
                        active
                          ? 'border-primary bg-softgreen text-primary'
                          : 'border-primary/10 bg-cream text-ink-soft hover:border-primary/30'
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
                        <span className="block text-xs text-ink-mute">{p.age}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div className="sm:col-span-2">
              <label htmlFor="asal-sekolah" className={labelCls}>Asal Daycare / PAUD Sebelumnya (Bila Ada)</label>
              <input id="asal-sekolah" type="text" value={form.asalSekolah} onChange={set('asalSekolah')} placeholder="Kosongkan jika belum pernah sekolah" className={inputCls('asalSekolah')} />
            </div>

            {/* Lokasi Tempat Tinggal Calon Siswa/i */}
            <div className="sm:col-span-2 rounded-2xl border border-primary/15 bg-cream/70 p-4 sm:p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h3 className="font-heading text-sm font-extrabold text-primary">
                    Lokasi Tempat Tinggal Calon Siswa/i
                  </h3>
                  <p className="text-xs text-ink-soft">
                    Isi alamat lengkap beserta wilayah domisili dan titik peta rumah untuk pemetaan jarak ke sekolah.
                  </p>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="alamat-siswa" className={labelCls}>Alamat Jalan / RT RW / Nomor Rumah *</label>
                  <textarea
                    id="alamat-siswa"
                    rows={2}
                    value={form.alamat}
                    onChange={set('alamat')}
                    placeholder="Contoh: Jl. Melati Blok C2 No. 14 RT 003 / RW 005, Perum Griya Setu"
                    className={inputCls('alamat')}
                  />
                  {errors.alamat && <p className="mt-1 text-xs font-semibold text-warmred">{errors.alamat}</p>}
                </div>

                <div>
                  <label htmlFor="kelurahan-siswa" className={labelCls}>Desa / Kelurahan *</label>
                  <input
                    id="kelurahan-siswa"
                    type="text"
                    value={form.kelurahan}
                    onChange={set('kelurahan')}
                    placeholder="Contoh: Cijengkol"
                    className={inputCls('kelurahan')}
                  />
                  {errors.kelurahan && <p className="mt-1 text-xs font-semibold text-warmred">{errors.kelurahan}</p>}
                </div>

                <div>
                  <label htmlFor="kecamatan-siswa" className={labelCls}>Kecamatan *</label>
                  <input
                    id="kecamatan-siswa"
                    type="text"
                    value={form.kecamatan}
                    onChange={set('kecamatan')}
                    placeholder="Contoh: Setu"
                    className={inputCls('kecamatan')}
                  />
                  {errors.kecamatan && <p className="mt-1 text-xs font-semibold text-warmred">{errors.kecamatan}</p>}
                </div>

                <div>
                  <label htmlFor="kabupaten-siswa" className={labelCls}>Kabupaten / Kota</label>
                  <input
                    id="kabupaten-siswa"
                    type="text"
                    value={form.kabupatenKota}
                    onChange={set('kabupatenKota')}
                    placeholder="Kabupaten Bekasi"
                    className={inputCls('kabupatenKota')}
                  />
                </div>

                <div>
                  <label htmlFor="lokasi-maps" className={labelCls}>Titik Peta / Tautan Google Maps (Opsional)</label>
                  <input
                    id="lokasi-maps"
                    type="text"
                    value={form.lokasiMapsUrl}
                    onChange={handleLocationUrlChange}
                    placeholder="Klik tombol GPS atau tempel link Google Maps"
                    className={inputCls('lokasiMapsUrl')}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={locatingGps}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-primary/25 bg-white px-4 py-2 text-xs font-extrabold text-primary shadow-xs hover:bg-primary hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  <LocateFixed className="h-4 w-4" />
                  <span>{locatingGps ? 'Mendeteksi Titik GPS...' : 'Ambil Titik Lokasi Saya Saat Ini (GPS)'}</span>
                </button>
                {form.latitude !== null && form.longitude !== null && (
                  <span className="rounded-lg bg-softgreen px-3 py-1.5 font-mono text-xs font-bold text-primary">
                    Koordinat: {form.latitude}, {form.longitude}
                  </span>
                )}
              </div>

              {gpsStatus && (
                <p className="text-xs font-medium text-ink-soft">{gpsStatus}</p>
              )}

              {(form.latitude !== null && form.longitude !== null) || (form.kelurahan.trim() && form.kecamatan.trim()) ? (
                <div className="overflow-hidden rounded-xl border border-primary/15 bg-white">
                  <iframe
                    title="Pratinjau Lokasi Calon Siswa"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      form.latitude !== null && form.longitude !== null
                        ? `${form.latitude},${form.longitude}`
                        : `${form.alamat ? form.alamat + ', ' : ''}${form.kelurahan}, ${form.kecamatan}, ${form.kabupatenKota}`,
                    )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                    className="h-44 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button type="button" variant="primary" size="lg" onClick={handleNext} className="gap-2">
              <span>Lanjut ke Data Orang Tua</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 2: Data Orang Tua & Berkas ===== */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-extrabold text-primary">Langkah 2: Data Orang Tua &amp; Berkas</h2>
              <p className="text-xs text-ink-mute">Kontak aktif untuk koordinasi observasi serta unggah berkas pendaftaran</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nama-ayah" className={labelCls}>Nama Ayah / Wali</label>
              <input id="nama-ayah" type="text" autoComplete="name" value={form.namaAyah} onChange={set('namaAyah')} placeholder="Nama lengkap ayah" className={inputCls('namaAyah')} />
              {errors.namaAyah && <p className="mt-1 text-xs font-semibold text-warmred">{errors.namaAyah}</p>}
            </div>

            <div>
              <label htmlFor="nama-ibu" className={labelCls}>Nama Ibu</label>
              <input id="nama-ibu" type="text" autoComplete="name" value={form.namaIbu} onChange={set('namaIbu')} placeholder="Nama lengkap ibu" className={inputCls('namaIbu')} />
            </div>

            <div>
              <label htmlFor="nik-ayah" className={labelCls}>NIK Ayah / Wali</label>
              <input id="nik-ayah" type="text" inputMode="numeric" maxLength={16} value={form.nikAyah} onChange={set('nikAyah')} placeholder="16 digit" className={inputCls('nikAyah')} />
              {errors.nikAyah && <p className="mt-1 text-xs font-semibold text-warmred">{errors.nikAyah}</p>}
            </div>

            <div>
              <label htmlFor="nik-ibu" className={labelCls}>NIK Ibu</label>
              <input id="nik-ibu" type="text" inputMode="numeric" maxLength={16} value={form.nikIbu} onChange={set('nikIbu')} placeholder="16 digit" className={inputCls('nikIbu')} />
              {errors.nikIbu && <p className="mt-1 text-xs font-semibold text-warmred">{errors.nikIbu}</p>}
            </div>

            {/* Data Pekerjaan & Pendapatan Per Bulan untuk Penyesuaian Biaya */}
            <div className="sm:col-span-2 rounded-2xl border border-primary/15 bg-cream/70 p-4 sm:p-5 space-y-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  Pekerjaan &amp; Pendapatan Orang Tua (Dasar Penyesuaian Biaya)
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Data ini dijaga kerahasiaannya dan digunakan oleh pihak sekolah sebagai dasar pertimbangan penyesuaian skema biaya pendidikan.
                </p>
              </div>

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
                    type="text"
                    list="daftar-pekerjaan-ortu"
                    value={form.pekerjaanAyah}
                    onChange={set('pekerjaanAyah')}
                    placeholder="Pilih atau ketik pekerjaan ayah/wali"
                    className={inputCls('pekerjaanAyah')}
                  />
                  {errors.pekerjaanAyah && <p className="mt-1 text-xs font-semibold text-warmred">{errors.pekerjaanAyah}</p>}
                </div>

                <div>
                  <label htmlFor="pekerjaan-ibu" className={labelCls}>Pekerjaan Ibu</label>
                  <input
                    id="pekerjaan-ibu"
                    type="text"
                    list="daftar-pekerjaan-ortu"
                    value={form.pekerjaanIbu}
                    onChange={set('pekerjaanIbu')}
                    placeholder="Pilih atau ketik pekerjaan ibu"
                    className={inputCls('pekerjaanIbu')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pendapatan-bulanan" className={labelCls}>Pendapatan Gabungan Orang Tua per Bulan *</label>
                  <select
                    id="pendapatan-bulanan"
                    value={form.pendapatanBulanan}
                    onChange={set('pendapatanBulanan')}
                    className={inputCls('pendapatanBulanan')}
                  >
                    <option value="">-- Pilih rentang pendapatan per bulan --</option>
                    {MONTHLY_INCOME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {errors.pendapatanBulanan && (
                    <p className="mt-1 text-xs font-semibold text-warmred">{errors.pendapatanBulanan}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="no-kk" className={labelCls}>Nomor Kartu Keluarga *</label>
              <input id="no-kk" type="text" inputMode="numeric" maxLength={16} value={form.noKk} onChange={set('noKk')} placeholder="16 digit nomor KK" className={inputCls('noKk')} />
              {errors.noKk && <p className="mt-1 text-xs font-semibold text-warmred">{errors.noKk}</p>}
            </div>

            <div>
              <label htmlFor="wa-ortu" className={labelCls}>Nomor WhatsApp Aktif *</label>
              <input id="wa-ortu" type="tel" autoComplete="tel" value={form.whatsapp} onChange={set('whatsapp')} placeholder="08xxxxxxxxxx" className={inputCls('whatsapp')} />
              {errors.whatsapp && <p className="mt-1 text-xs font-semibold text-warmred">{errors.whatsapp}</p>}
            </div>

            <div>
              <label htmlFor="email-ortu" className={labelCls}>Alamat Email (Opsional)</label>
              <input id="email-ortu" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="email@contoh.com" className={inputCls('email')} />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="alamat-ortu" className="text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Alamat Domisili Orang Tua *
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAddressAsChild}
                    onChange={(e) => setSameAddressAsChild(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Sama dengan alamat lokasi calon siswa</span>
                </label>
              </div>
              {sameAddressAsChild ? (
                <p className="rounded-2xl border border-primary/15 bg-cream px-4 py-3 text-xs font-semibold text-ink-soft">
                  {fullChildAddress || 'Mengikuti alamat calon siswa pada Langkah 1'}
                </p>
              ) : (
                <input
                  id="alamat-ortu"
                  type="text"
                  autoComplete="street-address"
                  value={form.alamatOrtu}
                  onChange={set('alamatOrtu')}
                  placeholder="Alamat jalan, kelurahan, kecamatan"
                  className={inputCls('alamatOrtu')}
                />
              )}
              {errors.alamatOrtu && <p className="mt-1 text-xs font-semibold text-warmred">{errors.alamatOrtu}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="catatan-medis" className={labelCls}>Alergi / Catatan Kesehatan Anak</label>
              <input id="catatan-medis" type="text" value={form.catatanMedis} onChange={set('catatanMedis')} placeholder="Contoh: alergi makanan, obat, atau kebutuhan pendampingan" className={inputCls('catatanMedis')} />
            </div>

            <div className="sm:col-span-2 rounded-2xl border border-primary/15 bg-softgreen/50 p-4 space-y-2.5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  Notifikasi Hasil Penetapan PPDB (Opsional)
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Pilih kanal pemberitahuan saat hasil seleksi dan penetapan diterbitkan. Website tetap menjadi rujukan utama untuk surat penetapan resmi.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-primary/15 bg-white px-3.5 py-2 text-xs font-bold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifWhatsapp}
                    onChange={(e) => setNotifWhatsapp(e.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Kirim info ke WhatsApp</span>
                </label>
                <label
                  className={`inline-flex min-h-10 items-center gap-2 rounded-xl border border-primary/15 bg-white px-3.5 py-2 text-xs font-bold ${
                    form.email.trim() ? 'text-ink cursor-pointer' : 'text-ink-mute opacity-60 cursor-not-allowed'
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
            </div>
          </div>

          {customFormFields.length > 0 && (
            <fieldset className="rounded-2xl border border-primary/10 bg-cream p-5 space-y-4">
              <legend className="px-2 text-xs font-bold uppercase tracking-wider text-primary">
                Informasi Tambahan PPDB {ppdb.academicYear}
              </legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {customFormFields.map((field) => {
                  const errKey = `custom_${field.code}`
                  const val = customValues[field.code]
                  return (
                    <div key={field.code} className={field.fieldType === 'textarea' ? 'sm:col-span-2' : ''}>
                      {field.fieldType === 'checkbox' ? (
                        <label className="flex items-center gap-2.5 rounded-2xl border border-primary/15 bg-white p-3.5 text-sm font-semibold text-ink cursor-pointer">
                          <input
                            type="checkbox"
                            checked={val === true}
                            onChange={(e) =>
                              setCustomValues((prev) => ({ ...prev, [field.code]: e.target.checked }))
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          <span>
                            {field.label}
                            {field.isRequired ? ' *' : ''}
                          </span>
                        </label>
                      ) : (
                        <>
                          <label htmlFor={errKey} className={labelCls}>
                            {field.label}
                            {field.isRequired ? ' *' : ''}
                          </label>
                          {field.fieldType === 'select' ? (
                            <select
                              id={errKey}
                              value={String(val ?? '')}
                              onChange={(e) =>
                                setCustomValues((prev) => ({ ...prev, [field.code]: e.target.value }))
                              }
                              className={inputCls(errKey)}
                            >
                              <option value="">-- Pilih --</option>
                              {(field.options ?? []).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.fieldType === 'textarea' ? (
                            <textarea
                              id={errKey}
                              rows={3}
                              value={String(val ?? '')}
                              onChange={(e) =>
                                setCustomValues((prev) => ({ ...prev, [field.code]: e.target.value }))
                              }
                              placeholder={field.placeholder || ''}
                              className={inputCls(errKey)}
                            />
                          ) : (
                            <input
                              id={errKey}
                              type={field.fieldType === 'number' ? 'number' : field.fieldType === 'date' ? 'date' : 'text'}
                              value={String(val ?? '')}
                              onChange={(e) =>
                                setCustomValues((prev) => ({ ...prev, [field.code]: e.target.value }))
                              }
                              placeholder={field.placeholder || ''}
                              className={inputCls(errKey)}
                            />
                          )}
                        </>
                      )}
                      {errors[errKey] && (
                        <span className="mt-1 block text-xs font-semibold text-warmred">{errors[errKey]}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          )}

          <fieldset className="rounded-2xl border border-primary/10 bg-cream p-5">
            <legend className="px-2 text-xs font-bold uppercase tracking-wider text-primary">
              Berkas Pendaftaran ({Object.values(documents).filter(Boolean).length}/{activeDocumentFields.length} Wajib)
            </legend>
            <p className="mb-4 text-xs leading-relaxed text-ink-mute">
              Seluruh {activeDocumentFields.length} berkas di bawah ini wajib diunggah lengkap dalam format PDF, JPG, PNG, atau WebP (maksimal 5 MB per berkas).
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {activeDocumentFields.map((doc) => (
                <label
                  key={doc.code}
                  className={`block rounded-2xl border-2 bg-white p-4 transition-colors ${
                    errors[doc.code] ? 'border-warmred' : 'border-primary/10 hover:border-primary/30'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-primary">
                    <Upload className="h-4 w-4 shrink-0" />
                    <span>
                      {doc.name} (Wajib)
                    </span>
                  </span>
                  {doc.description && (
                    <span className="mt-1 block text-[11px] text-ink-mute">{doc.description}</span>
                  )}
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    onChange={selectDocument(doc.code)}
                    className="mt-3 block w-full text-xs text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-softgreen file:px-3 file:py-2 file:text-xs file:font-bold file:text-primary"
                  />
                  {documents[doc.code] && (
                    <span className="mt-2 block truncate text-xs font-semibold text-primary">
                      Terpilih: {documents[doc.code]?.name}
                    </span>
                  )}
                  {errors[doc.code] && (
                    <span className="mt-2 block text-xs font-semibold text-warmred">{errors[doc.code]}</span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="ghost" size="lg" onClick={() => setStep(1)}>
              Kembali
            </Button>
            <Button type="button" variant="primary" size="lg" onClick={handleNext} className="gap-2">
              <span>Lanjut ke Konfirmasi</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ===== STEP 3: Jalur & Konfirmasi ===== */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-softgreen text-primary">
              <FileCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-extrabold text-primary">Langkah 3: Konfirmasi Pendaftaran</h2>
              <p className="text-xs text-ink-mute">Periksa kembali ringkasan data calon siswa sebelum mengirim formulir</p>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/15 bg-softgreen/40 p-5">
            <p className="font-heading text-sm font-extrabold text-primary">Jalur Pendaftaran Reguler</p>
            <p className="mt-1 text-xs text-ink-soft">
              Pendaftaran peserta didik baru dengan skema pembayaran transparan dan opsi cicilan uang pangkal hingga 3 kali.
            </p>
          </div>

          {/* Summary Box */}
          <div className="rounded-2xl border border-primary/10 bg-cream p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary">Ringkasan Pendaftaran</h3>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-mute">Calon Siswa:</dt>
                <dd className="font-bold text-ink">{form.nama} ({form.jenisKelamin})</dd>
              </div>
              <div>
                <dt className="text-ink-mute">Jenjang Pilihan:</dt>
                <dd className="font-bold text-primary">{selectedProgramName}</dd>
              </div>
              <div>
                <dt className="text-ink-mute">No. WhatsApp:</dt>
                <dd className="font-bold text-ink">{form.whatsapp}</dd>
              </div>
              <div>
                <dt className="text-ink-mute">Jalur:</dt>
                <dd className="font-bold text-primary">{form.jalur}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-mute">Lokasi Domisili Siswa:</dt>
                <dd className="font-bold text-ink">{fullChildAddress || '-'}</dd>
              </div>
              <div>
                <dt className="text-ink-mute">Pekerjaan Orang Tua:</dt>
                <dd className="font-bold text-ink">
                  {[
                    form.pekerjaanAyah ? `Ayah: ${form.pekerjaanAyah}` : '',
                    form.pekerjaanIbu ? `Ibu: ${form.pekerjaanIbu}` : '',
                  ]
                    .filter(Boolean)
                    .join(' • ') || '-'}
                </dd>
              </div>
              <div>
                <dt className="text-ink-mute">Pendapatan / Bulan:</dt>
                <dd className="font-bold text-primary">{form.pendapatanBulanan || '-'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-mute">Kelengkapan Berkas Persyaratan:</dt>
                <dd className="font-bold text-primary">
                  {Object.values(documents).filter(Boolean).length}/{activeDocumentFields.length} Berkas Siap Diunggah
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center gap-2 text-xs text-ink-mute">
            <ShieldCheck className="h-4 w-4 text-primary-mint" />
            <span>Data ananda terlindungi dan hanya digunakan untuk keperluan pendaftaran resmi yayasan.</span>
          </div>

          <div className="flex justify-between pt-4">
            <Button type="button" variant="ghost" size="lg" onClick={() => setStep(2)}>
              Kembali
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="shadow-lift disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
            >
              {isSubmitting ? (submitProgress || 'Menyimpan Pendaftaran...') : 'Kirim Formulir Pendaftaran'}
            </Button>
          </div>
          {submitError && (
            <p role="alert" className="rounded-2xl border border-warmred/30 bg-softred/40 px-4 py-3 text-sm font-semibold text-warmred">
              {submitError}
            </p>
          )}
        </div>
      )}
    </form>
  )
}
