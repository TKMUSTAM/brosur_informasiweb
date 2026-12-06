/**
 * Loader data wilayah administratif resmi Kemendagri (idn-area-data@4.0.1: 38 Provinsi,
 * 514 Kabupaten/Kota, 7.285 Kecamatan, 83.762 Desa/Kelurahan) dari potongan JSON statis lokal
 * (/wilayah/index.json dan /wilayah/prov/{kodeProvinsi}.json) dengan cache memori.
 */

export type WilayahTuple = [code: string, name: string]

export type WilayahIndexData = {
  source: string
  provinces: WilayahTuple[]
  regencies: Record<string, WilayahTuple[]>
}

export type WilayahProvinceDetail = {
  districts: Record<string, WilayahTuple[]>
  villages: Record<string, string[]>
}

export const MANUAL_WILAYAH_VALUE = '__MANUAL__'

export const DEFAULT_PROVINCE_NAME = 'Jawa Barat'
export const DEFAULT_PROVINCE_CODE = '32'
export const DEFAULT_REGENCY_NAME = 'Kabupaten Bekasi'
export const DEFAULT_REGENCY_CODE = '32.16'
export const PRIORITY_DISTRICT_NAMES_BEKASI = [
  'Setu',
  'Cikarang Barat',
  'Cikarang Selatan',
  'Cibitung',
  'Serang Baru',
  'Mustikajaya',
]

let cachedIndex: WilayahIndexData | null = null
let pendingIndex: Promise<WilayahIndexData> | null = null
const cachedProvinces = new Map<string, WilayahProvinceDetail>()
const pendingProvinces = new Map<string, Promise<WilayahProvinceDetail>>()

export async function loadWilayahIndex(): Promise<WilayahIndexData> {
  if (cachedIndex) return cachedIndex
  if (pendingIndex) return pendingIndex

  pendingIndex = fetch('/wilayah/index.json', { cache: 'force-cache' })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Gagal memuat indeks wilayah (${res.status})`)
      }
      const parsed = (await res.json()) as WilayahIndexData
      cachedIndex = parsed
      return parsed
    })
    .finally(() => {
      pendingIndex = null
    })

  return pendingIndex
}

export async function loadWilayahProvince(provinceCode: string): Promise<WilayahProvinceDetail> {
  const cleanCode = provinceCode.trim()
  if (!/^\d{2}$/.test(cleanCode)) {
    return { districts: {}, villages: {} }
  }
  const hit = cachedProvinces.get(cleanCode)
  if (hit) return hit
  const inflight = pendingProvinces.get(cleanCode)
  if (inflight) return inflight

  const req = fetch(`/wilayah/prov/${cleanCode}.json`, { cache: 'force-cache' })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Gagal memuat wilayah provinsi ${cleanCode} (${res.status})`)
      }
      const parsed = (await res.json()) as WilayahProvinceDetail
      cachedProvinces.set(cleanCode, parsed)
      return parsed
    })
    .finally(() => {
      pendingProvinces.delete(cleanCode)
    })

  pendingProvinces.set(cleanCode, req)
  return req
}

export function findCodeByName(list: WilayahTuple[] | undefined, targetName: string): string | null {
  if (!list || !targetName.trim()) return null
  const normalized = targetName.trim().toLowerCase()
  const exact = list.find(([, name]) => name.toLowerCase() === normalized)
  return exact ? exact[0] : null
}

/** Daftar ringkas nama kota/kabupaten seluruh Indonesia untuk saran Tempat Lahir. */
export function buildBirthPlaceSuggestions(index: WilayahIndexData | null): string[] {
  if (!index) return []
  const seen = new Set<string>()
  const out: string[] = []
  const priority = [
    'Bekasi',
    'Kabupaten Bekasi',
    'Kota Bekasi',
    'Jakarta Timur',
    'Jakarta Selatan',
    'Jakarta Pusat',
    'Jakarta Barat',
    'Jakarta Utara',
    'Bogor',
    'Depok',
    'Karawang',
    'Tangerang',
    'Bandung',
  ]
  for (const item of priority) {
    seen.add(item.toLowerCase())
    out.push(item)
  }
  for (const regList of Object.values(index.regencies)) {
    for (const [, fullName] of regList) {
      const shortName = fullName.replace(/^(Kabupaten|Kota Administrasi|Kota)\s+/i, '').trim()
      if (shortName && !seen.has(shortName.toLowerCase())) {
        seen.add(shortName.toLowerCase())
        out.push(shortName)
      }
      if (!seen.has(fullName.toLowerCase())) {
        seen.add(fullName.toLowerCase())
        out.push(fullName)
      }
    }
  }
  return out
}
