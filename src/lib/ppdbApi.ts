export type PpdbRegistrationPayload = {
  name: string
  nik: string
  birthPlace: string
  birthDate: string
  gender: string
  address: string
  rt?: string
  rw?: string
  kelurahan: string
  kecamatan: string
  kabupatenKota: string
  provinsi: string
  kodePos?: string
  latitude?: number | null
  longitude?: number | null
  locationMapsUrl?: string
  previousSchool: string
  program: string
  track: 'Reguler' | 'Beasiswa Yatim & Dhuafa'
  parentFather: string
  parentMother: string
  fatherNik: string
  motherNik: string
  fatherOccupation: string
  motherOccupation: string
  monthlyIncome: string
  familyCardNumber: string
  medicalNotes: string
  whatsapp: string
  email: string
  guardianAddress: string
  waveId?: string
  customFields?: Record<string, string | boolean>
  notificationPreferences?: {
    whatsapp: boolean
    email: boolean
  }
  stagedDocuments?: string[]
}

export type PpdbDocumentType = string

export type PpdbDocumentStatus = {
  id: string
  type: PpdbDocumentType | string
  fileName: string
  status: 'PENDING' | 'VERIFIED' | 'NEEDS_REVISION' | 'REJECTED' | string
  note?: string | null
}

export type PpdbLookupResult = {
  id?: string
  applicationNumber: string
  candidateName: string
  program?: string | null
  academicYear?: string | null
  jalur?: string | null
  nisn?: string | null
  nitkm?: string | null
  status: string
  databaseStatus?: string
  verificationNote?: string | null
  missingDocuments?: string[]
  decisionNote?: string | null
  className?: string | null
  interviewScheduledAt?: string | null
  interviewLocation?: string | null
  generalInterviewScheduledAt?: string | null
  generalInterviewLocation?: string | null
  generalInterviewNote?: string | null
  skemaBiaya?: string | null
  catatanBiaya?: string | null
  documents?: PpdbDocumentStatus[]
  documentTypes?: Array<{
    code: string
    name: string
    isRequired: boolean
    description?: string | null
  }>
  statusHistory?: Array<{
    id: string
    previousStatus?: string | null
    status: string
    note?: string | null
    createdAt: string
  }>
  notificationPreferences?: {
    whatsapp: boolean
    email: boolean
  }
  lastNotification?: {
    sentAt?: string
    channels?: string[]
  } | null
  updatedAt?: string
}

export type PpdbMetaAgeRule = {
  id: string
  periodId: string
  educationLevelId: string
  levelCode: string
  levelName: string
  minAgeMonths: number
  maxAgeMonths: number
}

export type PpdbMetaWave = {
  id: string
  periodId?: string
  code?: string
  name: string
  period: string
  startDate?: string | null
  endDate?: string | null
  capacity?: number | null
  quota?: string
  status: 'OPEN' | 'CLOSED' | 'UPCOMING' | 'DRAFT' | string
  description?: string
  sortOrder?: number
  registeredCount?: number
  acceptedCount?: number
  remainingQuota?: number | null
  isWithinDateWib?: boolean
}

export type PpdbMetaFee = {
  id: string
  periodId: string
  educationLevelId: string | null
  educationLevelCode: string
  educationLevelName: string
  code: string
  name: string
  track: string | null
  amount: number
  frequency: 'ONCE' | 'MONTHLY' | 'ANNUAL' | 'INSTALLMENT' | string
  billingNote: string | null
  sortOrder: number
}

export type PpdbMetaFormField = {
  id: string
  periodId?: string | null
  code: string
  label: string
  fieldType: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox'
  placeholder?: string | null
  options?: string[]
  isRequired: boolean
  section?: string
  sortOrder?: number
}

export type PpdbMeta = {
  registrationStatus?: {
    isOpen: boolean
    reasonCode: string
    activePeriodId: string | null
    ageCutoffDate: string | null
    serverTimeWib?: string
  }
  activePeriod?: {
    id: string
    name: string
    academicYear: string
    startDate: string
    endDate: string
    ageCutoffDate: string | null
    status: string
    generalInterviewScheduledAt?: string | null
    generalInterviewLocation?: string | null
    generalInterviewNote?: string | null
  } | null
  periods: Array<{
    id: string
    name: string
    registrationStart: string
    registrationEnd: string
    ageCutoffDate?: string | null
    status: string
    academicYear: string
    generalInterviewScheduledAt?: string | null
    generalInterviewLocation?: string | null
    generalInterviewNote?: string | null
  }>
  ageRules?: PpdbMetaAgeRule[]
  waves?: PpdbMetaWave[]
  fees?: PpdbMetaFee[]
  classes: Array<{
    id: string
    className: string
    classLevel: string | null
    capacity: number | null
    levelCode: string | null
    levelName: string | null
    enrolledCount: number
  }>
  documentTypes: Array<{
    id?: string
    code: string
    name: string
    isRequired: boolean
    description: string | null
    sortOrder?: number
  }>
  formFields?: PpdbMetaFormField[]
}

type PpdbRegistrationResult = {
  id?: string
  applicationNumber: string
  submittedAt?: string
  duplicate?: boolean
}

function getApiUrl() {
  const baseUrl = import.meta.env.VITE_PPDB_API_URL?.trim().replace(/\/$/, '')
  if (!baseUrl) {
    throw new Error('Layanan pendaftaran belum dikonfigurasi. Silakan hubungi admin PPDB.')
  }
  return baseUrl
}

export async function fetchPpdbMeta(): Promise<PpdbMeta | null> {
  const baseUrl = import.meta.env.VITE_PPDB_API_URL?.trim().replace(/\/$/, '')
  if (!baseUrl) return null
  const response = await fetch(`${baseUrl}/ppdb/meta`, { cache: 'no-store' })
  if (!response.ok) return null
  return (await response.json()) as PpdbMeta
}

export async function fetchPpdbMetaResult(): Promise<
  { ok: true; meta: PpdbMeta } | { ok: false; error: string }
> {
  const baseUrl = import.meta.env.VITE_PPDB_API_URL?.trim().replace(/\/$/, '')
  if (!baseUrl) {
    return {
      ok: false,
      error: 'Alamat layanan pendaftaran PPDB (VITE_PPDB_API_URL) belum dikonfigurasi.',
    }
  }
  try {
    const response = await fetch(`${baseUrl}/ppdb/meta`, { cache: 'no-store' })
    const payload = (await response.json().catch(() => null)) as
      | (PpdbMeta & { error?: string })
      | null
    if (!response.ok || !payload) {
      return {
        ok: false,
        error: payload?.error || `Layanan informasi operasional PPDB belum merespons (${response.status}).`,
      }
    }
    return { ok: true, meta: payload }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Koneksi ke server PPDB gagal.',
    }
  }
}

function detectClientBinaryMime(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null

  const pdfLimit = Math.min(bytes.length - 4, 1024)
  for (let i = 0; i <= pdfLimit; i += 1) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x44 &&
      bytes[i + 3] === 0x46
    ) {
      return 'application/pdf'
    }
  }

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }

  return null
}

/**
 * Validasi cepat header biner (1 KB pertama) langsung di browser agar file rusak
 * atau format tidak didukung (mis. HEIC/DOCX) tertahan sebelum tombol Kirim ditekan.
 */
export async function validateDocumentFileBinary(
  file: File,
): Promise<{ ok: true; mime: string } | { ok: false; error: string }> {
  if (!file || file.size === 0) {
    return { ok: false, error: 'Berkas kosong atau belum dipilih.' }
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Ukuran berkas maksimal 5 MB.' }
  }
  try {
    const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer())
    const mime = detectClientBinaryMime(header)
    if (!mime) {
      return {
        ok: false,
        error: 'Format berkas tidak didukung atau file rusak. Gunakan PDF, JPG, PNG, atau WebP asli.',
      }
    }
    return { ok: true, mime }
  } catch {
    return { ok: false, error: 'Berkas gagal dibaca dari perangkat. Silakan pilih ulang berkas.' }
  }
}

export async function preflightPpdbRegistration(
  payload: Omit<PpdbRegistrationPayload, 'stagedDocuments'>,
): Promise<{
  ok: true
  existingComplete?: { id: string; applicationNumber: string }
}> {
  const response = await fetch(`${getApiUrl()}/registrations/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = (await response.json().catch(() => null)) as {
    ok?: boolean
    existingComplete?: { id: string; applicationNumber: string }
    error?: string
  } | null
  if (!response.ok || !result?.ok) {
    throw new Error(result?.error || 'Data pendaftaran belum valid. Periksa kembali isian formulir.')
  }
  return { ok: true, existingComplete: result.existingComplete }
}

export async function stagePpdbDocument(params: {
  documentType: PpdbDocumentType
  documentLabel: string
  file: File
}): Promise<string> {
  const form = new FormData()
  form.set('documentType', params.documentType)
  form.set('file', params.file)

  const response = await fetch(`${getApiUrl()}/registrations/stage-document`, {
    method: 'POST',
    body: form,
  })
  const result = (await response.json().catch(() => null)) as {
    stagedToken?: string
    error?: string
  } | null
  if (!response.ok || !result?.stagedToken) {
    throw new Error(result?.error || `Berkas ${params.documentLabel} belum dapat diunggah.`)
  }
  return result.stagedToken
}

export async function submitPpdbRegistration(
  payload: PpdbRegistrationPayload,
): Promise<PpdbRegistrationResult> {
  const response = await fetch(`${getApiUrl()}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const result = (await response.json().catch(() => null)) as
    | (Partial<PpdbRegistrationResult> & { error?: string })
    | null

  if (!response.ok || !result?.applicationNumber) {
    throw new Error(result?.error || 'Pendaftaran belum dapat dikirim. Silakan coba lagi.')
  }

  return result as PpdbRegistrationResult
}

export async function uploadPpdbDocument(params: {
  applicationId: string
  applicationNumber: string
  phone: string
  documentType: PpdbDocumentType
  file: File
}) {
  const form = new FormData()
  form.set('applicationNumber', params.applicationNumber)
  form.set('phone', params.phone)
  form.set('documentType', params.documentType)
  form.set('file', params.file)

  const response = await fetch(
    `${getApiUrl()}/registrations/${encodeURIComponent(params.applicationId)}/documents`,
    {
      method: 'POST',
      body: form,
    },
  )
  const result = (await response.json().catch(() => null)) as { error?: string } | null
  if (!response.ok) throw new Error(result?.error || 'Berkas belum dapat diunggah.')
}

export async function reuploadPpdbDocument(params: {
  applicationNumber: string
  phone: string
  documentType: PpdbDocumentType | string
  file: File
}): Promise<PpdbDocumentStatus> {
  const form = new FormData()
  form.set('phone', params.phone)
  form.set('documentType', params.documentType)
  form.set('file', params.file)

  const response = await fetch(
    `${getApiUrl()}/status/${encodeURIComponent(params.applicationNumber)}/documents`,
    {
      method: 'POST',
      body: form,
    },
  )
  const result = (await response.json().catch(() => null)) as {
    document?: PpdbDocumentStatus
    error?: string
  } | null
  if (!response.ok || !result?.document) {
    throw new Error(result?.error || 'Berkas perbaikan belum dapat diunggah.')
  }
  return result.document
}

export async function lookupPpdbStatus(
  applicationNumber: string,
  phone: string,
): Promise<PpdbLookupResult> {
  const response = await fetch(
    `${getApiUrl()}/status/${encodeURIComponent(applicationNumber)}?phone=${encodeURIComponent(phone)}`,
    { cache: 'no-store' },
  )
  const result = (await response.json().catch(() => null)) as
    | (Partial<PpdbLookupResult> & { error?: string })
    | null
  if (!response.ok || !result?.status) {
    throw new Error(result?.error || 'Status pendaftaran belum dapat dimuat.')
  }
  return result as PpdbLookupResult
}
