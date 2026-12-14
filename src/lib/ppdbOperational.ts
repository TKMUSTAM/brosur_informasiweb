import type { PpdbMeta, PpdbMetaAgeRule, PpdbMetaWave } from './ppdbApi'

export type PpdbOperationalLoadStatus = 'loading' | 'ready' | 'error'

export type PpdbOperationalView = {
  status: PpdbOperationalLoadStatus
  isOpen: boolean
  reasonCode: string
  error: string
  academicYear: string | null
  activePeriod: NonNullable<PpdbMeta['activePeriod']> | null
  ageCutoffDate: string | null
  ageRules: PpdbMetaAgeRule[]
  waves: PpdbMetaWave[]
  activeOpenWave: PpdbMetaWave | null
  fees: NonNullable<PpdbMeta['fees']>
  documentTypes: PpdbMeta['documentTypes']
  formFields: NonNullable<PpdbMeta['formFields']>
  classes: PpdbMeta['classes']
}

export const FEE_FREQUENCY_LABELS: Record<string, string> = {
  ONCE: 'Sekali Bayar',
  MONTHLY: 'Bulanan',
  ANNUAL: 'Tahunan',
  INSTALLMENT: 'Cicilan',
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Derive strict fail-closed PPDB availability from /ppdb/meta.
 * Defends against unpatched /ppdb/meta (missing registrationStatus) and SEC-F09
 * (filtering out non-OPEN periods and waves from other periods).
 */
export function derivePpdbOperationalView(
  meta: PpdbMeta | null,
  status: PpdbOperationalLoadStatus,
  error = '',
): PpdbOperationalView {
  if (status !== 'ready' || !meta) {
    return {
      status,
      isOpen: false,
      reasonCode: status === 'loading' ? 'LOADING' : 'META_UNAVAILABLE',
      error,
      academicYear: null,
      activePeriod: null,
      ageCutoffDate: null,
      ageRules: [],
      waves: [],
      activeOpenWave: null,
      fees: [],
      documentTypes: [],
      formFields: [],
      classes: [],
    }
  }

  const openPeriods = Array.isArray(meta.periods)
    ? meta.periods.filter((p) => p.status === 'OPEN')
    : []

  const fallbackOpenPeriod =
    openPeriods.length === 1
      ? {
          id: openPeriods[0].id,
          name: openPeriods[0].name,
          academicYear: openPeriods[0].academicYear,
          startDate: openPeriods[0].registrationStart,
          endDate: openPeriods[0].registrationEnd,
          ageCutoffDate: openPeriods[0].ageCutoffDate ?? null,
          status: openPeriods[0].status,
          generalInterviewScheduledAt: openPeriods[0].generalInterviewScheduledAt ?? null,
          generalInterviewLocation: openPeriods[0].generalInterviewLocation ?? null,
          generalInterviewNote: openPeriods[0].generalInterviewNote ?? null,
        }
      : null

  const resolvedActivePeriod =
    openPeriods.length > 1
      ? null
      : meta.activePeriod && meta.activePeriod.status === 'OPEN'
        ? meta.activePeriod
        : fallbackOpenPeriod

  const scopedWaves = resolvedActivePeriod
    ? (Array.isArray(meta.waves) ? meta.waves : []).filter(
        (w) => !w.periodId || w.periodId === resolvedActivePeriod.id,
      )
    : []

  const activeOpenWave =
    scopedWaves.find((w) => {
      if (w.status !== 'OPEN') return false
      if (w.isWithinDateWib === false) return false
      if (typeof w.remainingQuota === 'number' && w.remainingQuota <= 0) return false
      return true
    }) ?? null

  const ageRules = Array.isArray(meta.ageRules) ? meta.ageRules : []
  const ageCutoffDate =
    meta.registrationStatus?.ageCutoffDate ?? resolvedActivePeriod?.ageCutoffDate ?? null

  const isOpen = Boolean(
    meta.registrationStatus?.isOpen === true &&
      resolvedActivePeriod !== null &&
      ageRules.length > 0 &&
      activeOpenWave !== null,
  )

  return {
    status: 'ready',
    isOpen,
    reasonCode: meta.registrationStatus?.reasonCode ?? (isOpen ? 'OPEN' : 'CLOSED'),
    error: '',
    academicYear: resolvedActivePeriod?.academicYear ?? null,
    activePeriod: resolvedActivePeriod,
    ageCutoffDate,
    ageRules,
    waves: scopedWaves,
    activeOpenWave,
    fees: Array.isArray(meta.fees) ? meta.fees : [],
    documentTypes: Array.isArray(meta.documentTypes) ? meta.documentTypes : [],
    formFields: Array.isArray(meta.formFields) ? meta.formFields : [],
    classes: Array.isArray(meta.classes) ? meta.classes : [],
  }
}

function parseIsoDateParts(value: string): [number, number, number] | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null
  }
  return [y, m, d]
}

export function calculateAgeAtCutoff(
  birthDateIso: string,
  ageCutoffDate: string | null,
  ageRules: PpdbMetaAgeRule[],
): {
  valid: boolean
  years: number
  months: number
  totalMonths: number
  matchedRule: PpdbMetaAgeRule | null
  error?: string
} {
  const birth = parseIsoDateParts(birthDateIso)
  if (!birth) {
    return {
      valid: false,
      years: 0,
      months: 0,
      totalMonths: -1,
      matchedRule: null,
      error: 'Tanggal lahir tidak valid',
    }
  }

  if (!ageCutoffDate || ageRules.length === 0) {
    return {
      valid: false,
      years: 0,
      months: 0,
      totalMonths: -1,
      matchedRule: null,
      error: 'Aturan usia resmi periode PPDB belum tersedia dari server.',
    }
  }

  const cutoff = parseIsoDateParts(ageCutoffDate)
  if (!cutoff) {
    return {
      valid: false,
      years: 0,
      months: 0,
      totalMonths: -1,
      matchedRule: null,
      error: 'Tanggal acuan usia dari server PPDB tidak valid.',
    }
  }

  const [by, bm, bd] = birth
  const [cy, cm, cd] = cutoff
  if (by > cy || (by === cy && bm > cm) || (by === cy && bm === cm && bd > cd)) {
    return {
      valid: false,
      years: 0,
      months: 0,
      totalMonths: -1,
      matchedRule: null,
      error: `Tanggal lahir anak melewati tanggal acuan usia (${ageCutoffDate})`,
    }
  }

  let totalMonths = (cy - by) * 12 + (cm - bm)
  if (cd < bd) {
    totalMonths -= 1
  }
  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  const matchedRule =
    ageRules.find((rule) => totalMonths >= rule.minAgeMonths && totalMonths <= rule.maxAgeMonths) ??
    null

  const minAllowed = Math.min(...ageRules.map((r) => r.minAgeMonths))
  const maxAllowed = Math.max(...ageRules.map((r) => r.maxAgeMonths))

  if (totalMonths < minAllowed || totalMonths > maxAllowed || !matchedRule) {
    return {
      valid: false,
      years,
      months,
      totalMonths,
      matchedRule: null,
      error: `Usia per ${ageCutoffDate} (${years} tahun ${months} bulan) berada di luar rentang jenjang yang dibuka (${minAllowed}–${maxAllowed} bulan).`,
    }
  }

  return {
    valid: true,
    years,
    months,
    totalMonths,
    matchedRule,
  }
}
