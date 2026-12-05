import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, CalendarDays, CheckCircle2, FileWarning, SearchCheck, Upload } from 'lucide-react'
import {
  lookupPpdbStatus,
  reuploadPpdbDocument,
  type PpdbDocumentType,
  type PpdbLookupResult,
} from '../lib/ppdbApi'

const DEFAULT_DOCUMENT_TYPES: Array<{ code: PpdbDocumentType; name: string; isRequired: boolean }> = [
  { code: 'KARTU_KELUARGA', name: 'Kartu Keluarga (KK)', isRequired: true },
  { code: 'AKTA_KELAHIRAN', name: 'Akta Kelahiran Anak', isRequired: true },
  { code: 'KTP_WALI', name: 'KTP Orang Tua / Wali', isRequired: false },
  { code: 'PAS_FOTO', name: 'Pas Foto Calon Siswa', isRequired: false },
  { code: 'RIWAYAT_KESEHATAN', name: 'Riwayat Kesehatan / Imunisasi', isRequired: false },
]

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
const FINALIZED_STATUSES = new Set(['ACCEPTED', 'COMPLETED', 'REJECTED'])

function statusBadgeStyle(dbStatus?: string): string {
  switch (dbStatus) {
    case 'ACCEPTED':
    case 'COMPLETED':
      return 'bg-[#0F4435] text-white border-[#0F4435]'
    case 'REJECTED':
      return 'bg-[#93000A] text-white border-[#93000A]'
    case 'NEEDS_REVISION':
      return 'bg-[#854D0E] text-white border-[#854D0E]'
    case 'WAITLISTED':
      return 'bg-[#0369A1] text-white border-[#0369A1]'
    default:
      return 'bg-softgreen text-primary border-primary/25'
  }
}

function docStatusBadge(status: string) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[#0F4435] px-2 py-0.5 text-[11px] font-bold text-white">
        <CheckCircle2 className="h-3 w-3" />
        <span>Sah / Terverifikasi</span>
      </span>
    )
  }
  if (status === 'NEEDS_REVISION') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[#93000A] px-2 py-0.5 text-[11px] font-bold text-white">
        <FileWarning className="h-3 w-3" />
        <span>Perlu Revisi</span>
      </span>
    )
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[#93000A] px-2 py-0.5 text-[11px] font-bold text-white">
        <span>Ditolak</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-md border border-primary/25 bg-softgreen px-2 py-0.5 text-[11px] font-bold text-primary">
      Menunggu Pemeriksaan
    </span>
  )
}

export default function PPDBStatus() {
  const [searchParams] = useSearchParams()
  const [number, setNumber] = useState(() => searchParams.get('no')?.trim() || '')
  const [phone, setPhone] = useState(() => searchParams.get('phone')?.trim() || '')
  const [result, setResult] = useState<PpdbLookupResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [uploadingType, setUploadingType] = useState<string>('')
  const [uploadNotice, setUploadNotice] = useState('')
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    const initialNo = searchParams.get('no')?.trim()
    const initialPhone = searchParams.get('phone')?.trim()
    if (!initialNo || !initialPhone) return
    let active = true
    setLoading(true)
    lookupPpdbStatus(initialNo, initialPhone)
      .then((data) => {
        if (active) setResult(data)
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Status belum dapat dimuat.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [searchParams])

  const documentCatalog = useMemo(() => {
    const map = new Map<string, { code: string; name: string; isRequired: boolean }>()
    const source =
      result?.documentTypes && result.documentTypes.length > 0
        ? result.documentTypes
        : DEFAULT_DOCUMENT_TYPES
    for (const item of source) {
      map.set(item.code, { code: item.code, name: item.name, isRequired: Boolean(item.isRequired) })
    }
    for (const doc of result?.documents ?? []) {
      if (!map.has(doc.type)) {
        map.set(doc.type, {
          code: doc.type,
          name: doc.type.replaceAll('_', ' '),
          isRequired: false,
        })
      }
    }
    return Array.from(map.values())
  }, [result])

  const revisedDocuments = useMemo(
    () =>
      (result?.documents ?? []).filter(
        (doc) => doc.status === 'NEEDS_REVISION' || doc.status === 'REJECTED',
      ),
    [result],
  )

  const isFinalized = Boolean(result?.databaseStatus && FINALIZED_STATUSES.has(result.databaseStatus))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setUploadNotice('')
    setUploadError('')
    setResult(null)
    try {
      setResult(await lookupPpdbStatus(number.trim(), phone.trim()))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Status belum dapat dimuat.')
    } finally {
      setLoading(false)
    }
  }

  async function handleReupload(docType: PpdbDocumentType, docLabel: string, file: File | null) {
    if (!file || !result) return
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran berkas maksimal 5 MB.')
      return
    }
    if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
      setUploadError('Format berkas harus PDF, JPG, PNG, atau WebP.')
      return
    }
    setUploadingType(docType)
    setUploadError('')
    setUploadNotice('')
    try {
      await reuploadPpdbDocument({
        applicationNumber: result.applicationNumber,
        phone: phone.trim(),
        documentType: docType,
        file,
      })
      const refreshed = await lookupPpdbStatus(result.applicationNumber, phone.trim())
      setResult(refreshed)
      setUploadNotice(
        `Berkas ${docLabel} berhasil diunggah ulang dan langsung masuk antrean verifikasi admin.`,
      )
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Berkas belum dapat diunggah ulang.')
    } finally {
      setUploadingType('')
    }
  }

  const hasRevisionAlert =
    !isFinalized &&
    (revisedDocuments.length > 0 ||
      Boolean(result?.missingDocuments?.length) ||
      result?.databaseStatus === 'NEEDS_REVISION')

  return (
    <main className="min-h-[75vh] bg-cream/60 px-4 py-12 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link to="/ppdb" className="inline-flex min-h-11 items-center text-sm font-bold text-primary hover:underline">
          ← Kembali ke informasi PPDB
        </Link>
        <section
          className="mt-4 rounded-3xl border border-primary/10 bg-white p-6 shadow-lift sm:p-10"
          aria-labelledby="status-title"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-softgreen text-primary">
            <SearchCheck className="h-6 w-6" />
          </span>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.14em] text-primary/70">
            PPDB TK Islam Al-Mustam
          </p>
          <h1 id="status-title" className="mt-2 font-heading text-3xl font-extrabold text-primary">
            Cek status pendaftaran
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Gunakan nomor registrasi dan nomor WhatsApp wali yang didaftarkan pada formulir.
          </p>

          <form onSubmit={submit} className="mt-7 grid gap-4">
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">
              Nomor pendaftaran
              <input
                required
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                placeholder="PPDB-MSTM-..."
                className="min-h-12 rounded-2xl border-2 border-primary/20 bg-cream px-4 text-sm font-semibold text-ink focus:border-primary"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft">
              Nomor WhatsApp wali
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="08xxxxxxxxxx"
                className="min-h-12 rounded-2xl border-2 border-primary/20 bg-cream px-4 text-sm font-semibold text-ink focus:border-primary"
              />
            </label>
            <button
              disabled={loading}
              className="min-h-12 rounded-2xl bg-primary px-5 text-sm font-bold text-white shadow-soft cursor-pointer disabled:cursor-wait disabled:opacity-60"
            >
              {loading ? 'Memeriksa status...' : 'Periksa status'}
            </button>
          </form>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-2xl border border-[#93000A]/30 bg-[#FFDAD6] p-4 text-sm font-semibold text-[#93000A]"
            >
              {error}
            </p>
          )}

          {result && (
            <div className="mt-6 space-y-4 rounded-2xl border border-primary/15 bg-cream p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/10 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-mute">
                    {result.applicationNumber}
                  </p>
                  <h2 className="mt-1 font-heading text-xl font-extrabold text-primary">
                    {result.candidateName}
                  </h2>
                  {result.program && (
                    <p className="mt-0.5 text-xs font-semibold text-ink-soft">
                      Jenjang: {result.program} {result.jalur ? `• Jalur ${result.jalur}` : ''}
                      {result.academicYear ? ` • TA ${result.academicYear}` : ''}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${statusBadgeStyle(
                    result.databaseStatus,
                  )}`}
                >
                  {result.status}
                </span>
              </div>

              {(result.className || result.nitkm || result.nisn) && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs sm:text-sm text-emerald-950">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-800" />
                    <span>Penempatan Kelas &amp; Nomor Induk</span>
                  </p>
                  <div className="mt-2 grid gap-1 sm:grid-cols-3">
                    {result.className && (
                      <p>
                        Rombel: <strong>{result.className}</strong>
                      </p>
                    )}
                    {result.nitkm && (
                      <p>
                        No. Induk TK: <strong>{result.nitkm}</strong>
                      </p>
                    )}
                    {result.nisn && (
                      <p>
                        NISN: <strong>{result.nisn}</strong>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {result.interviewScheduledAt && (
                <div className="flex gap-3 rounded-xl border border-primary/15 bg-white p-4 text-sm text-ink-soft">
                  <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="space-y-1">
                    <strong className="block text-ink">
                      {result.generalInterviewScheduledAt
                        ? 'Jadwal Wawancara & Observasi Umum'
                        : 'Jadwal Wawancara & Observasi'}
                    </strong>
                    <span className="block">
                      {new Intl.DateTimeFormat('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        dateStyle: 'full',
                        timeStyle: 'short',
                      }).format(new Date(result.interviewScheduledAt))}
                      {result.interviewLocation ? ` • Lokasi: ${result.interviewLocation}` : ''}
                    </span>
                    {result.generalInterviewNote && (
                      <p className="text-xs text-ink-mute">{result.generalInterviewNote}</p>
                    )}
                  </div>
                </div>
              )}

              {(result.skemaBiaya || result.catatanBiaya) && (
                <div className="rounded-xl border border-primary/15 bg-softgreen/40 p-4 text-xs sm:text-sm text-ink-soft">
                  <strong className="block text-primary">Informasi Skema Biaya Pendidikan:</strong>
                  {result.skemaBiaya && <p className="mt-0.5 font-bold text-ink">{result.skemaBiaya}</p>}
                  {result.catatanBiaya && <p className="mt-0.5 text-xs text-ink-soft">{result.catatanBiaya}</p>}
                </div>
              )}

              {hasRevisionAlert && (
                <div
                  role="alert"
                  className="flex gap-3 rounded-xl border-2 border-[#93000A]/30 bg-[#FFF5F5] p-4 text-sm text-[#5C0A10]"
                >
                  <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-[#93000A]" />
                  <div className="space-y-1.5">
                    <strong className="block text-[#93000A]">
                      Terdapat berkas yang perlu diperbaiki dan diunggah ulang
                    </strong>
                    {revisedDocuments.length > 0 && (
                      <ul className="list-disc pl-5 text-xs sm:text-sm space-y-1">
                        {revisedDocuments.map((doc) => {
                          const meta = documentCatalog.find((d) => d.code === doc.type)
                          return (
                            <li key={doc.id}>
                              <strong>{meta?.name ?? doc.type.replaceAll('_', ' ')}</strong>
                              {doc.note ? `: ${doc.note}` : ' (mohon unggah ulang pindaian yang jelas)'}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    {result.missingDocuments && result.missingDocuments.length > 0 && (
                      <ul className="list-disc pl-5 text-xs sm:text-sm space-y-0.5">
                        {result.missingDocuments.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {result.verificationNote && (
                      <p className="text-xs font-bold text-[#93000A]">
                        Catatan admin verifikator: {result.verificationNote}
                      </p>
                    )}
                    <p className="text-xs text-ink-soft">
                      Silakan pilih berkas pengganti (PDF, JPG, PNG, WebP maks. 5 MB) pada daftar dokumen di bawah ini.
                    </p>
                  </div>
                </div>
              )}

              {result.decisionNote && (
                <p className="rounded-xl border border-primary/10 bg-white p-3.5 text-xs sm:text-sm leading-relaxed text-ink-soft">
                  <strong className="text-ink">Keterangan: </strong>
                  {result.decisionNote}
                </p>
              )}

              {result.notificationPreferences && (
                <div className="flex items-start gap-2.5 rounded-xl border border-primary/10 bg-white px-4 py-3 text-xs text-ink-soft">
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-bold text-ink">
                      Kanal notifikasi aktif:{' '}
                      {[
                        result.notificationPreferences.whatsapp ? 'WhatsApp' : null,
                        result.notificationPreferences.email ? 'Email' : null,
                      ]
                        .filter(Boolean)
                        .join(' & ') || 'Cek mandiri di website'}
                    </p>
                    {result.lastNotification?.sentAt && (
                      <p className="mt-0.5 text-[11px] text-ink-mute">
                        Pemberitahuan terakhir dikirim{' '}
                        {new Intl.DateTimeFormat('id-ID', {
                          timeZone: 'Asia/Jakarta',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(result.lastNotification.sentAt))}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Daftar Berkas & Fitur Unggah Ulang Perbaikan */}
              <div className="rounded-xl border border-primary/15 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Status &amp; Unggah Ulang Berkas Dokumen
                  </h3>
                  <span className="text-[11px] font-semibold text-ink-mute">
                    PDF / JPG / PNG / WebP (Maks. 5 MB)
                  </span>
                </div>

                {uploadNotice && (
                  <p
                    role="status"
                    className="mt-3 flex items-center gap-2 rounded-xl bg-[#0F4435] px-3.5 py-2.5 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{uploadNotice}</span>
                  </p>
                )}
                {uploadError && (
                  <p
                    role="alert"
                    className="mt-3 flex items-center gap-2 rounded-xl bg-[#93000A] px-3.5 py-2.5 text-xs font-bold text-white"
                  >
                    <FileWarning className="h-4 w-4 shrink-0" />
                    <span>{uploadError}</span>
                  </p>
                )}

                <div className="mt-3 divide-y divide-primary/10">
                  {documentCatalog.map((docMeta) => {
                    const existing = result.documents?.find((d) => d.type === docMeta.code)
                    const isUploading = uploadingType === docMeta.code
                    const isNeedsRevision =
                      existing?.status === 'NEEDS_REVISION' || existing?.status === 'REJECTED'
                    const isVerified = existing?.status === 'VERIFIED'
                    const allowUploadForDoc =
                      !isFinalized &&
                      !isVerified &&
                      (isNeedsRevision ||
                        !existing ||
                        result.databaseStatus === 'NEEDS_REVISION' ||
                        result.databaseStatus === 'SUBMITTED')

                    return (
                      <div
                        key={docMeta.code}
                        className={`flex flex-col justify-between gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center ${
                          isNeedsRevision ? 'rounded-xl bg-[#FFF8F6] px-3 my-1.5 border border-[#93000A]/25' : ''
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs sm:text-sm font-bold text-ink">
                              {docMeta.name}
                            </p>
                            {existing ? (
                              docStatusBadge(existing.status)
                            ) : (
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                                Belum Diunggah
                              </span>
                            )}
                          </div>
                          {existing && (
                            <p className="text-[11px] text-ink-mute truncate">
                              Berkas: {existing.fileName}
                            </p>
                          )}
                          {existing?.note && (
                            <p
                              className={`text-xs font-semibold ${
                                isNeedsRevision ? 'text-[#93000A]' : 'text-ink-soft'
                              }`}
                            >
                              Catatan admin: {existing.note}
                            </p>
                          )}
                        </div>

                        {allowUploadForDoc && (
                          <label
                            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                              isNeedsRevision
                                ? 'bg-[#93000A] text-white hover:bg-[#7A0008]'
                                : 'border border-primary/25 bg-softgreen text-primary hover:bg-primary hover:text-white'
                            } ${uploadingType ? 'opacity-60 pointer-events-none' : ''}`}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>
                              {isUploading
                                ? 'Mengunggah...'
                                : isNeedsRevision
                                  ? 'Unggah Ulang Perbaikan'
                                  : existing
                                    ? 'Ganti Berkas'
                                    : 'Unggah Berkas'}
                            </span>
                            <input
                              type="file"
                              disabled={Boolean(uploadingType)}
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null
                                e.target.value = ''
                                void handleReupload(docMeta.code, docMeta.name, file)
                              }}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {result.statusHistory && result.statusHistory.length > 0 && (
                <div className="border-t border-primary/10 pt-4 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Riwayat Proses Pendaftaran
                  </h3>
                  <ol className="space-y-2 border-l-2 border-primary/20 pl-4">
                    {result.statusHistory.map((item) => {
                      const statusMap: Record<string, string> = {
                        SUBMITTED: 'Formulir / Perbaikan Diterima',
                        NEEDS_REVISION: 'Diminta Perbaikan Berkas',
                        UNDER_REVIEW: 'Berkas Lengkap (Siap Wawancara)',
                        INTERVIEW_SCHEDULED: 'Jadwal Wawancara Ditetapkan',
                        INTERVIEW_COMPLETED: 'Wawancara & Observasi Selesai',
                        ACCEPTED: 'Dinyatakan Lulus / Diterima',
                        WAITLISTED: 'Masuk Daftar Tunggu',
                        REJECTED: 'Belum Memenuhi Kuota',
                        COMPLETED: 'Penempatan Rombel Selesai',
                      }
                      const formattedTime = item.createdAt
                        ? new Intl.DateTimeFormat('id-ID', {
                            timeZone: 'Asia/Jakarta',
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }).format(new Date(item.createdAt))
                        : ''
                      return (
                        <li key={item.id} className="relative text-xs">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-cream"
                          />
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-bold text-ink">
                              {statusMap[item.status] ?? item.status}
                            </span>
                            {formattedTime && (
                              <span className="text-[11px] font-mono text-ink-mute">{formattedTime} WIB</span>
                            )}
                          </div>
                          {item.note && (
                            <p className="mt-0.5 text-ink-soft leading-relaxed">{item.note}</p>
                          )}
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
