import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { attachDatabasePool } from "@neon/functions";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { Pool, type PoolClient } from "pg";

const DATABASE_URL = process.env.DATABASE_URL;
const ADMIN_API_KEY = process.env.PPDB_ADMIN_API_KEY;

if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
if (!ADMIN_API_KEY) throw new Error("PPDB_ADMIN_API_KEY is required");

const pool = new Pool({ connectionString: DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const s3 = new S3Client({ forcePathStyle: true });
const expectedAdminKey = Buffer.from(ADMIN_API_KEY);
const allowedOrigins = new Set([
  "https://yayasanmustam.id",
  "https://www.yayasanmustam.id",
  "https://brosur-informasiweb-ten.vercel.app",
  "https://brosur-informasiweb-mustam.vercel.app",
  "https://brosur-informasiweb-green.vercel.app",
  "https://brosur-informasiweb-ikhwandas-projects.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function isOriginPermitted(origin?: string): boolean {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  return /^https:\/\/brosur-informasiweb-[a-z0-9-]+-(mustam|ikhwandas-projects)\.vercel\.app$/i.test(origin);
}

type RegistrationInput = {
  name?: unknown;
  nik?: unknown;
  birthPlace?: unknown;
  birthDate?: unknown;
  gender?: unknown;
  address?: unknown;
  rt?: unknown;
  rw?: unknown;
  kelurahan?: unknown;
  kecamatan?: unknown;
  kabupatenKota?: unknown;
  provinsi?: unknown;
  kodePos?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  locationMapsUrl?: unknown;
  previousSchool?: unknown;
  program?: unknown;
  track?: unknown;
  parentFather?: unknown;
  parentMother?: unknown;
  fatherNik?: unknown;
  motherNik?: unknown;
  fatherOccupation?: unknown;
  motherOccupation?: unknown;
  monthlyIncome?: unknown;
  familyCardNumber?: unknown;
  medicalNotes?: unknown;
  whatsapp?: unknown;
  email?: unknown;
  guardianAddress?: unknown;
  waveId?: unknown;
  customFields?: unknown;
  notificationPreferences?: unknown;
  stagedDocuments?: unknown;
};

type NotificationPreferences = {
  whatsapp: boolean;
  email: boolean;
};

type NormalizedRegistration = {
  name: string;
  nik: string;
  birthPlace: string | null;
  birthDate: string;
  gender: "L" | "P";
  address: string | null;
  rt: string | null;
  rw: string | null;
  kelurahan: string | null;
  kecamatan: string | null;
  kabupatenKota: string | null;
  provinsi: string | null;
  kodePos: string | null;
  latitude: number | null;
  longitude: number | null;
  locationMapsUrl: string | null;
  previousSchool: string | null;
  program: string;
  track: "Reguler" | "Beasiswa Yatim & Dhuafa";
  parentFather: string | null;
  parentMother: string | null;
  fatherNik: string | null;
  motherNik: string | null;
  fatherOccupation: string | null;
  motherOccupation: string | null;
  monthlyIncome: string;
  guardianNik: string | null;
  familyCardNumber: string | null;
  medicalNotes: string | null;
  guardianName: string;
  whatsapp: string;
  email: string | null;
  guardianAddress: string | null;
  waveId: string | null;
  customFields: Record<string, string | boolean>;
  notificationPreferences: NotificationPreferences;
};

const app = new Hono();

app.use("*", async (c, next) => {
  const origin = c.req.header("origin");
  const isAllowedOrigin = isOriginPermitted(origin);

  if (c.req.method === "OPTIONS") {
    if (!origin || !isAllowedOrigin) return c.body(null, 204);
    return c.body(null, 204, {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    });
  }

  await next();

  if (isAllowedOrigin) {
    c.header("Access-Control-Allow-Origin", origin);
    c.header("Vary", "Origin");
  }
});

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf.slice(0, 64);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  return "unknown";
}

function checkRateLimit(bucket: string, ip: string, maxRequests: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateLimitStore.size > 2000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
  }
  const key = `${bucket}:${ip}`;
  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function isPlausibleChildBirthDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateStr) return false;
  const now = new Date();
  if (parsed.getTime() > now.getTime()) return false;
  const ageYears = (now.getTime() - parsed.getTime()) / (365.25 * 24 * 3600 * 1000);
  return ageYears >= 1 && ageYears <= 10;
}

function canonicalPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0062")) return `0${digits.slice(4)}`;
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  if (digits.startsWith("8")) return `0${digits}`;
  return digits;
}

function normalizeCustomFields(raw: unknown): Record<string, string | boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string | boolean> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim().slice(0, 60);
    if (!cleanKey) continue;
    if (typeof val === "boolean") {
      result[cleanKey] = val;
    } else if (typeof val === "number" && Number.isFinite(val)) {
      result[cleanKey] = String(val);
    } else if (typeof val === "string") {
      const trimmed = val.trim().slice(0, 500);
      if (trimmed) result[cleanKey] = trimmed;
    }
  }
  return result;
}

function parseCoord(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Number(num.toFixed(7));
}

function extractCoordsFromText(text: string): { lat: number; lng: number } | null {
  const match = text.match(/(-?\d{1,2}\.\d{3,10})\s*,\s*(-?\d{1,3}\.\d{3,10})/);
  if (!match) return null;
  const lat = parseCoord(match[1], -90, 90);
  const lng = parseCoord(match[2], -180, 180);
  if (lat === null || lng === null) return null;
  return { lat, lng };
}

function normalizeRegistration(input: RegistrationInput): NormalizedRegistration {
  const name = cleanText(input.name, 150);
  const birthDate = cleanText(input.birthDate, 10);
  const rawGender = cleanText(input.gender, 30).toLowerCase();
  const program = cleanText(input.program, 100);
  const rawTrack = cleanText(input.track, 80);
  const parentFather = cleanText(input.parentFather, 150) || null;
  const parentMother = cleanText(input.parentMother, 150) || null;
  const fatherOccupation = cleanText(input.fatherOccupation, 120) || null;
  const motherOccupation = cleanText(input.motherOccupation, 120) || null;
  const monthlyIncome = cleanText(input.monthlyIncome, 80);
  const rawRt = cleanText(input.rt, 10).replace(/\D/g, "");
  const rawRw = cleanText(input.rw, 10).replace(/\D/g, "");
  const rt = rawRt ? rawRt.padStart(3, "0").slice(-4) : null;
  const rw = rawRw ? rawRw.padStart(3, "0").slice(-4) : null;
  const kelurahan = cleanText(input.kelurahan, 100) || null;
  const kecamatan = cleanText(input.kecamatan, 100) || null;
  const kabupatenKota = cleanText(input.kabupatenKota, 100) || "Kabupaten Bekasi";
  const provinsi = cleanText(input.provinsi, 100) || "Jawa Barat";
  const rawKodePos = cleanText(input.kodePos, 10).replace(/\D/g, "");
  if (rawKodePos && rawKodePos.length !== 5) {
    throw new Error("Kode pos harus terdiri dari 5 digit angka.");
  }
  const kodePos = rawKodePos || null;
  const rawLocationUrl = cleanText(input.locationMapsUrl, 500);
  let latitude = parseCoord(input.latitude, -90, 90);
  let longitude = parseCoord(input.longitude, -180, 180);
  if ((latitude === null || longitude === null) && rawLocationUrl) {
    const extracted = extractCoordsFromText(rawLocationUrl);
    if (extracted) {
      latitude = extracted.lat;
      longitude = extracted.lng;
    }
  }
  const locationMapsUrl =
    rawLocationUrl ||
    (latitude !== null && longitude !== null
      ? `https://www.google.com/maps?q=${latitude},${longitude}`
      : null);

  const nik = cleanText(input.nik, 32).replace(/\D/g, "");
  const fatherNik = cleanText(input.fatherNik, 32).replace(/\D/g, "") || null;
  const motherNik = cleanText(input.motherNik, 32).replace(/\D/g, "") || null;
  const familyCardNumber = cleanText(input.familyCardNumber, 32).replace(/\D/g, "") || null;
  const whatsapp = cleanText(input.whatsapp, 30).replace(/[^+\d]/g, "");
  const email = cleanText(input.email, 255).toLowerCase() || null;
  const rawWaveId = cleanText(input.waveId, 60);
  const waveId = /^[0-9a-f-]{36}$/i.test(rawWaveId) ? rawWaveId : null;

  if (name.length < 2) throw new Error("Nama calon siswa wajib diisi.");
  if (!/^\d{16}$/.test(nik)) throw new Error("NIK calon siswa wajib terdiri dari 16 digit.");
  if (!isPlausibleChildBirthDate(birthDate)) {
    throw new Error("Tanggal lahir tidak valid atau di luar rentang usia PAUD/TK (1 sampai 10 tahun).");
  }
  if (!program) throw new Error("Program tujuan wajib dipilih.");
  if (!kelurahan || !kecamatan) throw new Error("Desa/Kelurahan dan Kecamatan lokasi calon siswa wajib diisi.");
  if (!parentFather && !parentMother) throw new Error("Nama orang tua atau wali wajib diisi.");
  if (!fatherOccupation && !motherOccupation) throw new Error("Pekerjaan orang tua atau wali wajib diisi.");
  if (!monthlyIncome) throw new Error("Pendapatan orang tua per bulan wajib dipilih untuk pertimbangan penyesuaian biaya.");
  if (fatherNik && !/^\d{16}$/.test(fatherNik)) throw new Error("NIK ayah wajib terdiri dari 16 digit.");
  if (motherNik && !/^\d{16}$/.test(motherNik)) throw new Error("NIK ibu wajib terdiri dari 16 digit.");
  if (familyCardNumber && !/^\d{16}$/.test(familyCardNumber)) throw new Error("Nomor KK wajib terdiri dari 16 digit.");
  if (whatsapp.replace(/\D/g, "").length < 9) throw new Error("Nomor WhatsApp tidak valid.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Alamat email tidak valid.");

  const rawPref =
    input.notificationPreferences && typeof input.notificationPreferences === "object"
      ? (input.notificationPreferences as Record<string, unknown>)
      : null;
  const notificationPreferences: NotificationPreferences = {
    whatsapp: rawPref && typeof rawPref.whatsapp === "boolean" ? rawPref.whatsapp : true,
    email: Boolean(email) && (rawPref && typeof rawPref.email === "boolean" ? rawPref.email : Boolean(email)),
  };

  return {
    name,
    nik,
    birthPlace: cleanText(input.birthPlace, 100) || null,
    birthDate,
    gender: rawGender.startsWith("p") ? "P" : "L",
    address: cleanText(input.address, 1000) || null,
    rt,
    rw,
    kelurahan,
    kecamatan,
    kabupatenKota,
    provinsi,
    kodePos,
    latitude,
    longitude,
    locationMapsUrl,
    previousSchool: cleanText(input.previousSchool, 180) || null,
    program,
    track: rawTrack === "Beasiswa Yatim & Dhuafa" ? rawTrack : "Reguler",
    parentFather,
    parentMother,
    fatherNik,
    motherNik,
    fatherOccupation,
    motherOccupation,
    monthlyIncome,
    guardianNik: parentFather ? fatherNik : motherNik,
    familyCardNumber,
    medicalNotes: cleanText(input.medicalNotes, 2000) || null,
    guardianName: parentFather ?? parentMother!,
    whatsapp,
    email,
    guardianAddress: cleanText(input.guardianAddress, 1000) || null,
    waveId,
    customFields: normalizeCustomFields(input.customFields),
    notificationPreferences,
  };
}

function hasAdminAccess(request: Request): boolean {
  const header = request.headers.get("x-admin-key");
  if (!header) return false;
  const provided = Buffer.from(header);
  if (provided.byteLength !== expectedAdminKey.byteLength) return false;
  return timingSafeEqual(provided, expectedAdminKey);
}

function actorId(request: Request): string | null {
  const value = request.headers.get("x-app-user-id");
  return value && /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

function applicationNumber(program: string): string {
  const programCode = program.replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase() || "TK";
  return `PPDB-MSTM-${new Date().getFullYear()}-${programCode}-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function educationLevelCode(program: string): "PLAYGROUP" | "TK_A" | "TK_B" | null {
  const value = program.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (value.includes("TKA") || value.includes("KANAKA")) return "TK_A";
  if (value.includes("TKB") || value.includes("KANAKB")) return "TK_B";
  if (
    value.includes("PLAYGROUP") ||
    value === "PG" ||
    value.includes("KOBER") ||
    value.includes("KELOMPOKBERMAIN")
  ) {
    return "PLAYGROUP";
  }
  return null;
}

class PpdbPublicError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "PpdbPublicError";
    this.status = status;
    this.code = code;
  }
}

function getWibDateString(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function getWibIsoTimestamp(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${pick("year")}-${pick("month")}-${pick("day")}T${pick("hour")}:${pick("minute")}:${pick("second")}+07:00`;
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function calculateAgeInMonthsAtDate(birthDateIso: string, cutoffDateIso: string): number | null {
  if (!isIsoDate(birthDateIso) || !isIsoDate(cutoffDateIso)) return null;
  const [by, bm, bd] = birthDateIso.split("-").map(Number);
  const [cy, cm, cd] = cutoffDateIso.split("-").map(Number);
  if (by > cy || (by === cy && bm > cm) || (by === cy && bm === cm && bd > cd)) {
    return null;
  }
  let months = (cy - by) * 12 + (cm - bm);
  if (cd < bd) months -= 1;
  return months >= 0 ? months : null;
}

type ActiveAgeRuleRow = {
  id: string;
  periodId: string;
  educationLevelId: string;
  levelCode: string;
  levelName: string;
  minAgeMonths: number;
  maxAgeMonths: number;
};

type ActivePeriodRow = {
  id: string;
  name: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  ageCutoffDate: string | null;
  status: string;
};

type WaveEvalRow = {
  id: string;
  name: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  capacity: number | null;
  acceptedCount: number;
};

type ActiveFormFieldRow = {
  code: string;
  label: string;
  fieldType: string;
  options: unknown;
  isRequired: boolean;
};

function validateCustomFormFieldValues(
  fields: ActiveFormFieldRow[],
  submittedValues: Record<string, unknown>,
): Record<string, string | boolean> {
  const sanitized: Record<string, string | boolean> = {};
  for (const field of fields) {
    const raw = submittedValues[field.code];
    if (field.fieldType === "checkbox") {
      if (raw === undefined || raw === null || raw === "") {
        if (field.isRequired) {
          throw new PpdbPublicError(`Field formulir wajib "${field.label}" harus dicentang.`, 400, "REQUIRED_FORM_FIELD_MISSING");
        }
        continue;
      }
      const boolVal =
        raw === true || raw === "true" || raw === "1" || raw === "ya" || raw === "on"
          ? true
          : raw === false || raw === "false" || raw === "0" || raw === "tidak"
            ? false
            : null;
      if (boolVal === null) {
        throw new PpdbPublicError(`Nilai field "${field.label}" tidak valid.`, 400, "INVALID_FORM_FIELD_VALUE");
      }
      if (field.isRequired && !boolVal) {
        throw new PpdbPublicError(`Field formulir wajib "${field.label}" harus dicentang.`, 400, "REQUIRED_FORM_FIELD_MISSING");
      }
      sanitized[field.code] = boolVal;
      continue;
    }

    if (raw === undefined || raw === null || String(raw).trim() === "") {
      if (field.isRequired) {
        throw new PpdbPublicError(`Field formulir wajib "${field.label}" harus diisi.`, 400, "REQUIRED_FORM_FIELD_MISSING");
      }
      continue;
    }

    const str = String(raw).trim();
    const maxLen = field.fieldType === "textarea" ? 1000 : 300;
    if (str.length > maxLen) {
      throw new PpdbPublicError(`Isi field "${field.label}" melebihi ${maxLen} karakter.`, 400, "FORM_FIELD_TOO_LONG");
    }

    if (field.fieldType === "number" && !Number.isFinite(Number(str))) {
      throw new PpdbPublicError(`Field "${field.label}" harus berupa angka valid.`, 400, "INVALID_FORM_FIELD_VALUE");
    } else if (field.fieldType === "date" && !isIsoDate(str)) {
      throw new PpdbPublicError(`Field "${field.label}" harus berformat YYYY-MM-DD.`, 400, "INVALID_FORM_FIELD_VALUE");
    } else if (field.fieldType === "select") {
      const allowedOpts = Array.isArray(field.options)
        ? field.options.map((v) => String(v).trim()).filter(Boolean)
        : typeof field.options === "string"
          ? field.options.split(/\r?\n|,/).map((v) => v.trim()).filter(Boolean)
          : [];
      if (allowedOpts.length === 0 || !allowedOpts.includes(str)) {
        throw new PpdbPublicError(`Pilihan pada field "${field.label}" tidak valid.`, 400, "INVALID_FORM_FIELD_VALUE");
      }
    }

    sanitized[field.code] = str;
  }
  return sanitized;
}

function validatePublicRegistrationSubmission(params: {
  period: ActivePeriodRow | null;
  wave: WaveEvalRow | null;
  birthDate: string;
  levelCode: string;
  ageRules: ActiveAgeRuleRow[];
  todayWib: string;
}): ActiveAgeRuleRow {
  const { period, wave, birthDate, levelCode, ageRules, todayWib } = params;
  if (!period || period.status !== "OPEN") {
    throw new PpdbPublicError("Pendaftaran PPDB sedang ditutup (tidak ada periode PPDB OPEN).", 409, "NO_OPEN_PERIOD");
  }
  if (todayWib < period.startDate || todayWib > period.endDate) {
    throw new PpdbPublicError(
      `Pendaftaran PPDB di luar rentang tanggal periode (${period.startDate} s/d ${period.endDate} WIB).`,
      409,
      "OUTSIDE_PERIOD_DATE",
    );
  }
  if (!period.ageCutoffDate || !isIsoDate(period.ageCutoffDate) || ageRules.length === 0) {
    throw new PpdbPublicError("Aturan acuan usia periode PPDB belum lengkap dikonfigurasi.", 409, "AGE_CONFIG_INCOMPLETE");
  }
  const matchedRule = ageRules.find((r) => r.levelCode === levelCode);
  if (!matchedRule) {
    throw new PpdbPublicError(`Aturan rentang usia untuk jenjang ${levelCode} belum dikonfigurasi.`, 422, "AGE_RULE_NOT_CONFIGURED");
  }
  const ageMonths = calculateAgeInMonthsAtDate(birthDate, period.ageCutoffDate);
  if (ageMonths === null) {
    throw new PpdbPublicError(`Tanggal lahir tidak valid terhadap tanggal acuan usia (${period.ageCutoffDate}).`, 400, "INVALID_BIRTH_DATE");
  }
  if (ageMonths < matchedRule.minAgeMonths || ageMonths > matchedRule.maxAgeMonths) {
    throw new PpdbPublicError(
      `Usia calon siswa (${ageMonths} bulan per ${period.ageCutoffDate}) di luar rentang jenjang ${matchedRule.levelName} (${matchedRule.minAgeMonths}-${matchedRule.maxAgeMonths} bulan).`,
      422,
      "AGE_OUT_OF_RANGE",
    );
  }
  if (!wave || wave.status !== "OPEN") {
    throw new PpdbPublicError("Tidak ada gelombang pendaftaran yang sedang dibuka (OPEN).", 409, "NO_OPEN_WAVE");
  }
  if (!wave.startDate || !wave.endDate || todayWib < wave.startDate || todayWib > wave.endDate) {
    throw new PpdbPublicError(`Gelombang "${wave.name}" di luar rentang tanggal aktif WIB.`, 409, "OUTSIDE_WAVE_DATE");
  }
  if (wave.capacity !== null && wave.acceptedCount >= wave.capacity) {
    throw new PpdbPublicError(
      `Kuota penerimaan pada ${wave.name} sudah penuh (${wave.acceptedCount}/${wave.capacity}).`,
      409,
      "QUOTA_FULL",
    );
  }
  return matchedRule;
}

const applicationSelect = `
  SELECT
    a.id::text AS id,
    a.nomor_pendaftaran AS "noPendaftaran",
    a.nama_lengkap AS nama,
    COALESCE(a.jenis_kelamin, 'L') AS gender,
    COALESCE(to_char(a.tanggal_lahir, 'YYYY-MM-DD'), '') AS "tanggalLahir",
    a.tempat_lahir AS "tempatLahir",
    a.nik_calon_siswa AS nik,
    a.alamat AS alamat,
    COALESCE(a.rt, a.data_tambahan->>'rt', '') AS rt,
    COALESCE(a.rw, a.data_tambahan->>'rw', '') AS rw,
    COALESCE(a.kelurahan, a.data_tambahan->>'kelurahan', '') AS kelurahan,
    COALESCE(a.kecamatan, a.data_tambahan->>'kecamatan', '') AS kecamatan,
    COALESCE(a.kabupaten_kota, a.data_tambahan->>'kabupatenKota', '') AS "kabupatenKota",
    COALESCE(a.provinsi, a.data_tambahan->>'provinsi', '') AS provinsi,
    COALESCE(a.kode_pos, a.data_tambahan->>'kodePos', '') AS "kodePos",
    a.latitude::float AS latitude,
    a.longitude::float AS longitude,
    COALESCE(a.lokasi_maps_url, a.data_tambahan->>'locationMapsUrl', '') AS "lokasiMapsUrl",
    g.nama_lengkap AS "namaWali",
    COALESCE(g.nomor_hp, '') AS "teleponWali",
    g.nama_ayah AS "namaAyah",
    g.nama_ibu AS "namaIbu",
    COALESCE(g.pekerjaan_ayah, g.pekerjaan, a.data_tambahan->>'fatherOccupation', '') AS "pekerjaanAyah",
    COALESCE(g.pekerjaan_ibu, a.data_tambahan->>'motherOccupation', '') AS "pekerjaanIbu",
    COALESCE(g.pendapatan_bulanan, a.data_tambahan->>'monthlyIncome', '') AS "pendapatanBulanan",
    COALESCE(a.skema_penyesuaian_biaya, a.data_tambahan->>'skemaBiaya', '') AS "skemaBiaya",
    COALESCE(a.catatan_penyesuaian_biaya, a.data_tambahan->>'catatanBiaya', '') AS "catatanBiaya",
    g.nomor_kk AS "noKk",
    g.nik_ayah AS "nikAyah",
    g.nik_ibu AS "nikIbu",
    a.catatan_kesehatan AS "catatanMedis",
    CASE WHEN a.jalur_pendaftaran = 'Beasiswa Yatim & Dhuafa'
      THEN 'Beasiswa Yatim 100%' ELSE 'Reguler' END AS jalur,
    CASE
      WHEN a.status IN ('ACCEPTED', 'COMPLETED') THEN 'Lulus'
      WHEN a.status = 'REJECTED' THEN 'Tidak Lulus'
      WHEN a.status = 'SUBMITTED' THEN 'Menunggu Verifikasi'
      WHEN a.status = 'NEEDS_REVISION' THEN 'Perlu Perbaikan'
      WHEN a.status = 'UNDER_REVIEW' THEN 'Menunggu Jadwal Wawancara'
      WHEN a.status = 'INTERVIEW_SCHEDULED' THEN 'Wawancara Terjadwal'
      WHEN a.status = 'INTERVIEW_COMPLETED' THEN 'Menunggu Penetapan'
      WHEN a.status = 'WAITLISTED' THEN 'Daftar Tunggu'
      ELSE 'Menunggu Verifikasi'
    END AS "statusSeleksi",
    to_char(a.dibuat_pada AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS "tanggalDaftar",
    COALESCE(a.data_tambahan->>'nisn', '') AS nisn,
    COALESCE(a.data_tambahan->>'nitkm', '') AS nitkm,
    COALESCE(a.data_tambahan->>'className', '') AS "kelasTujuan",
    COALESCE(a.data_tambahan->'customFields', '{}'::jsonb) AS "customFields",
    COALESCE(
      a.data_tambahan->'notificationPreferences',
      jsonb_build_object('whatsapp', true, 'email', COALESCE(g.email IS NOT NULL AND g.email <> '', false))
    ) AS "notificationPreferences",
    a.data_tambahan->'lastNotification' AS "lastNotification",
    a.periode_ppdb_id::text AS "periodId",
    p.nama AS "periodName",
    ta.nama AS "academicYear",
    gel.nama AS "gelombangNama",
    COALESCE(a.catatan_keputusan, 'Formulir pendaftaran daring diterima') AS keterangan,
    a.catatan_verifikasi AS "verificationNote",
    COALESCE(a.dokumen_kurang, '[]'::jsonb) AS "missingDocuments",
    a.status AS "databaseStatus",
    a.program_tujuan AS program,
    a.asal_sekolah AS "previousSchool",
    g.email AS email,
    COALESCE(
      i.jadwal_wawancara,
      CASE
        WHEN a.status IN ('UNDER_REVIEW', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'ACCEPTED', 'WAITLISTED', 'COMPLETED')
        THEN p.jadwal_wawancara_umum
        ELSE NULL
      END
    ) AS "interviewScheduledAt",
    COALESCE(NULLIF(i.lokasi, ''), p.lokasi_wawancara_umum) AS "interviewLocation",
    p.jadwal_wawancara_umum AS "generalInterviewScheduledAt",
    p.lokasi_wawancara_umum AS "generalInterviewLocation",
    p.catatan_wawancara_umum AS "generalInterviewNote",
    i.status AS "interviewStatus",
    i.catatan_observasi AS "observationNotes",
    i.rekomendasi AS "interviewRecommendation",
    assessment.total_nilai AS "interviewTotalScore",
    COALESCE((
      SELECT jsonb_object_agg(criterion.kode, detail.nilai)
      FROM detail_penilaian_ppdb detail
      JOIN kriteria_penilaian_ppdb criterion ON criterion.id = detail.kriteria_penilaian_ppdb_id
      WHERE detail.penilaian_ppdb_id = assessment.id
    ), '{}'::jsonb) AS "interviewScores",
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', d.id::text,
        'type', d.kode_jenis_dokumen,
        'fileName', d.nama_file,
        'status', d.status_verifikasi,
        'note', d.catatan_verifikasi
      ) ORDER BY d.diunggah_pada)
      FROM dokumen_pendaftaran_ppdb d
      WHERE d.pendaftaran_ppdb_id = a.id
    ), '[]'::jsonb) AS documents,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', h.id::text,
        'previousStatus', h.status_sebelumnya,
        'status', h.status,
        'note', h.catatan,
        'createdAt', h.dibuat_pada::text
      ) ORDER BY h.dibuat_pada DESC)
      FROM (
        SELECT id, status_sebelumnya, status, catatan, dibuat_pada
        FROM riwayat_status_ppdb
        WHERE pendaftaran_ppdb_id = a.id
        ORDER BY dibuat_pada DESC
        LIMIT 20
      ) h
    ), '[]'::jsonb) AS "statusHistory"
  FROM pendaftaran_ppdb a
  JOIN wali_siswa g ON g.id = a.wali_utama_id
  LEFT JOIN periode_ppdb p ON p.id = a.periode_ppdb_id
  LEFT JOIN tahun_ajaran ta ON ta.id = p.tahun_ajaran_id
  LEFT JOIN gelombang_ppdb gel ON gel.id = a.gelombang_ppdb_id
  LEFT JOIN wawancara_ppdb i ON i.pendaftaran_ppdb_id = a.id
  LEFT JOIN penilaian_ppdb assessment ON assessment.pendaftaran_ppdb_id = a.id
`;

async function findApplication(client: PoolClient | typeof pool, id: string) {
  const result = await client.query(`${applicationSelect} WHERE a.id = $1`, [id]);
  return result.rows[0] ?? null;
}

app.get("/", (c) => c.json({ service: "TK Al-Mustam PPDB API", status: "ok" }));

app.get("/ppdb/meta", async (c) => {
  try {
    const now = new Date();
    const todayWib = getWibDateString(now);
    const serverTimeWib = getWibIsoTimestamp(now);

    const [openPeriodsRes, classesRes, documentTypesRes, formFieldsRes, criteriaRes] = await Promise.all([
      pool.query(`
        SELECT
          p.id::text,
          p.nama AS name,
          (p.tanggal_mulai AT TIME ZONE 'Asia/Jakarta')::date::text AS "startDate",
          (p.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date::text AS "endDate",
          p.tanggal_acuan_usia::text AS "ageCutoffDate",
          p.status,
          ta.nama AS "academicYear",
          p.jadwal_wawancara_umum::text AS "generalInterviewScheduledAt",
          COALESCE(p.lokasi_wawancara_umum, '') AS "generalInterviewLocation",
          COALESCE(p.catatan_wawancara_umum, '') AS "generalInterviewNote"
        FROM periode_ppdb p
        JOIN tahun_ajaran ta ON ta.id = p.tahun_ajaran_id
        WHERE p.status = 'OPEN'
        ORDER BY p.tanggal_mulai ASC
      `),
      pool.query(`
        SELECT
          k.id::text,
          k.nama AS "className",
          k.jenjang AS "classLevel",
          k.kapasitas::int AS capacity,
          tp.kode AS "levelCode",
          tp.nama AS "levelName",
          COUNT(sk.id) FILTER (WHERE sk.status = 'ACTIVE')::int AS "enrolledCount"
        FROM kelas k
        LEFT JOIN tingkat_pendidikan tp ON tp.id = k.tingkat_pendidikan_id
        LEFT JOIN siswa_kelas sk ON sk.kelas_id = k.id
        WHERE k.status = 'ACTIVE'
        GROUP BY k.id, tp.kode, tp.nama
        ORDER BY k.nama ASC
      `),
      pool.query(`
        SELECT
          id::text,
          kode AS code,
          nama AS name,
          wajib AS "isRequired",
          deskripsi AS description,
          urutan::int AS "sortOrder"
        FROM jenis_dokumen_ppdb
        WHERE status = 'ACTIVE' AND status_aktif = TRUE
        ORDER BY urutan ASC, wajib DESC, kode ASC
      `),
      pool.query(`
        SELECT
          id::text,
          periode_ppdb_id::text AS "periodId",
          kode AS code,
          label,
          tipe_field AS "fieldType",
          placeholder,
          opsi AS options,
          wajib AS "isRequired",
          bagian AS section,
          urutan::int AS "sortOrder"
        FROM bidang_formulir_ppdb
        WHERE status_aktif = TRUE
        ORDER BY urutan ASC, dibuat_pada ASC
      `),
      pool.query(`
        SELECT
          id::text,
          kode AS code,
          nama AS name,
          bobot::float AS weight,
          urutan::int AS "sortOrder",
          tipe_nilai AS "valueType",
          nilai_min::float AS "minValue",
          nilai_max::float AS "maxValue"
        FROM kriteria_penilaian_ppdb
        WHERE status = 'ACTIVE' AND status_aktif = TRUE
        ORDER BY urutan ASC, kode ASC
      `),
    ]);

    // Fail-closed: tepat 1 periode OPEN
    const activePeriodRaw = openPeriodsRes.rows.length === 1 ? openPeriodsRes.rows[0] : null;
    const activePeriod = activePeriodRaw
      ? {
          id: String(activePeriodRaw.id),
          name: String(activePeriodRaw.name),
          academicYear: String(activePeriodRaw.academicYear),
          startDate: String(activePeriodRaw.startDate),
          endDate: String(activePeriodRaw.endDate),
          ageCutoffDate: (activePeriodRaw.ageCutoffDate as string | null) ?? null,
          status: String(activePeriodRaw.status),
          generalInterviewScheduledAt: (activePeriodRaw.generalInterviewScheduledAt as string | null) ?? null,
          generalInterviewLocation: String(activePeriodRaw.generalInterviewLocation ?? ""),
          generalInterviewNote: String(activePeriodRaw.generalInterviewNote ?? ""),
        }
      : null;

    const [wavesRes, ageRulesRes, feesRes] = activePeriod
      ? await Promise.all([
          pool.query(
            `SELECT
               g.id::text,
               g.periode_ppdb_id::text AS "periodId",
               g.kode AS code,
               g.nama AS name,
               COALESCE(g.periode_label, '') AS period,
               g.tanggal_mulai::text AS "startDate",
               g.tanggal_selesai::text AS "endDate",
               g.kuota::int AS capacity,
               COALESCE(g.kuota_label, '') AS quota,
               g.status,
               COALESCE(g.keterangan, '') AS description,
               g.urutan::int AS "sortOrder",
               COUNT(a.id) FILTER (WHERE a.status <> 'REJECTED')::int AS "registeredCount",
               COUNT(a.id) FILTER (WHERE a.status IN ('ACCEPTED', 'COMPLETED'))::int AS "acceptedCount"
             FROM gelombang_ppdb g
             LEFT JOIN pendaftaran_ppdb a ON a.gelombang_ppdb_id = g.id
             WHERE g.periode_ppdb_id = $1::uuid
             GROUP BY g.id
             ORDER BY g.urutan ASC, g.dibuat_pada ASC`,
            [activePeriod.id],
          ),
          pool.query(
            `SELECT
               a.id::text,
               a.periode_ppdb_id::text AS "periodId",
               a.tingkat_pendidikan_id::text AS "educationLevelId",
               tp.kode AS "levelCode",
               tp.nama AS "levelName",
               a.usia_minimum_bulan::int AS "minAgeMonths",
               a.usia_maksimum_bulan::int AS "maxAgeMonths"
             FROM aturan_usia_ppdb a
             JOIN tingkat_pendidikan tp ON tp.id = a.tingkat_pendidikan_id
             WHERE a.periode_ppdb_id = $1::uuid
               AND a.status_aktif = TRUE
               AND a.usia_minimum_bulan IS NOT NULL
               AND a.usia_maksimum_bulan IS NOT NULL
             ORDER BY tp.urutan ASC`,
            [activePeriod.id],
          ),
          pool.query(
            `SELECT
               b.id::text,
               b.periode_ppdb_id::text AS "periodId",
               b.tingkat_pendidikan_id::text AS "educationLevelId",
               COALESCE(tp.kode, 'ALL') AS "educationLevelCode",
               COALESCE(tp.nama, 'Semua Jenjang') AS "educationLevelName",
               b.kode AS code,
               b.nama_komponen AS name,
               b.jalur_pendaftaran AS track,
               b.nominal::float AS amount,
               b.frekuensi AS frequency,
               b.catatan AS "billingNote",
               b.urutan::int AS "sortOrder"
             FROM biaya_ppdb b
             LEFT JOIN tingkat_pendidikan tp ON tp.id = b.tingkat_pendidikan_id
             WHERE b.periode_ppdb_id = $1::uuid
               AND b.status_aktif = TRUE
             ORDER BY b.urutan ASC, b.dibuat_pada ASC`,
            [activePeriod.id],
          ),
        ])
      : [{ rows: [] }, { rows: [] }, { rows: [] }];

    const waves = wavesRes.rows.map((w) => {
      const startDate = (w.startDate as string | null) ?? null;
      const endDate = (w.endDate as string | null) ?? null;
      const capacity = w.capacity === null || w.capacity === undefined ? null : Number(w.capacity);
      const acceptedCount = Number(w.acceptedCount ?? 0);
      const remainingQuota = capacity === null ? null : Math.max(capacity - acceptedCount, 0);
      const isWithinDateWib = Boolean(startDate && endDate && todayWib >= startDate && todayWib <= endDate);
      return {
        ...w,
        capacity,
        registeredCount: Number(w.registeredCount ?? 0),
        acceptedCount,
        remainingQuota,
        isWithinDateWib,
      };
    });

    const ageRules: ActiveAgeRuleRow[] = ageRulesRes.rows.map((r) => ({
      id: String(r.id),
      periodId: String(r.periodId),
      educationLevelId: String(r.educationLevelId),
      levelCode: String(r.levelCode),
      levelName: String(r.levelName),
      minAgeMonths: Number(r.minAgeMonths),
      maxAgeMonths: Number(r.maxAgeMonths),
    }));

    let reasonCode = "OPEN";
    let isOpen = true;
    if (!activePeriod || activePeriod.status !== "OPEN") {
      isOpen = false;
      reasonCode = "NO_OPEN_PERIOD";
    } else if (todayWib < activePeriod.startDate || todayWib > activePeriod.endDate) {
      isOpen = false;
      reasonCode = "OUTSIDE_PERIOD_DATE";
    } else if (!activePeriod.ageCutoffDate || !isIsoDate(activePeriod.ageCutoffDate) || ageRules.length === 0) {
      isOpen = false;
      reasonCode = "AGE_CONFIG_INCOMPLETE";
    } else {
      const openWave = waves.find((w) => w.status === "OPEN" && w.isWithinDateWib);
      if (!openWave) {
        isOpen = false;
        reasonCode = "NO_OPEN_WAVE";
      } else if (openWave.remainingQuota !== null && openWave.remainingQuota <= 0) {
        isOpen = false;
        reasonCode = "QUOTA_FULL";
      }
    }

    const filteredFormFields = activePeriod
      ? formFieldsRes.rows.filter((f) => !f.periodId || String(f.periodId) === activePeriod.id)
      : formFieldsRes.rows.filter((f) => !f.periodId);

    c.header("Cache-Control", "no-store");
    return c.json({
      registrationStatus: {
        isOpen,
        reasonCode,
        activePeriodId: activePeriod?.id ?? null,
        ageCutoffDate: activePeriod?.ageCutoffDate ?? null,
        serverTimeWib,
      },
      activePeriod,
      periods: activePeriod
        ? [
            {
              ...activePeriod,
              registrationStart: activePeriod.startDate,
              registrationEnd: activePeriod.endDate,
            },
          ]
        : [],
      ageRules,
      waves,
      fees: feesRes.rows,
      classes: classesRes.rows,
      documentTypes: documentTypesRes.rows,
      formFields: filteredFormFields,
      criteria: criteriaRes.rows,
    });
  } catch (error) {
    console.error("[ppdb:meta]", error);
    return c.json({ error: "Informasi PPDB belum dapat dimuat.", code: "META_UNAVAILABLE" }, 503);
  }
});

app.get("/cms/public", async (c) => {
  try {
    const [sections, news, programs, facilities, gallery, pages] = await Promise.all([
      pool.query(`
        SELECT kunci_bagian AS "sectionKey", judul AS title, konten AS content, diperbarui_pada AS "updatedAt"
        FROM bagian_cms
        WHERE status = 'PUBLISHED'
        ORDER BY urutan, kunci_bagian
      `),
      pool.query(`
        SELECT
          b.id::text,
          b.judul AS title,
          b.slug,
          b.ringkasan AS excerpt,
          b.isi AS content,
          b.gambar_sampul_url AS "image",
          COALESCE(to_char(b.diterbitkan_pada AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD'), to_char(b.dibuat_pada AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')) AS "date",
          COALESCE(u.nama_lengkap, 'Admin Sekolah') AS author
        FROM berita b
        LEFT JOIN pengguna u ON u.id = b.penulis_id
        WHERE b.status = 'PUBLISHED'
        ORDER BY b.diterbitkan_pada DESC NULLS LAST, b.dibuat_pada DESC
      `),
      pool.query(`
        SELECT
          id::text,
          nama AS name,
          deskripsi AS description,
          gambar_url AS image,
          urutan AS "displayOrder"
        FROM program_sekolah
        WHERE status = 'ACTIVE'
        ORDER BY urutan ASC, nama ASC
      `),
      pool.query(`
        SELECT
          id::text,
          nama AS name,
          deskripsi AS description,
          gambar_url AS image,
          urutan AS "displayOrder"
        FROM fasilitas_sekolah
        WHERE status = 'ACTIVE'
        ORDER BY urutan ASC, nama ASC
      `),
      pool.query(`
        SELECT
          g.id::text,
          ag.nama AS category,
          ag.tanggal_kegiatan::text AS "eventDate",
          g.gambar_url AS src,
          g.deskripsi AS caption,
          g.urutan AS "displayOrder"
        FROM galeri g
        JOIN album_galeri ag ON ag.id = g.album_galeri_id
        WHERE ag.status = 'ACTIVE'
        ORDER BY g.urutan ASC, g.dibuat_pada DESC
      `),
      pool.query(`
        SELECT slug, judul AS title, isi AS content, diterbitkan_pada::text AS "publishedAt"
        FROM halaman_cms
        WHERE status = 'PUBLISHED'
        ORDER BY judul ASC
      `),
    ]);

    c.header("Cache-Control", "no-store");
    return c.json({
      sections: sections.rows,
      news: news.rows,
      programs: programs.rows,
      facilities: facilities.rows,
      gallery: gallery.rows,
      pages: pages.rows,
    });
  } catch (error) {
    console.error("[cms:public]", error);
    return c.json({ error: "Konten website belum dapat dimuat." }, 503);
  }
});

app.get("/health", async (c) => {
  const postgres = await pool.query("SELECT 1 AS ok").then(() => "ok").catch(() => "error");

  const objectStorage = process.env.AWS_ENDPOINT_URL_S3
    ? await s3.send(new ListObjectsV2Command({ Bucket: "ppdb-documents", MaxKeys: 1 })).then(() => "ok").catch(() => "error")
    : "not_configured";

  const gatewayBaseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  const gatewayToken = process.env.NEON_AI_GATEWAY_TOKEN;
  const aiGateway = gatewayBaseUrl && gatewayToken
    ? await fetch(`${gatewayBaseUrl}/v1/models`, {
        headers: { Authorization: `Bearer ${gatewayToken}` },
      }).then(async (response) => {
        if (!response.ok) return "error";
        const payload = await response.json() as { data?: Array<{ enabled?: boolean }> };
        return payload.data?.some((model) => model.enabled) ? "ok" : "no_enabled_models";
      }).catch(() => "error")
    : "not_configured";

  const ok = postgres === "ok" && objectStorage === "ok";
  return c.json({ ok, services: { postgres, objectStorage, aiGateway } }, ok ? 200 : 503);
});

type StagedDocClaims = {
  v: 1;
  key: string;
  docType: string;
  docTypeId: string;
  fileName: string;
  mimeType: string;
  size: number;
  exp: number;
};

function signStagedDocumentToken(claims: StagedDocClaims): string {
  const encoded = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const sig = createHmac("sha256", ADMIN_API_KEY!).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyStagedDocumentToken(raw: unknown): StagedDocClaims | null {
  if (typeof raw !== "string" || raw.length > 2048) return null;
  const dot = raw.indexOf(".");
  if (dot <= 0 || dot >= raw.length - 1) return null;
  const encoded = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expectedSig = createHmac("sha256", ADMIN_API_KEY!).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Partial<StagedDocClaims>;
    if (
      parsed.v !== 1 ||
      typeof parsed.key !== "string" ||
      !parsed.key.startsWith("registrations/staged/") ||
      typeof parsed.docType !== "string" ||
      typeof parsed.docTypeId !== "string" ||
      typeof parsed.fileName !== "string" ||
      typeof parsed.mimeType !== "string" ||
      typeof parsed.size !== "number" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed as StagedDocClaims;
  } catch {
    return null;
  }
}

function detectBinaryMime(bytes: Uint8Array, allowSvg = false): string | null {
  if (bytes.length < 4) return null;

  // PDF: allow %PDF within first 1024 bytes (handles BOM or leading whitespace per PDF 1.7 spec)
  const pdfScanLimit = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i <= pdfScanLimit; i += 1) {
    if (
      bytes[i] === 0x25 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x44 &&
      bytes[i + 3] === 0x46
    ) {
      return "application/pdf";
    }
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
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
    return "image/png";
  }

  // WebP: RIFF....WEBP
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
    return "image/webp";
  }

  if (allowSvg) {
    const head = new TextDecoder().decode(bytes.subarray(0, 512)).trim().toLowerCase();
    if ((head.startsWith("<svg") || head.startsWith("<?xml")) && !head.includes("<script")) {
      return "image/svg+xml";
    }
  }

  return null;
}

async function getActiveRequiredDocumentTypes(db: PoolClient | typeof pool): Promise<Array<{ id: string; code: string; name: string }>> {
  const res = await db.query(
    `SELECT id::text AS id, kode AS code, nama AS name
     FROM jenis_dokumen_ppdb
     WHERE status = 'ACTIVE' AND status_aktif = TRUE AND wajib = TRUE
     ORDER BY urutan ASC, nama ASC`,
  );
  return res.rows.map((r) => ({ id: String(r.id), code: String(r.code), name: String(r.name) }));
}

app.post("/registrations/validate", async (c) => {
  const rl = checkRateLimit("ppdb_validate", clientIp(c.req.raw), 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit lalu coba lagi." }, 429);
  }

  let registration: NormalizedRegistration;
  try {
    registration = normalizeRegistration(await c.req.json<RegistrationInput>());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Data pendaftaran tidak valid.";
    return c.json({ error: message }, 400);
  }

  const levelCode = educationLevelCode(registration.program);
  if (!levelCode) {
    return c.json({ error: "Program / jenjang pendidikan tidak dikenal. Pilih Playgroup, TK A, atau TK B.", code: "INVALID_EDUCATION_LEVEL" }, 400);
  }

  const requiredDocs = await getActiveRequiredDocumentTypes(pool);
  const duplicate = await pool.query(
    `SELECT a.id::text AS id, a.nomor_pendaftaran, a.status, g.nomor_hp,
            (SELECT COUNT(*)::int FROM dokumen_pendaftaran_ppdb d WHERE d.pendaftaran_ppdb_id = a.id) AS doc_count
     FROM pendaftaran_ppdb a
     JOIN wali_siswa g ON g.id = a.wali_utama_id
     WHERE a.nik_calon_siswa = $1
     ORDER BY a.dibuat_pada DESC
     LIMIT 1`,
    [registration.nik],
  );
  if (duplicate.rows[0]) {
    if (canonicalPhone(String(duplicate.rows[0].nomor_hp ?? "")) !== canonicalPhone(registration.whatsapp)) {
      return c.json({ error: "NIK calon siswa sudah terdaftar. Hubungi Admin PPDB jika data perlu diperbaiki." }, 409);
    }
    if (Number(duplicate.rows[0].doc_count ?? 0) >= requiredDocs.length && requiredDocs.length > 0) {
      return c.json({
        ok: true,
        existingComplete: {
          id: String(duplicate.rows[0].id),
          applicationNumber: String(duplicate.rows[0].nomor_pendaftaran),
        },
      });
    }
  }

  const periodRes = await pool.query(
    `SELECT p.id::text, p.nama AS name, ta.nama AS "academicYear",
            (p.tanggal_mulai AT TIME ZONE 'Asia/Jakarta')::date::text AS "startDate",
            (p.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date::text AS "endDate",
            p.tanggal_acuan_usia::text AS "ageCutoffDate",
            p.status
     FROM periode_ppdb p
     JOIN tahun_ajaran ta ON ta.id = p.tahun_ajaran_id
     WHERE p.status = 'OPEN'
     ORDER BY p.tanggal_mulai DESC
     LIMIT 2`,
  );
  if (periodRes.rows.length !== 1) {
    return c.json({ error: "Periode pendaftaran belum dibuka atau belum siap menerima pendaftaran.", code: "NO_OPEN_PERIOD" }, 409);
  }
  const periodRow = periodRes.rows[0] as ActivePeriodRow;
  const todayWib = getWibDateString();

  const [ageRulesRes, formFieldsRes, educationLevel] = await Promise.all([
    pool.query(
      `SELECT a.id::text, a.periode_ppdb_id::text AS "periodId", a.tingkat_pendidikan_id::text AS "educationLevelId",
              tp.kode AS "levelCode", tp.nama AS "levelName",
              a.usia_minimum_bulan::int AS "minAgeMonths", a.usia_maksimum_bulan::int AS "maxAgeMonths"
       FROM aturan_usia_ppdb a
       JOIN tingkat_pendidikan tp ON tp.id = a.tingkat_pendidikan_id
       WHERE a.periode_ppdb_id = $1::uuid
         AND a.status_aktif = TRUE
         AND a.usia_minimum_bulan IS NOT NULL
         AND a.usia_maksimum_bulan IS NOT NULL
       ORDER BY tp.urutan ASC`,
      [periodRow.id],
    ),
    pool.query(
      `SELECT kode AS code, label, tipe_field AS "fieldType", opsi AS options, wajib AS "isRequired"
       FROM bidang_formulir_ppdb
       WHERE status_aktif = TRUE AND (periode_ppdb_id = $1::uuid OR periode_ppdb_id IS NULL)
       ORDER BY urutan ASC, dibuat_pada ASC`,
      [periodRow.id],
    ),
    pool.query(
      "SELECT id FROM tingkat_pendidikan WHERE kode = $1 AND status = 'ACTIVE' LIMIT 1",
      [levelCode],
    ),
  ]);
  if (!educationLevel.rows[0]) {
    return c.json({ error: "Jenjang pendidikan belum tersedia pada master data.", code: "EDUCATION_LEVEL_NOT_FOUND" }, 409);
  }

  let waveEval: WaveEvalRow | null = null;
  if (registration.waveId) {
    const chosenWave = await pool.query(
      `SELECT id::text, nama, status, tanggal_mulai::text AS start_date, tanggal_selesai::text AS end_date, kuota::int AS kuota
       FROM gelombang_ppdb
       WHERE id = $1 AND periode_ppdb_id = $2
       LIMIT 1`,
      [registration.waveId, periodRow.id],
    );
    const cw = chosenWave.rows[0] as { id: string; nama: string; status: string; start_date: string | null; end_date: string | null; kuota: number | null } | undefined;
    if (cw) {
      const waveAccepted = await pool.query(
        `SELECT COUNT(*)::int AS accepted_count
         FROM pendaftaran_ppdb
         WHERE gelombang_ppdb_id = $1
           AND status IN ('ACCEPTED', 'COMPLETED')`,
        [cw.id],
      );
      waveEval = {
        id: cw.id,
        name: cw.nama,
        status: cw.status,
        startDate: cw.start_date,
        endDate: cw.end_date,
        capacity: cw.kuota,
        acceptedCount: Number(waveAccepted.rows[0]?.accepted_count ?? 0),
      };
    }
  } else {
    const openWave = await pool.query(
      `SELECT id::text, nama, status, tanggal_mulai::text AS start_date, tanggal_selesai::text AS end_date, kuota::int AS kuota
       FROM gelombang_ppdb
       WHERE periode_ppdb_id = $1
         AND status = 'OPEN'
         AND tanggal_mulai IS NOT NULL
         AND tanggal_selesai IS NOT NULL
         AND $2::date BETWEEN tanggal_mulai AND tanggal_selesai
       ORDER BY urutan ASC LIMIT 1`,
      [periodRow.id, todayWib],
    );
    const ow = openWave.rows[0] as { id: string; nama: string; status: string; start_date: string | null; end_date: string | null; kuota: number | null } | undefined;
    if (ow) {
      const waveAccepted = await pool.query(
        `SELECT COUNT(*)::int AS accepted_count
         FROM pendaftaran_ppdb
         WHERE gelombang_ppdb_id = $1
           AND status IN ('ACCEPTED', 'COMPLETED')`,
        [ow.id],
      );
      waveEval = {
        id: ow.id,
        name: ow.nama,
        status: ow.status,
        startDate: ow.start_date,
        endDate: ow.end_date,
        capacity: ow.kuota,
        acceptedCount: Number(waveAccepted.rows[0]?.accepted_count ?? 0),
      };
    }
  }

  try {
    validatePublicRegistrationSubmission({
      period: periodRow,
      wave: waveEval,
      birthDate: registration.birthDate,
      levelCode,
      ageRules: ageRulesRes.rows as ActiveAgeRuleRow[],
      todayWib,
    });
    validateCustomFormFieldValues(formFieldsRes.rows as ActiveFormFieldRow[], registration.customFields);
  } catch (err) {
    if (err instanceof PpdbPublicError) {
      return c.json({ error: err.message, code: err.code }, err.status as 400 | 409 | 422);
    }
    throw err;
  }

  if (registration.guardianNik) {
    const existingGuardian = await pool.query(
      `SELECT nomor_hp FROM wali_siswa WHERE nik = $1 LIMIT 1`,
      [registration.guardianNik],
    );
    if (existingGuardian.rows[0]) {
      const existingPhone = canonicalPhone(String(existingGuardian.rows[0].nomor_hp ?? ""));
      if (existingPhone && existingPhone !== canonicalPhone(registration.whatsapp)) {
        return c.json({
          error: "NIK orang tua/wali sudah terdaftar dengan nomor WhatsApp berbeda. Gunakan nomor WhatsApp terdaftar atau hubungi Admin PPDB.",
        }, 409);
      }
    }
  }

  return c.json({ ok: true, requiredDocumentCodes: requiredDocs.map((d) => d.code) });
});

app.post("/registrations/stage-document", async (c) => {
  const rl = checkRateLimit("ppdb_doc_stage", clientIp(c.req.raw), 35, 10 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak unggahan berkas. Tunggu beberapa menit lalu coba lagi." }, 429);
  }
  if (!process.env.AWS_ENDPOINT_URL_S3) return c.json({ error: "Penyimpanan berkas belum tersedia." }, 503);
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (contentLength > 6 * 1024 * 1024) return c.json({ error: "Ukuran berkas maksimal 5 MB." }, 413);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Form berkas tidak valid." }, 400);
  }

  const documentType = cleanText(form.get("documentType"), 50).toUpperCase();
  const file = form.get("file");
  const docTypeMeta = await resolveDocumentTypeId(documentType);
  if (!docTypeMeta) return c.json({ error: "Jenis berkas tidak dikenal atau nonaktif." }, 400);
  if (!(file instanceof File) || file.size === 0) {
    return c.json({ error: `Berkas ${docTypeMeta.name} wajib dipilih dan tidak boleh kosong.` }, 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    return c.json({ error: `Ukuran berkas ${docTypeMeta.name} melebihi batas maksimal 5 MB.` }, 413);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectBinaryMime(bytes, false);
  if (!detectedMime) {
    return c.json(
      {
        error: `Berkas ${docTypeMeta.name} tidak valid atau rusak. Pastikan mengunggah file PDF, JPG, PNG, atau WebP asli.`,
      },
      415,
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120) || "document";
  const dayPrefix = new Date().toISOString().slice(0, 10);
  const objectKey = `registrations/staged/${dayPrefix}/${documentType}/${randomUUID()}-${safeName}`;

  try {
    await s3.send(
      new PutObjectCommand({
        Bucket: "ppdb-documents",
        Key: objectKey,
        Body: bytes,
        ContentType: detectedMime,
        Metadata: { documentType, staged: "true" },
      }),
    );
  } catch (error) {
    console.error("[ppdb:stage-document]", error);
    return c.json({ error: `Berkas ${docTypeMeta.name} belum dapat diunggah. Silakan coba lagi.` }, 500);
  }

  const stagedToken = signStagedDocumentToken({
    v: 1,
    key: objectKey,
    docType: documentType,
    docTypeId: docTypeMeta.id,
    fileName: safeName,
    mimeType: detectedMime,
    size: bytes.length,
    exp: Date.now() + 45 * 60 * 1000,
  });

  return c.json(
    {
      stagedToken,
      documentType,
      fileName: safeName,
      mimeType: detectedMime,
      sizeBytes: bytes.length,
    },
    201,
  );
});

app.post("/registrations/cleanup-staged", async (c) => {
  if (!hasAdminAccess(c.req.raw)) {
    return c.json({ error: "Akses admin tidak valid." }, 401);
  }
  const body = (await c.req.json().catch(() => null)) as { tokens?: unknown } | null;
  const rawTokens = Array.isArray(body?.tokens) ? body.tokens.slice(0, 20) : [];
  let deleted = 0;
  for (const raw of rawTokens) {
    const claims = verifyStagedDocumentToken(raw);
    if (!claims) continue;
    await s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: claims.key })).catch(() => undefined);
    deleted += 1;
  }
  return c.json({ ok: true, deleted });
});

app.post("/registrations", async (c) => {
  const rl = checkRateLimit("ppdb_register", clientIp(c.req.raw), 12, 10 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit lalu coba lagi." }, 429);
  }
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (contentLength > 64 * 1024) return c.json({ error: "Payload terlalu besar." }, 413);

  let rawBody: RegistrationInput;
  let registration: NormalizedRegistration;
  try {
    rawBody = await c.req.json<RegistrationInput>();
    registration = normalizeRegistration(rawBody);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Data pendaftaran tidak valid.";
    return c.json({ error: message }, 400);
  }

  const levelCode = educationLevelCode(registration.program);
  if (!levelCode) {
    return c.json(
      { error: "Program / jenjang pendidikan tidak dikenal. Pilih Playgroup, TK A, atau TK B.", code: "INVALID_EDUCATION_LEVEL" },
      400,
    );
  }

  // Enforce 5/5 (all active required documents) staged & verified BEFORE inserting into database
  const requiredDocs = await getActiveRequiredDocumentTypes(pool);
  const rawStagedList = Array.isArray(rawBody.stagedDocuments) ? rawBody.stagedDocuments.slice(0, 20) : [];
  const verifiedDocsByType = new Map<string, StagedDocClaims>();
  for (const token of rawStagedList) {
    const claims = verifyStagedDocumentToken(token);
    if (claims) {
      verifiedDocsByType.set(claims.docType, claims);
    }
  }

  const missingDocNames = requiredDocs
    .filter((reqDoc) => !verifiedDocsByType.has(reqDoc.code))
    .map((reqDoc) => reqDoc.name);

  if (missingDocNames.length > 0) {
    const uploadedCount = requiredDocs.length - missingDocNames.length;
    return c.json(
      {
        error: `Pendaftaran hanya dapat disimpan apabila seluruh berkas wajib (${uploadedCount}/${requiredDocs.length}) sudah terunggah lengkap. Berkas belum lengkap: ${missingDocNames.join(", ")}.`,
      },
      400,
    );
  }

  // Confirm every staged object actually exists in Object Storage before opening DB transaction
  const stagedClaimsList = Array.from(verifiedDocsByType.values());
  try {
    await Promise.all(
      stagedClaimsList.map((claim) =>
        s3.send(new HeadObjectCommand({ Bucket: "ppdb-documents", Key: claim.key })),
      ),
    );
  } catch {
    return c.json(
      { error: "Sebagian berkas unggahan kedaluwarsa atau belum tersimpan. Silakan kirim ulang formulir." },
      400,
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`ppdb_nik:${registration.nik}`]);

    const duplicate = await client.query(
      `SELECT a.id::text AS id, a.nomor_pendaftaran, a.status, g.nomor_hp,
              a.periode_ppdb_id::text AS periode_ppdb_id, a.gelombang_ppdb_id::text AS gelombang_ppdb_id,
              (SELECT COUNT(*)::int FROM dokumen_pendaftaran_ppdb d WHERE d.pendaftaran_ppdb_id = a.id) AS doc_count
       FROM pendaftaran_ppdb a
       JOIN wali_siswa g ON g.id = a.wali_utama_id
       WHERE a.nik_calon_siswa = $1
       ORDER BY a.dibuat_pada DESC
       LIMIT 1`,
      [registration.nik],
    );
    let incompleteDuplicate: {
      id: string;
      applicationNumber: string;
      status: string;
      periodId: string | null;
      waveId: string | null;
    } | null = null;

    if (duplicate.rows[0]) {
      if (canonicalPhone(String(duplicate.rows[0].nomor_hp ?? "")) !== canonicalPhone(registration.whatsapp)) {
        await client.query("ROLLBACK");
        return c.json({ error: "NIK calon siswa sudah terdaftar. Hubungi Admin PPDB jika data perlu diperbaiki." }, 409);
      }

      const existingId = String(duplicate.rows[0].id);
      const existingAppNo = String(duplicate.rows[0].nomor_pendaftaran);
      const existingStatus = String(duplicate.rows[0].status);
      const existingDocCount = Number(duplicate.rows[0].doc_count ?? 0);

      if (["SUBMITTED", "NEEDS_REVISION"].includes(existingStatus) && existingDocCount < requiredDocs.length) {
        incompleteDuplicate = {
          id: existingId,
          applicationNumber: existingAppNo,
          status: existingStatus,
          periodId: (duplicate.rows[0].periode_ppdb_id as string | null) ?? null,
          waveId: (duplicate.rows[0].gelombang_ppdb_id as string | null) ?? null,
        };
      } else {
        await client.query("ROLLBACK");
        await Promise.all(
          stagedClaimsList.map((claim) =>
            s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: claim.key })).catch(() => undefined),
          ),
        );
        return c.json({
          id: existingId,
          applicationNumber: existingAppNo,
          duplicate: true,
        }, 200);
      }
    }

    const periodRes = await client.query(
      `SELECT p.id::text, p.nama AS name, ta.nama AS "academicYear",
              (p.tanggal_mulai AT TIME ZONE 'Asia/Jakarta')::date::text AS "startDate",
              (p.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date::text AS "endDate",
              p.tanggal_acuan_usia::text AS "ageCutoffDate",
              p.status
       FROM periode_ppdb p
       JOIN tahun_ajaran ta ON ta.id = p.tahun_ajaran_id
       WHERE p.status = 'OPEN'
       ORDER BY p.tanggal_mulai DESC
       LIMIT 2
       FOR UPDATE OF p`,
    );
    if (periodRes.rows.length !== 1) {
      await client.query("ROLLBACK");
      return c.json(
        { error: "Periode pendaftaran belum dibuka atau belum siap menerima pendaftaran.", code: "NO_OPEN_PERIOD" },
        409,
      );
    }
    const periodRow = periodRes.rows[0] as ActivePeriodRow;
    if (incompleteDuplicate && incompleteDuplicate.periodId && incompleteDuplicate.periodId !== periodRow.id) {
      await client.query("ROLLBACK");
      return c.json(
        { error: "Pendaftaran sebelumnya berada pada periode yang sudah ditutup dan tidak dapat dilanjutkan pada periode aktif.", code: "DUPLICATE_PERIOD_MISMATCH" },
        409,
      );
    }
    const period = { rows: [{ id: periodRow.id }] };
    const todayWib = getWibDateString();

    const [ageRulesRes, formFieldsRes] = await Promise.all([
      client.query(
        `SELECT a.id::text, a.periode_ppdb_id::text AS "periodId", a.tingkat_pendidikan_id::text AS "educationLevelId",
                tp.kode AS "levelCode", tp.nama AS "levelName",
                a.usia_minimum_bulan::int AS "minAgeMonths", a.usia_maksimum_bulan::int AS "maxAgeMonths"
         FROM aturan_usia_ppdb a
         JOIN tingkat_pendidikan tp ON tp.id = a.tingkat_pendidikan_id
         WHERE a.periode_ppdb_id = $1::uuid
           AND a.status_aktif = TRUE
           AND a.usia_minimum_bulan IS NOT NULL
           AND a.usia_maksimum_bulan IS NOT NULL
         ORDER BY tp.urutan ASC`,
        [periodRow.id],
      ),
      client.query(
        `SELECT kode AS code, label, tipe_field AS "fieldType", opsi AS options, wajib AS "isRequired"
         FROM bidang_formulir_ppdb
         WHERE status_aktif = TRUE AND (periode_ppdb_id = $1::uuid OR periode_ppdb_id IS NULL)
         ORDER BY urutan ASC, dibuat_pada ASC`,
        [periodRow.id],
      ),
    ]);

    type WaveLockRow = {
      id: string;
      nama: string;
      status: string;
      start_date: string | null;
      end_date: string | null;
      kuota: number | null;
    };
    let resolvedWaveId: string | null = registration.waveId ?? incompleteDuplicate?.waveId ?? null;
    let waveRow: WaveLockRow | null = null;
    if (resolvedWaveId) {
      const chosenWave = await client.query(
        `SELECT id::text, nama, status, tanggal_mulai::text AS start_date, tanggal_selesai::text AS end_date, kuota::int AS kuota
         FROM gelombang_ppdb
         WHERE id = $1 AND periode_ppdb_id = $2
         LIMIT 1 FOR UPDATE`,
        [resolvedWaveId, periodRow.id],
      );
      waveRow = (chosenWave.rows[0] as WaveLockRow | undefined) ?? null;
    } else {
      const openWave = await client.query(
        `SELECT id::text, nama, status, tanggal_mulai::text AS start_date, tanggal_selesai::text AS end_date, kuota::int AS kuota
         FROM gelombang_ppdb
         WHERE periode_ppdb_id = $1
           AND status = 'OPEN'
           AND tanggal_mulai IS NOT NULL
           AND tanggal_selesai IS NOT NULL
           AND $2::date BETWEEN tanggal_mulai AND tanggal_selesai
         ORDER BY urutan ASC LIMIT 1 FOR UPDATE`,
        [periodRow.id, todayWib],
      );
      waveRow = (openWave.rows[0] as WaveLockRow | undefined) ?? null;
      resolvedWaveId = waveRow?.id ?? null;
    }

    const acceptedCount = waveRow
      ? Number(
          (
            await client.query(
              `SELECT COUNT(*)::int AS accepted_count
               FROM pendaftaran_ppdb
               WHERE gelombang_ppdb_id = $1
                 AND status IN ('ACCEPTED', 'COMPLETED')`,
              [waveRow.id],
            )
          ).rows[0]?.accepted_count ?? 0,
        )
      : 0;

    let sanitizedCustomFields: Record<string, string | boolean>;
    try {
      validatePublicRegistrationSubmission({
        period: periodRow,
        wave: waveRow
          ? {
              id: waveRow.id,
              name: waveRow.nama,
              status: waveRow.status,
              startDate: waveRow.start_date,
              endDate: waveRow.end_date,
              capacity: waveRow.kuota,
              acceptedCount,
            }
          : null,
        birthDate: registration.birthDate,
        levelCode,
        ageRules: ageRulesRes.rows as ActiveAgeRuleRow[],
        todayWib,
      });
      sanitizedCustomFields = validateCustomFormFieldValues(
        formFieldsRes.rows as ActiveFormFieldRow[],
        registration.customFields,
      );
    } catch (err) {
      await client.query("ROLLBACK");
      if (err instanceof PpdbPublicError) {
        return c.json({ error: err.message, code: err.code }, err.status as 400 | 409 | 422);
      }
      throw err;
    }

    // NEW-01 CLOSED: Pelengkapan dokumen untuk duplikat hanya terjadi SETELAH seluruh validasi periode/gelombang/kuota/usia/customFields lolos
    if (incompleteDuplicate) {
      for (const claim of stagedClaimsList) {
        await client.query(
          `INSERT INTO dokumen_pendaftaran_ppdb (
             pendaftaran_ppdb_id, jenis_dokumen_id, kode_jenis_dokumen, nama_file, file_url,
             status_verifikasi, mime_type, ukuran_byte
           ) VALUES ($1, $2, $3, $4, $5, 'PENDING', $6, $7)
           ON CONFLICT (pendaftaran_ppdb_id, kode_jenis_dokumen) DO UPDATE SET
             jenis_dokumen_id = EXCLUDED.jenis_dokumen_id,
             nama_file = EXCLUDED.nama_file,
             file_url = EXCLUDED.file_url,
             status_verifikasi = 'PENDING',
             mime_type = EXCLUDED.mime_type,
             ukuran_byte = EXCLUDED.ukuran_byte,
             diunggah_pada = NOW()
           WHERE dokumen_pendaftaran_ppdb.status_verifikasi <> 'VERIFIED'`,
          [
            incompleteDuplicate.id,
            claim.docTypeId,
            claim.docType,
            claim.fileName,
            claim.key,
            claim.mimeType,
            claim.size,
          ],
        );
      }
      await client.query("COMMIT");
      return c.json({
        id: incompleteDuplicate.id,
        applicationNumber: incompleteDuplicate.applicationNumber,
        duplicate: true,
      }, 200);
    }

    let guardianId: string;
    if (registration.guardianNik) {
      const existingGuardian = await client.query(
        `SELECT id::text, nomor_hp FROM wali_siswa WHERE nik = $1 LIMIT 1 FOR UPDATE`,
        [registration.guardianNik],
      );
      if (existingGuardian.rows[0]) {
        const existingPhone = canonicalPhone(String(existingGuardian.rows[0].nomor_hp ?? ""));
        if (existingPhone && existingPhone !== canonicalPhone(registration.whatsapp)) {
          await client.query("ROLLBACK");
          return c.json({
            error: "NIK orang tua/wali sudah terdaftar dengan nomor WhatsApp berbeda. Gunakan nomor WhatsApp terdaftar atau hubungi Admin PPDB.",
          }, 409);
        }
        await client.query(
          `UPDATE wali_siswa
           SET email = COALESCE(wali_siswa.email, $2),
               alamat = COALESCE(wali_siswa.alamat, $3),
               nama_ayah = COALESCE(wali_siswa.nama_ayah, $4),
               nama_ibu = COALESCE(wali_siswa.nama_ibu, $5),
               nomor_kk = COALESCE(wali_siswa.nomor_kk, $6),
               nik_ayah = COALESCE(wali_siswa.nik_ayah, $7),
               nik_ibu = COALESCE(wali_siswa.nik_ibu, $8),
               pekerjaan = COALESCE($9, wali_siswa.pekerjaan),
               pekerjaan_ayah = COALESCE($9, wali_siswa.pekerjaan_ayah),
               pekerjaan_ibu = COALESCE($10, wali_siswa.pekerjaan_ibu),
               pendapatan_bulanan = COALESCE($11, wali_siswa.pendapatan_bulanan),
               diperbarui_pada = NOW()
           WHERE id = $1`,
          [
            existingGuardian.rows[0].id,
            registration.email,
            registration.guardianAddress,
            registration.parentFather,
            registration.parentMother,
            registration.familyCardNumber,
            registration.fatherNik,
            registration.motherNik,
            registration.fatherOccupation,
            registration.motherOccupation,
            registration.monthlyIncome,
          ],
        );
        guardianId = String(existingGuardian.rows[0].id);
      } else {
        const insertedGuardian = await client.query(
          `INSERT INTO wali_siswa (
             nama_lengkap, nik, nomor_hp, email, alamat, nama_ayah, nama_ibu,
             nomor_kk, nik_ayah, nik_ibu, pekerjaan, pekerjaan_ayah, pekerjaan_ibu, pendapatan_bulanan
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           RETURNING id::text`,
          [
            registration.guardianName,
            registration.guardianNik,
            registration.whatsapp,
            registration.email,
            registration.guardianAddress,
            registration.parentFather,
            registration.parentMother,
            registration.familyCardNumber,
            registration.fatherNik,
            registration.motherNik,
            registration.fatherOccupation ?? registration.motherOccupation,
            registration.fatherOccupation,
            registration.motherOccupation,
            registration.monthlyIncome,
          ],
        );
        guardianId = String(insertedGuardian.rows[0].id);
      }
    } else {
      const insertedGuardian = await client.query(
        `INSERT INTO wali_siswa (
           nama_lengkap, nik, nomor_hp, email, alamat, nama_ayah, nama_ibu,
           nomor_kk, nik_ayah, nik_ibu, pekerjaan, pekerjaan_ayah, pekerjaan_ibu, pendapatan_bulanan
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING id::text`,
        [
          registration.guardianName,
          null,
          registration.whatsapp,
          registration.email,
          registration.guardianAddress,
          registration.parentFather,
          registration.parentMother,
          registration.familyCardNumber,
          registration.fatherNik,
          registration.motherNik,
          registration.fatherOccupation ?? registration.motherOccupation,
          registration.fatherOccupation,
          registration.motherOccupation,
          registration.monthlyIncome,
        ],
      );
      guardianId = String(insertedGuardian.rows[0].id);
    }
    const guardian = { rows: [{ id: guardianId }] };

    const educationLevel = await client.query(
      "SELECT id FROM tingkat_pendidikan WHERE kode = $1 AND status = 'ACTIVE' LIMIT 1",
      [levelCode],
    );
    if (!educationLevel.rows[0]) {
      await client.query("ROLLBACK");
      return c.json({ error: "Jenjang pendidikan belum tersedia pada master data.", code: "EDUCATION_LEVEL_NOT_FOUND" }, 409);
    }

    const initialMetadataObj: Record<string, unknown> = {
      notificationPreferences: registration.notificationPreferences,
      fatherOccupation: registration.fatherOccupation,
      motherOccupation: registration.motherOccupation,
      monthlyIncome: registration.monthlyIncome,
      rt: registration.rt,
      rw: registration.rw,
      kelurahan: registration.kelurahan,
      kecamatan: registration.kecamatan,
      kabupatenKota: registration.kabupatenKota,
      provinsi: registration.provinsi,
      kodePos: registration.kodePos,
      latitude: registration.latitude,
      longitude: registration.longitude,
      locationMapsUrl: registration.locationMapsUrl,
    };
    if (Object.keys(sanitizedCustomFields).length > 0) {
      initialMetadataObj.customFields = sanitizedCustomFields;
    }
    const initialMetadata = JSON.stringify(initialMetadataObj);

    const number = applicationNumber(registration.program);
    const application = await client.query(
      `INSERT INTO pendaftaran_ppdb (
         periode_ppdb_id,
         gelombang_ppdb_id,
         wali_utama_id,
         nomor_pendaftaran,
         nama_lengkap,
         jenis_kelamin,
         tempat_lahir,
         tanggal_lahir,
         alamat,
         rt,
         rw,
         kelurahan,
         kecamatan,
         kabupaten_kota,
         provinsi,
         kode_pos,
         latitude,
         longitude,
         lokasi_maps_url,
         nik_calon_siswa,
         asal_sekolah,
         program_tujuan,
         jalur_pendaftaran,
         catatan_kesehatan,
         tingkat_pendidikan_id,
         nomor_kk,
         data_tambahan,
         status,
         tanggal_daftar
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7, $8, $9,
         $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
         $20, $21, $22, $23, $24, $25, $26, $27::jsonb, 'SUBMITTED', NOW()
       )
       RETURNING id, dibuat_pada`,
      [
        period.rows[0].id,
        resolvedWaveId,
        guardian.rows[0].id,
        number,
        registration.name,
        registration.gender,
        registration.birthPlace,
        registration.birthDate,
        registration.address ?? registration.guardianAddress,
        registration.rt,
        registration.rw,
        registration.kelurahan,
        registration.kecamatan,
        registration.kabupatenKota,
        registration.provinsi,
        registration.kodePos,
        registration.latitude,
        registration.longitude,
        registration.locationMapsUrl,
        registration.nik,
        registration.previousSchool,
        registration.program,
        registration.track,
        registration.medicalNotes,
        educationLevel.rows[0].id,
        registration.familyCardNumber,
        initialMetadata,
      ],
    );

    if (registration.parentFather) {
      await client.query(
        `INSERT INTO wali_pendaftaran_ppdb (
           pendaftaran_ppdb_id, nik, nama_lengkap, hubungan, nomor_hp, email, pekerjaan, pendapatan_bulanan, alamat, wali_utama
         ) VALUES ($1, $2, $3, 'AYAH', $4, $5, $6, $7, $8, TRUE)`,
        [
          application.rows[0].id,
          registration.fatherNik,
          registration.parentFather,
          registration.whatsapp,
          registration.email,
          registration.fatherOccupation,
          registration.monthlyIncome,
          registration.guardianAddress ?? registration.address,
        ],
      );
    }
    if (registration.parentMother) {
      await client.query(
        `INSERT INTO wali_pendaftaran_ppdb (
           pendaftaran_ppdb_id, nik, nama_lengkap, hubungan, nomor_hp, email, pekerjaan, pendapatan_bulanan, alamat, wali_utama
         ) VALUES ($1, $2, $3, 'IBU', $4, $5, $6, $7, $8, $9)`,
        [
          application.rows[0].id,
          registration.motherNik,
          registration.parentMother,
          registration.whatsapp,
          registration.email,
          registration.motherOccupation,
          registration.monthlyIncome,
          registration.guardianAddress ?? registration.address,
          !registration.parentFather,
        ],
      );
    }

    for (const claim of stagedClaimsList) {
      await client.query(
        `INSERT INTO dokumen_pendaftaran_ppdb (
           pendaftaran_ppdb_id, jenis_dokumen_id, kode_jenis_dokumen, nama_file, file_url,
           status_verifikasi, mime_type, ukuran_byte
         ) VALUES ($1, $2, $3, $4, $5, 'PENDING', $6, $7)
         ON CONFLICT (pendaftaran_ppdb_id, kode_jenis_dokumen) DO UPDATE SET
           jenis_dokumen_id = EXCLUDED.jenis_dokumen_id,
           nama_file = EXCLUDED.nama_file,
           file_url = EXCLUDED.file_url,
           status_verifikasi = 'PENDING',
           mime_type = EXCLUDED.mime_type,
           ukuran_byte = EXCLUDED.ukuran_byte,
           diunggah_pada = NOW()`,
        [
          application.rows[0].id,
          claim.docTypeId,
          claim.docType,
          claim.fileName,
          claim.key,
          claim.mimeType,
          claim.size,
        ],
      );
    }

    await client.query(
      `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan)
       VALUES ($1, NULL, 'SUBMITTED', $2)`,
      [
        application.rows[0].id,
        `Dikirim lengkap beserta ${stagedClaimsList.length} berkas persyaratan dari formulir PPDB web informasi`,
      ],
    );

    await client.query("COMMIT");
    return c.json({
      id: application.rows[0].id,
      applicationNumber: number,
      submittedAt: application.rows[0].dibuat_pada,
      documentCount: stagedClaimsList.length,
    }, 201);
  } catch (error) {
    await client.query("ROLLBACK");
    if ((error as { code?: string })?.code === "23505") {
      return c.json(
        { error: "Data NIK atau nomor pendaftaran sudah terdaftar pada sistem.", code: "DUPLICATE_ENTRY" },
        409,
      );
    }
    console.error("[ppdb:create]", error);
    return c.json({ error: "Pendaftaran belum dapat disimpan. Silakan coba lagi.", code: "INTERNAL_ERROR" }, 500);
  } finally {
    client.release();
  }
});

const cmsMediaMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
]);

const FINALIZED_PPDB_STATUSES = new Set(["ACCEPTED", "COMPLETED", "REJECTED"]);

async function resolveDocumentTypeId(documentTypeCode: string): Promise<{ id: string; name: string } | null> {
  const res = await pool.query(
    `SELECT id::text, nama AS name FROM jenis_dokumen_ppdb WHERE kode = $1 AND status = 'ACTIVE' AND status_aktif = TRUE LIMIT 1`,
    [documentTypeCode],
  );
  if (!res.rows[0]?.id) return null;
  return { id: String(res.rows[0].id), name: String(res.rows[0].name || documentTypeCode) };
}

async function storeApplicationDocument(params: {
  applicationId: string;
  applicationNumber: string;
  currentStatus: string;
  documentType: string;
  documentTypeId: string;
  documentTypeName: string;
  file: File;
  bytes: Uint8Array;
  detectedMime?: string;
  isRevisionUpload: boolean;
}) {
  const effectiveMime = params.detectedMime || params.file.type || "application/octet-stream";
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120) || "document";
  const objectKey = `registrations/${params.applicationId}/${params.documentType}/${randomUUID()}-${safeName}`;
  const previous = await pool.query(
    "SELECT file_url FROM dokumen_pendaftaran_ppdb WHERE pendaftaran_ppdb_id = $1 AND kode_jenis_dokumen = $2",
    [params.applicationId, params.documentType],
  );

  try {
    await s3.send(new PutObjectCommand({
      Bucket: "ppdb-documents",
      Key: objectKey,
      Body: params.bytes,
      ContentType: effectiveMime,
      Metadata: { applicationId: params.applicationId, documentType: params.documentType },
    }));
    const saved = await pool.query(
      `INSERT INTO dokumen_pendaftaran_ppdb (
         pendaftaran_ppdb_id, jenis_dokumen_id, kode_jenis_dokumen, nama_file, file_url,
         status_verifikasi, mime_type, ukuran_byte
       ) VALUES ($1, $2, $3, $4, $5, 'PENDING', $6, $7)
       ON CONFLICT (pendaftaran_ppdb_id, kode_jenis_dokumen) DO UPDATE SET
         jenis_dokumen_id = EXCLUDED.jenis_dokumen_id,
         nama_file = EXCLUDED.nama_file,
         file_url = EXCLUDED.file_url,
         status_verifikasi = 'PENDING',
         catatan_verifikasi = NULL,
         diverifikasi_oleh = NULL,
         diverifikasi_pada = NULL,
         mime_type = EXCLUDED.mime_type,
         ukuran_byte = EXCLUDED.ukuran_byte,
         diunggah_pada = NOW()
       RETURNING id::text AS id, kode_jenis_dokumen AS type, nama_file AS "fileName",
                 status_verifikasi AS status, catatan_verifikasi AS note`,
      [
        params.applicationId,
        params.documentTypeId,
        params.documentType,
        safeName,
        objectKey,
        effectiveMime,
        params.file.size,
      ],
    );
    let applicationStatus = params.currentStatus;
    if (params.isRevisionUpload) {
      const remainingRev = await pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM dokumen_pendaftaran_ppdb
         WHERE pendaftaran_ppdb_id = $1
           AND status_verifikasi IN ('NEEDS_REVISION', 'REJECTED')`,
        [params.applicationId],
      );
      const pendingRevisionCount = Number(remainingRev.rows[0]?.cnt ?? 0);
      const currentApp = await pool.query(
        `SELECT dokumen_kurang FROM pendaftaran_ppdb WHERE id = $1`,
        [params.applicationId],
      );
      const prevMissing = Array.isArray(currentApp.rows[0]?.dokumen_kurang)
        ? (currentApp.rows[0].dokumen_kurang as string[])
        : [];
      const docTypeLower = params.documentType.toLowerCase();
      const docNameLower = params.documentTypeName.toLowerCase();
      const nextMissing = prevMissing.filter((item) => {
        const val = String(item).trim().toLowerCase();
        return (
          val !== docTypeLower &&
          val !== docNameLower &&
          !val.includes(docNameLower) &&
          !docNameLower.includes(val)
        );
      });

      if (params.currentStatus === "NEEDS_REVISION" && pendingRevisionCount === 0 && nextMissing.length === 0) {
        applicationStatus = "SUBMITTED";
        await pool.query(
          `UPDATE pendaftaran_ppdb
           SET status = 'SUBMITTED',
               dokumen_kurang = '[]'::jsonb,
               catatan_verifikasi = 'Wali murid telah mengunggah ulang berkas perbaikan. Menunggu verifikasi ulang admin.',
               diperbarui_pada = NOW()
           WHERE id = $1`,
          [params.applicationId],
        );
        await pool.query(
          `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan)
           VALUES ($1, $2, 'SUBMITTED', $3)`,
          [
            params.applicationId,
            params.currentStatus,
            `Wali murid mengunggah ulang berkas ${params.documentTypeName}; seluruh berkas revisi siap diverifikasi ulang.`,
          ],
        );
      } else {
        await pool.query(
          `UPDATE pendaftaran_ppdb
           SET dokumen_kurang = $2::jsonb,
               diperbarui_pada = NOW()
           WHERE id = $1`,
          [params.applicationId, JSON.stringify(nextMissing)],
        );
        await pool.query(
          `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan)
           VALUES ($1, $2, $2, $3)`,
          [
            params.applicationId,
            params.currentStatus,
            `Wali murid mengunggah ulang berkas ${params.documentTypeName}.`,
          ],
        );
      }
    }
    const oldKey = previous.rows[0]?.file_url as string | undefined;
    if (oldKey && oldKey !== objectKey) {
      await s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: oldKey })).catch((error) => {
        console.error("[ppdb:document-cleanup]", error);
      });
    }
    return { document: saved.rows[0], applicationStatus };
  } catch (error) {
    console.error("[ppdb:document-upload]", error);
    await s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: objectKey })).catch(() => undefined);
    throw error;
  }
}

app.post("/registrations/:id/documents", async (c) => {
  const rl = checkRateLimit("ppdb_doc_upload", clientIp(c.req.raw), 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak unggahan berkas. Tunggu beberapa menit lalu coba lagi." }, 429);
  }
  if (!process.env.AWS_ENDPOINT_URL_S3) return c.json({ error: "Penyimpanan berkas belum tersedia." }, 503);
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: "ID pendaftaran tidak valid." }, 400);
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (contentLength > 6 * 1024 * 1024) return c.json({ error: "Ukuran berkas maksimal 5 MB." }, 413);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Form berkas tidak valid." }, 400);
  }

  const applicationNumberValue = cleanText(form.get("applicationNumber"), 80);
  const phone = cleanText(form.get("phone"), 30);
  const phoneCanon = canonicalPhone(phone);
  const documentType = cleanText(form.get("documentType"), 50).toUpperCase();
  const file = form.get("file");
  if (!applicationNumberValue || phoneCanon.length < 9) {
    return c.json({ error: "Nomor pendaftaran dan WhatsApp wajib diisi." }, 400);
  }
  const docTypeMeta = await resolveDocumentTypeId(documentType);
  if (!docTypeMeta) return c.json({ error: "Jenis berkas tidak dikenal atau nonaktif." }, 400);
  if (!(file instanceof File) || file.size === 0) return c.json({ error: `Berkas ${docTypeMeta.name} wajib dipilih.` }, 400);
  if (file.size > 5 * 1024 * 1024) return c.json({ error: `Ukuran berkas ${docTypeMeta.name} maksimal 5 MB.` }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectBinaryMime(bytes, false);
  if (!detectedMime) {
    return c.json({ error: `Berkas ${docTypeMeta.name} harus berformat PDF, JPG, PNG, atau WebP yang sah.` }, 415);
  }

  const candidates = await pool.query(
    `SELECT a.id, a.status, g.nomor_hp
     FROM pendaftaran_ppdb a
     JOIN wali_siswa g ON g.id = a.wali_utama_id
     WHERE a.id = $1 AND a.nomor_pendaftaran = $2`,
    [id, applicationNumberValue],
  );
  const matched = candidates.rows.find((row) => canonicalPhone(String(row.nomor_hp ?? "")) === phoneCanon);
  if (!matched) return c.json({ error: "Pendaftaran tidak ditemukan." }, 404);
  if (FINALIZED_PPDB_STATUSES.has(String(matched.status))) {
    return c.json({ error: "Pendaftaran sudah ditetapkan sehingga berkas tidak dapat diubah." }, 409);
  }

  const existingDoc = await pool.query(
    `SELECT status_verifikasi FROM dokumen_pendaftaran_ppdb WHERE pendaftaran_ppdb_id = $1 AND kode_jenis_dokumen = $2 LIMIT 1`,
    [id, documentType],
  );
  if (existingDoc.rows[0]?.status_verifikasi === "VERIFIED") {
    return c.json({ error: "Berkas ini sudah dinyatakan sah dan tidak dapat ditimpa." }, 409);
  }

  try {
    const result = await storeApplicationDocument({
      applicationId: id,
      applicationNumber: applicationNumberValue,
      currentStatus: String(matched.status),
      documentType,
      documentTypeId: docTypeMeta.id,
      documentTypeName: docTypeMeta.name,
      file,
      bytes,
      detectedMime,
      isRevisionUpload: false,
    });
    return c.json(result, 201);
  } catch {
    return c.json({ error: "Berkas belum dapat disimpan. Silakan coba lagi." }, 500);
  }
});

app.post("/status/:applicationNumber/documents", async (c) => {
  const rl = checkRateLimit("ppdb_doc_upload", clientIp(c.req.raw), 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak unggahan berkas. Tunggu beberapa menit lalu coba lagi." }, 429);
  }
  if (!process.env.AWS_ENDPOINT_URL_S3) return c.json({ error: "Penyimpanan berkas belum tersedia." }, 503);
  const applicationNumberValue = cleanText(c.req.param("applicationNumber"), 80);
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (contentLength > 6 * 1024 * 1024) return c.json({ error: "Ukuran berkas maksimal 5 MB." }, 413);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Form berkas tidak valid." }, 400);
  }

  const phone = cleanText(form.get("phone"), 30);
  const phoneCanon = canonicalPhone(phone);
  const documentType = cleanText(form.get("documentType"), 50).toUpperCase();
  const file = form.get("file");

  if (!applicationNumberValue || phoneCanon.length < 9) {
    return c.json({ error: "Nomor pendaftaran dan WhatsApp wajib diisi." }, 400);
  }
  const docTypeMeta = await resolveDocumentTypeId(documentType);
  if (!docTypeMeta) return c.json({ error: "Jenis berkas tidak dikenal atau nonaktif." }, 400);
  if (!(file instanceof File) || file.size === 0) return c.json({ error: `Berkas ${docTypeMeta.name} wajib dipilih.` }, 400);
  if (file.size > 5 * 1024 * 1024) return c.json({ error: `Ukuran berkas ${docTypeMeta.name} maksimal 5 MB.` }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectBinaryMime(bytes, false);
  if (!detectedMime) {
    return c.json({ error: `Berkas ${docTypeMeta.name} harus berformat PDF, JPG, PNG, atau WebP yang sah.` }, 415);
  }

  const candidates = await pool.query(
    `SELECT a.id::text, a.status, g.nomor_hp
     FROM pendaftaran_ppdb a
     JOIN wali_siswa g ON g.id = a.wali_utama_id
     WHERE a.nomor_pendaftaran = $1`,
    [applicationNumberValue],
  );
  const matched = candidates.rows.find((row) => canonicalPhone(String(row.nomor_hp ?? "")) === phoneCanon);
  if (!matched) return c.json({ error: "Data pendaftaran tidak ditemukan." }, 404);
  const appStatus = String(matched.status);
  if (!["SUBMITTED", "NEEDS_REVISION"].includes(appStatus)) {
    return c.json(
      {
        error: FINALIZED_PPDB_STATUSES.has(appStatus)
          ? "Pendaftaran sudah ditetapkan sehingga berkas tidak dapat diubah."
          : "Tahap verifikasi berkas sudah selesai sehingga berkas tidak dapat diubah.",
      },
      409,
    );
  }

  const existingDoc = await pool.query(
    `SELECT status_verifikasi FROM dokumen_pendaftaran_ppdb WHERE pendaftaran_ppdb_id = $1 AND kode_jenis_dokumen = $2 LIMIT 1`,
    [String(matched.id), documentType],
  );
  const existingStatus = existingDoc.rows[0]?.status_verifikasi as string | undefined;
  if (existingStatus === "VERIFIED") {
    return c.json({ error: "Dokumen ini sudah dinyatakan sah dan tidak perlu diunggah ulang." }, 409);
  }

  const docNeedsReupload = existingStatus === "NEEDS_REVISION" || existingStatus === "REJECTED" || !existingStatus;
  if (!["SUBMITTED", "NEEDS_REVISION"].includes(appStatus) && !docNeedsReupload) {
    return c.json({ error: "Berkas ini tidak dalam status perlu perbaikan." }, 409);
  }

  try {
    const result = await storeApplicationDocument({
      applicationId: String(matched.id),
      applicationNumber: applicationNumberValue,
      currentStatus: appStatus,
      documentType,
      documentTypeId: docTypeMeta.id,
      documentTypeName: docTypeMeta.name,
      file,
      bytes,
      detectedMime,
      isRevisionUpload: true,
    });
    return c.json(result, 201);
  } catch {
    return c.json({ error: "Berkas belum dapat diunggah ulang. Silakan coba lagi." }, 500);
  }
});

app.get("/registrations/:id/documents/:documentId", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const id = c.req.param("id");
  const documentId = c.req.param("documentId");
  if (![id, documentId].every((value) => /^[0-9a-f-]{36}$/i.test(value))) {
    return c.json({ error: "ID berkas tidak valid." }, 400);
  }
  const result = await pool.query(
    `SELECT file_url, nama_file FROM dokumen_pendaftaran_ppdb
     WHERE id = $1 AND pendaftaran_ppdb_id = $2`,
    [documentId, id],
  );
  if (!result.rows[0]) return c.json({ error: "Berkas tidak ditemukan." }, 404);
  try {
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: "ppdb-documents",
        Key: result.rows[0].file_url,
        ResponseContentDisposition: `inline; filename="${String(result.rows[0].nama_file).replace(/["\\]/g, "-")}"`,
      }),
      { expiresIn: 300 },
    );
    return c.json({ url, expiresIn: 300 });
  } catch (error) {
    console.error("[ppdb:document-url]", error);
    return c.json({ error: "Berkas belum dapat dibuka." }, 500);
  }
});

app.patch("/registrations/:id/documents/:documentId", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const id = c.req.param("id");
  const documentId = c.req.param("documentId");
  if (![id, documentId].every((value) => /^[0-9a-f-]{36}$/i.test(value))) {
    return c.json({ error: "ID berkas tidak valid." }, 400);
  }
  const body = await c.req.json<{ status?: unknown; note?: unknown }>().catch(() => null);
  const status = cleanText(body?.status, 30).toUpperCase();
  if (!new Set(["VERIFIED", "REJECTED", "NEEDS_REVISION"]).has(status)) {
    return c.json({ error: "Status verifikasi berkas tidak valid." }, 400);
  }

  const appCheck = await pool.query<{ status: string; dokumen_kurang: unknown }>(
    `SELECT status, dokumen_kurang FROM pendaftaran_ppdb WHERE id = $1 LIMIT 1`,
    [id],
  );
  if (!appCheck.rows[0]) {
    return c.json({ error: "Data pendaftaran tidak ditemukan." }, 404);
  }
  const currentAppStatus = String(appCheck.rows[0].status);
  if (!["SUBMITTED", "NEEDS_REVISION"].includes(currentAppStatus)) {
    return c.json(
      { error: "Tahap verifikasi berkas sudah selesai sehingga status berkas tidak dapat diubah pada tahap ini." },
      409,
    );
  }

  const actor = actorId(c.req.raw);
  const cleanedNote = cleanText(body?.note, 1000) || null;
  const result = await pool.query(
    `UPDATE dokumen_pendaftaran_ppdb
     SET status_verifikasi = $3, catatan_verifikasi = $4,
         diverifikasi_oleh = $5, diverifikasi_pada = NOW()
     WHERE id = $1 AND pendaftaran_ppdb_id = $2
     RETURNING id::text AS id, kode_jenis_dokumen AS type, nama_file AS "fileName",
               status_verifikasi AS status, catatan_verifikasi AS note`,
    [documentId, id, status, cleanedNote, actor],
  );
  if (!result.rows[0]) return c.json({ error: "Berkas tidak ditemukan." }, 404);

  if (status === "NEEDS_REVISION" && currentAppStatus === "SUBMITTED") {
    await pool.query(
      `UPDATE pendaftaran_ppdb
       SET status = 'NEEDS_REVISION',
           catatan_verifikasi = COALESCE($2, catatan_verifikasi),
           diperbarui_pada = NOW()
       WHERE id = $1`,
      [id, cleanedNote],
    );
    await pool.query(
      `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan, diubah_oleh)
       VALUES ($1, 'SUBMITTED', 'NEEDS_REVISION', $2, $3)`,
      [id, cleanedNote || "Berkas ditandai perlu perbaikan.", actor],
    );
  } else if (status === "VERIFIED" && currentAppStatus === "NEEDS_REVISION") {
    const remainingRev = await pool.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM dokumen_pendaftaran_ppdb
       WHERE pendaftaran_ppdb_id = $1
         AND status_verifikasi IN ('NEEDS_REVISION', 'REJECTED')`,
      [id],
    );
    const missingArr = Array.isArray(appCheck.rows[0].dokumen_kurang) ? appCheck.rows[0].dokumen_kurang : [];
    if (Number(remainingRev.rows[0]?.cnt ?? 0) === 0 && missingArr.length === 0) {
      await pool.query(
        `UPDATE pendaftaran_ppdb
         SET status = 'SUBMITTED',
             diperbarui_pada = NOW()
         WHERE id = $1`,
        [id],
      );
    }
  }

  const application = await findApplication(pool, id);
  return c.json({ document: result.rows[0], application });
});

app.get("/registrations", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  try {
    const result = await pool.query(`${applicationSelect} ORDER BY a.dibuat_pada DESC`);
    return c.json({ applications: result.rows });
  } catch (error) {
    console.error("[ppdb:list]", error);
    return c.json({ error: "Data pendaftaran belum dapat dimuat." }, 500);
  }
});

app.get("/status/:applicationNumber", async (c) => {
  const rl = checkRateLimit("ppdb_status_lookup", clientIp(c.req.raw), 35, 5 * 60 * 1000);
  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    return c.json({ error: "Terlalu banyak pencarian status. Tunggu beberapa menit lalu coba lagi." }, 429);
  }
  const applicationNumber = cleanText(c.req.param("applicationNumber"), 80);
  const phone = cleanText(c.req.query("phone"), 30);
  const phoneCanon = canonicalPhone(phone);
  if (!applicationNumber || phoneCanon.length < 9) {
    return c.json({ error: "Nomor pendaftaran dan WhatsApp wajib diisi." }, 400);
  }
  const [result, docTypesRes] = await Promise.all([
    pool.query(`${applicationSelect} WHERE a.nomor_pendaftaran = $1`, [applicationNumber]),
    pool.query(`
      SELECT kode AS code, nama AS name, wajib AS "isRequired", deskripsi AS description
      FROM jenis_dokumen_ppdb
      WHERE status = 'ACTIVE' AND status_aktif = TRUE
      ORDER BY urutan ASC, wajib DESC, kode ASC
    `),
  ]);
  const row = result.rows.find((candidate) => canonicalPhone(String(candidate.teleponWali ?? "")) === phoneCanon);
  if (!row) return c.json({ error: "Data pendaftaran tidak ditemukan." }, 404);
  return c.json({
    id: row.id,
    applicationNumber: row.noPendaftaran,
    candidateName: row.nama,
    program: row.program || null,
    academicYear: row.academicYear || null,
    jalur: row.jalur,
    nisn: row.nisn || null,
    nitkm: row.nitkm || null,
    status: row.statusSeleksi,
    databaseStatus: row.databaseStatus,
    verificationNote: row.verificationNote,
    missingDocuments: row.missingDocuments,
    decisionNote: row.keterangan,
    className: row.kelasTujuan || null,
    interviewScheduledAt: row.interviewScheduledAt || null,
    interviewLocation: row.interviewLocation || null,
    generalInterviewScheduledAt: row.generalInterviewScheduledAt || null,
    generalInterviewLocation: row.generalInterviewLocation || null,
    generalInterviewNote: row.generalInterviewNote || null,
    skemaBiaya: row.skemaBiaya || null,
    catatanBiaya: row.catatanBiaya || null,
    documents: row.documents ?? [],
    documentTypes: docTypesRes.rows,
    statusHistory: row.statusHistory ?? [],
    notificationPreferences: row.notificationPreferences ?? { whatsapp: true, email: false },
    lastNotification: row.lastNotification ?? null,
    updatedAt: row.tanggalDaftar,
  });
});

app.post("/interview-schedule/general", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const body = await c.req.json<{
    periodId?: unknown;
    scheduledAt?: unknown;
    location?: unknown;
    note?: unknown;
    applyToReady?: unknown;
  }>();

  const scheduledAt = cleanText(body.scheduledAt, 60);
  const location = cleanText(body.location, 180) || "KB & TK Internasional Al Mustam";
  const note = cleanText(body.note, 500) || null;
  const applyToReady = body.applyToReady !== false;
  const actor = actorId(c.req.raw);

  if (!scheduledAt || Number.isNaN(Date.parse(scheduledAt))) {
    return c.json({ error: "Tanggal dan waktu jadwal wawancara umum wajib diisi." }, 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const requestedPeriodId = cleanText(body.periodId, 60);
    const periodRes = /^[0-9a-f-]{36}$/i.test(requestedPeriodId)
      ? await client.query(
          "SELECT id::text, nama FROM periode_ppdb WHERE id = $1::uuid LIMIT 1 FOR UPDATE",
          [requestedPeriodId],
        )
      : await client.query(
          `SELECT id::text, nama
           FROM periode_ppdb
           WHERE status IN ('OPEN', 'DRAFT')
           ORDER BY CASE WHEN status = 'OPEN' THEN 0 ELSE 1 END, tanggal_mulai DESC
           LIMIT 1 FOR UPDATE`,
        );

    const period = periodRes.rows[0];
    if (!period) {
      await client.query("ROLLBACK");
      return c.json({ error: "Periode PPDB aktif tidak ditemukan." }, 404);
    }

    await client.query(
      `UPDATE periode_ppdb
       SET jadwal_wawancara_umum = $2::timestamptz,
           lokasi_wawancara_umum = $3,
           catatan_wawancara_umum = $4,
           diperbarui_pada = NOW()
       WHERE id = $1::uuid`,
      [period.id, scheduledAt, location, note],
    );

    let scheduledCount = 0;
    if (applyToReady) {
      const candidates = await client.query(
        `SELECT a.id::text, a.status
         FROM pendaftaran_ppdb a
         LEFT JOIN wawancara_ppdb w ON w.pendaftaran_ppdb_id = a.id
         WHERE a.periode_ppdb_id = $1::uuid
           AND (
             a.status = 'UNDER_REVIEW'
             OR (a.status = 'INTERVIEW_SCHEDULED' AND COALESCE(w.status, 'SCHEDULED') <> 'COMPLETED')
           )
         FOR UPDATE OF a`,
        [period.id],
      );

      const historyNote = note
        ? `Jadwal wawancara umum ditetapkan: ${location} (${note})`
        : `Jadwal wawancara umum ditetapkan di ${location}.`;
      const metaPatch = JSON.stringify({ scheduledAt, location, generalSchedule: true });

      for (const cand of candidates.rows) {
        await client.query(
          `INSERT INTO wawancara_ppdb (
             pendaftaran_ppdb_id, jadwal_wawancara, lokasi, pewawancara_id, status
           ) VALUES ($1::uuid, $2::timestamptz, $3, $4, 'SCHEDULED')
           ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
             jadwal_wawancara = EXCLUDED.jadwal_wawancara,
             lokasi = EXCLUDED.lokasi,
             pewawancara_id = COALESCE(EXCLUDED.pewawancara_id, wawancara_ppdb.pewawancara_id),
             status = 'SCHEDULED',
             diperbarui_pada = NOW()`,
          [cand.id, scheduledAt, location, actor],
        );

        await client.query(
          `UPDATE pendaftaran_ppdb
           SET status = 'INTERVIEW_SCHEDULED',
               catatan_keputusan = $2,
               data_tambahan = data_tambahan || $3::jsonb,
               diperbarui_pada = NOW()
           WHERE id = $1::uuid`,
          [cand.id, historyNote, metaPatch],
        );

        if (cand.status !== "INTERVIEW_SCHEDULED") {
          await client.query(
            `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan, diubah_oleh)
             VALUES ($1::uuid, $2, 'INTERVIEW_SCHEDULED', $3, $4)`,
            [cand.id, cand.status, historyNote, actor],
          );
        }
        scheduledCount += 1;
      }
    }

    await client.query("COMMIT");
    return c.json({
      ok: true,
      periodId: period.id,
      scheduledCount,
      generalSchedule: {
        scheduledAt,
        location,
        note,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("[ppdb:general-interview]", error);
    return c.json({ error: "Jadwal wawancara umum belum dapat disimpan." }, 500);
  } finally {
    client.release();
  }
});

app.patch("/registrations/:id", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: "ID pendaftaran tidak valid." }, 400);

  const body = await c.req.json<{
    action?: "VERIFY" | "SCHEDULE_INTERVIEW" | "COMPLETE_INTERVIEW" | "DECIDE" | "PLACE" | "UPDATE_PROFILE";
    status?: string;
    decisionNote?: string;
    metadata?: Record<string, unknown>;
    missingDocuments?: string[];
  }>();
  const allowedStatuses = new Set([
    "SUBMITTED",
    "UNDER_REVIEW",
    "NEEDS_REVISION",
    "INTERVIEW_SCHEDULED",
    "INTERVIEW_COMPLETED",
    "ACCEPTED",
    "REJECTED",
    "WAITLISTED",
  ]);
  if (
    !body.action ||
    (body.action !== "UPDATE_PROFILE" && (!body.status || !allowedStatuses.has(body.status)))
  ) {
    return c.json({ error: "Aksi dan status tidak valid." }, 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT status, wali_utama_id, gelombang_ppdb_id FROM pendaftaran_ppdb WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!current.rows[0]) {
      await client.query("ROLLBACK");
      return c.json({ error: "Pendaftaran tidak ditemukan." }, 404);
    }

    const previousStatus = current.rows[0].status as string;
    const guardianId = String(current.rows[0].wali_utama_id);
    const currentWaveId = current.rows[0].gelombang_ppdb_id as string | null;

    if (body.action === "UPDATE_PROFILE") {
      if (previousStatus === "COMPLETED") {
        await client.query("ROLLBACK");
        return c.json({ error: "Data santri yang sudah masuk rombel aktif diubah melalui menu Data Santri." }, 409);
      }
      const meta = body.metadata ?? {};
      const nextName = cleanText(meta.nama, 150);
      const nextGender = cleanText(meta.gender, 2).toUpperCase();
      const nextBirthDate = cleanText(meta.tanggalLahir, 10);
      const nextBirthPlace = cleanText(meta.tempatLahir, 100);
      const nextProgram = cleanText(meta.program, 100);
      const nextTrack = cleanText(meta.jalur, 80);
      const nextGuardianName = cleanText(meta.namaWali, 150);
      const nextPhone = cleanText(meta.teleponWali, 30).replace(/[^+\d]/g, "");
      const nextEmail = cleanText(meta.email, 255).toLowerCase();
      const nextFatherOcc = typeof meta.pekerjaanAyah === "string" ? cleanText(meta.pekerjaanAyah, 120) : undefined;
      const nextMotherOcc = typeof meta.pekerjaanIbu === "string" ? cleanText(meta.pekerjaanIbu, 120) : undefined;
      const nextMonthlyIncome = typeof meta.pendapatanBulanan === "string" ? cleanText(meta.pendapatanBulanan, 80) : undefined;
      const nextSkemaBiaya = typeof meta.skemaBiaya === "string" ? cleanText(meta.skemaBiaya, 100) : undefined;
      const nextCatatanBiaya = typeof meta.catatanBiaya === "string" ? cleanText(meta.catatanBiaya, 500) : undefined;
      const nextAlamat = typeof meta.alamat === "string" ? cleanText(meta.alamat, 1000) : undefined;
      const nextRt = typeof meta.rt === "string" ? cleanText(meta.rt, 10).replace(/\D/g, "") : undefined;
      const nextRw = typeof meta.rw === "string" ? cleanText(meta.rw, 10).replace(/\D/g, "") : undefined;
      const nextKelurahan = typeof meta.kelurahan === "string" ? cleanText(meta.kelurahan, 100) : undefined;
      const nextKecamatan = typeof meta.kecamatan === "string" ? cleanText(meta.kecamatan, 100) : undefined;
      const nextKabupatenKota = typeof meta.kabupatenKota === "string" ? cleanText(meta.kabupatenKota, 100) : undefined;
      const nextProvinsi = typeof meta.provinsi === "string" ? cleanText(meta.provinsi, 100) : undefined;
      const nextKodePos = typeof meta.kodePos === "string" ? cleanText(meta.kodePos, 10).replace(/\D/g, "") : undefined;
      const nextLokasiMapsUrl = typeof meta.lokasiMapsUrl === "string" ? cleanText(meta.lokasiMapsUrl, 500) : undefined;
      const parsedCoords = nextLokasiMapsUrl ? extractCoordsFromText(nextLokasiMapsUrl) : null;

      if (nextName && nextName.length < 2) {
        await client.query("ROLLBACK");
        return c.json({ error: "Nama calon santri minimal 2 karakter." }, 400);
      }
      if (nextGender && nextGender !== "L" && nextGender !== "P") {
        await client.query("ROLLBACK");
        return c.json({ error: "Jenis kelamin harus L atau P." }, 400);
      }
      if (nextBirthDate && !isPlausibleChildBirthDate(nextBirthDate)) {
        await client.query("ROLLBACK");
        return c.json({ error: "Tanggal lahir tidak valid untuk jenjang PAUD/TK." }, 400);
      }
      if (nextPhone && nextPhone.replace(/\D/g, "").length < 9) {
        await client.query("ROLLBACK");
        return c.json({ error: "Nomor WhatsApp wali tidak valid." }, 400);
      }
      if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
        await client.query("ROLLBACK");
        return c.json({ error: "Format alamat email tidak valid." }, 400);
      }
      if (nextKodePos && nextKodePos.length !== 5) {
        await client.query("ROLLBACK");
        return c.json({ error: "Kode pos harus terdiri dari 5 digit angka." }, 400);
      }

      const dbTrack =
        nextTrack === "Beasiswa Yatim 100%" || nextTrack === "Beasiswa Yatim & Dhuafa"
          ? "Beasiswa Yatim & Dhuafa"
          : nextTrack === "Reguler"
            ? "Reguler"
            : null;

      await client.query(
        `UPDATE pendaftaran_ppdb
         SET nama_lengkap = COALESCE(NULLIF($2, ''), nama_lengkap),
             jenis_kelamin = COALESCE(NULLIF($3, ''), jenis_kelamin),
             tanggal_lahir = COALESCE(NULLIF($4, '')::date, tanggal_lahir),
             tempat_lahir = CASE WHEN $5 <> '' THEN $5 ELSE tempat_lahir END,
             program_tujuan = COALESCE(NULLIF($6, ''), program_tujuan),
             jalur_pendaftaran = COALESCE($7, jalur_pendaftaran),
             alamat = CASE WHEN $8::boolean THEN NULLIF($9, '') ELSE alamat END,
             kelurahan = CASE WHEN $10::boolean THEN NULLIF($11, '') ELSE kelurahan END,
             kecamatan = CASE WHEN $12::boolean THEN NULLIF($13, '') ELSE kecamatan END,
             kabupaten_kota = CASE WHEN $14::boolean THEN NULLIF($15, '') ELSE kabupaten_kota END,
             lokasi_maps_url = CASE WHEN $16::boolean THEN NULLIF($17, '') ELSE lokasi_maps_url END,
             latitude = CASE WHEN $18::numeric IS NOT NULL THEN $18::numeric ELSE latitude END,
             longitude = CASE WHEN $19::numeric IS NOT NULL THEN $19::numeric ELSE longitude END,
             skema_penyesuaian_biaya = CASE WHEN $20::boolean THEN NULLIF($21, '') ELSE skema_penyesuaian_biaya END,
             catatan_penyesuaian_biaya = CASE WHEN $22::boolean THEN NULLIF($23, '') ELSE catatan_penyesuaian_biaya END,
             provinsi = CASE WHEN $24::boolean THEN NULLIF($25, '') ELSE provinsi END,
             rt = CASE WHEN $26::boolean THEN NULLIF($27, '') ELSE rt END,
             rw = CASE WHEN $28::boolean THEN NULLIF($29, '') ELSE rw END,
             kode_pos = CASE WHEN $30::boolean THEN NULLIF($31, '') ELSE kode_pos END,
             diperbarui_pada = NOW()
         WHERE id = $1`,
        [
          id,
          nextName,
          nextGender,
          nextBirthDate,
          nextBirthPlace,
          nextProgram,
          dbTrack,
          nextAlamat !== undefined,
          nextAlamat ?? "",
          nextKelurahan !== undefined,
          nextKelurahan ?? "",
          nextKecamatan !== undefined,
          nextKecamatan ?? "",
          nextKabupatenKota !== undefined,
          nextKabupatenKota ?? "",
          nextLokasiMapsUrl !== undefined,
          nextLokasiMapsUrl ?? "",
          parsedCoords?.lat ?? null,
          parsedCoords?.lng ?? null,
          nextSkemaBiaya !== undefined,
          nextSkemaBiaya ?? "",
          nextCatatanBiaya !== undefined,
          nextCatatanBiaya ?? "",
          nextProvinsi !== undefined,
          nextProvinsi ?? "",
          nextRt !== undefined,
          nextRt ? nextRt.padStart(3, "0").slice(-4) : "",
          nextRw !== undefined,
          nextRw ? nextRw.padStart(3, "0").slice(-4) : "",
          nextKodePos !== undefined,
          nextKodePos ?? "",
        ],
      );

      if (
        nextGuardianName ||
        nextPhone ||
        typeof meta.email === "string" ||
        nextFatherOcc !== undefined ||
        nextMotherOcc !== undefined ||
        nextMonthlyIncome !== undefined
      ) {
        await client.query(
          `UPDATE wali_siswa
           SET nama_lengkap = COALESCE(NULLIF($2, ''), nama_lengkap),
               nomor_hp = COALESCE(NULLIF($3, ''), nomor_hp),
               email = CASE WHEN $4::boolean THEN NULLIF($5, '') ELSE email END,
               pekerjaan_ayah = CASE WHEN $6::boolean THEN NULLIF($7, '') ELSE pekerjaan_ayah END,
               pekerjaan = CASE WHEN $6::boolean AND $7 <> '' THEN $7 ELSE pekerjaan END,
               pekerjaan_ibu = CASE WHEN $8::boolean THEN NULLIF($9, '') ELSE pekerjaan_ibu END,
               pendapatan_bulanan = CASE WHEN $10::boolean THEN NULLIF($11, '') ELSE pendapatan_bulanan END,
               diperbarui_pada = NOW()
           WHERE id = $1`,
          [
            guardianId,
            nextGuardianName,
            nextPhone,
            typeof meta.email === "string",
            nextEmail,
            nextFatherOcc !== undefined,
            nextFatherOcc ?? "",
            nextMotherOcc !== undefined,
            nextMotherOcc ?? "",
            nextMonthlyIncome !== undefined,
            nextMonthlyIncome ?? "",
          ],
        );
      }

      const actor = actorId(c.req.raw);
      const editNote = cleanText(body.decisionNote, 500) || "Data profil pendaftar dikoreksi oleh Admin PPDB.";
      await client.query(
        `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan, diubah_oleh)
         VALUES ($1, $2, $2, $3, $4)`,
        [id, previousStatus, editNote, actor],
      );
      const application = await findApplication(client, id);
      await client.query("COMMIT");
      return c.json({ application });
    }

    if (body.action === "VERIFY" && !["SUBMITTED", "NEEDS_REVISION"].includes(previousStatus)) {
      await client.query("ROLLBACK"); return c.json({ error: "Data ini sudah diverifikasi." }, 409);
    }
    if (body.action === "VERIFY" && !["UNDER_REVIEW", "NEEDS_REVISION"].includes(body.status!)) {
      await client.query("ROLLBACK"); return c.json({ error: "Hasil verifikasi tidak valid." }, 400);
    }
    if (body.action === "VERIFY" && body.status === "UNDER_REVIEW") {
      const requiredDocs = await getActiveRequiredDocumentTypes(client);
      if (requiredDocs.length > 0) {
        const uploadedRes = await client.query<{ kode_jenis_dokumen: string }>(
          `SELECT kode_jenis_dokumen
           FROM dokumen_pendaftaran_ppdb
           WHERE pendaftaran_ppdb_id = $1
             AND status_verifikasi <> 'REJECTED'`,
          [id],
        );
        const uploadedSet = new Set(uploadedRes.rows.map((r) => String(r.kode_jenis_dokumen)));
        const missingReq = requiredDocs.filter((d) => !uploadedSet.has(d.code)).map((d) => d.name);
        if (missingReq.length > 0) {
          await client.query("ROLLBACK");
          return c.json(
            {
              error: `Berkas wajib belum lengkap (${requiredDocs.length - missingReq.length}/${requiredDocs.length}). Berkas belum diunggah: ${missingReq.join(", ")}. Gunakan Minta Perbaikan terlebih dahulu.`,
            },
            409,
          );
        }
      }
    }
    if (body.action === "SCHEDULE_INTERVIEW" && !["UNDER_REVIEW", "INTERVIEW_SCHEDULED"].includes(previousStatus)) {
      await client.query("ROLLBACK"); return c.json({ error: "Wawancara hanya dapat dijadwalkan setelah berkas lengkap." }, 409);
    }
    if (body.action === "COMPLETE_INTERVIEW" && !["UNDER_REVIEW", "INTERVIEW_SCHEDULED"].includes(previousStatus)) {
      await client.query("ROLLBACK"); return c.json({ error: "Hasil observasi hanya dapat dicatat setelah berkas lengkap." }, 409);
    }
    if (body.action === "DECIDE" && !["INTERVIEW_COMPLETED", "WAITLISTED"].includes(previousStatus)) {
      await client.query("ROLLBACK"); return c.json({ error: "Calon siswa belum menunggu penetapan atau tidak berada di daftar tunggu." }, 409);
    }
    if (body.action === "DECIDE" && !["ACCEPTED", "REJECTED", "WAITLISTED"].includes(body.status!)) {
      await client.query("ROLLBACK"); return c.json({ error: "Hasil penetapan tidak valid." }, 400);
    }
    if (body.action === "DECIDE" && previousStatus === "WAITLISTED" && body.status === "WAITLISTED") {
      await client.query("ROLLBACK"); return c.json({ error: "Pendaftar sudah berada di daftar tunggu. Pilih Terima atau Tidak Diterima." }, 409);
    }
    if (body.action === "DECIDE" && body.status === "ACCEPTED" && currentWaveId) {
      const waveCheck = await client.query(
        `SELECT g.nama, g.kuota,
                COUNT(a.id) FILTER (WHERE a.status IN ('ACCEPTED', 'COMPLETED') AND a.id <> $2)::int AS accepted_count
         FROM gelombang_ppdb g
         LEFT JOIN pendaftaran_ppdb a ON a.gelombang_ppdb_id = g.id
         WHERE g.id = $1
         GROUP BY g.id`,
        [currentWaveId, id],
      );
      const cap = Number(waveCheck.rows[0]?.kuota ?? 0);
      const acceptedCount = Number(waveCheck.rows[0]?.accepted_count ?? 0);
      if (cap > 0 && acceptedCount >= cap) {
        await client.query("ROLLBACK");
        return c.json({
          error: `Kuota penerimaan ${waveCheck.rows[0]?.nama || "gelombang"} sudah penuh (${cap} santri). Tetapkan Daftar Tunggu atau tambah kuota gelombang di CMS.`,
        }, 409);
      }
    }
    if (body.action === "PLACE" && previousStatus !== "ACCEPTED") {
      await client.query("ROLLBACK"); return c.json({ error: "Penempatan hanya untuk calon yang lulus." }, 409);
    }
    if (body.action === "VERIFY" && body.status === "NEEDS_REVISION" && !body.missingDocuments?.length) {
      await client.query("ROLLBACK"); return c.json({ error: "Daftar kekurangan berkas wajib diisi." }, 400);
    }
    const actor = actorId(c.req.raw);
    const note = cleanText(body.decisionNote, 1000) || null;
    const metadata = JSON.stringify(body.metadata ?? {});
    let nextStatus = body.status!;

    if (body.action === "SCHEDULE_INTERVIEW") {
      const scheduledAt = cleanText(body.metadata?.scheduledAt, 60);
      const location = cleanText(body.metadata?.location, 180);
      if (!scheduledAt || Number.isNaN(Date.parse(scheduledAt)) || !location) {
        await client.query("ROLLBACK");
        return c.json({ error: "Tanggal, waktu, dan lokasi wawancara wajib diisi." }, 400);
      }
      nextStatus = "INTERVIEW_SCHEDULED";
      await client.query(
        `INSERT INTO wawancara_ppdb (
           pendaftaran_ppdb_id, jadwal_wawancara, lokasi, pewawancara_id, status
         ) VALUES ($1, $2::timestamptz, $3, $4, 'SCHEDULED')
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           jadwal_wawancara = EXCLUDED.jadwal_wawancara,
           lokasi = EXCLUDED.lokasi,
           pewawancara_id = EXCLUDED.pewawancara_id,
           status = 'SCHEDULED',
           catatan_observasi = NULL,
           rekomendasi = NULL,
           selesai_pada = NULL,
           diperbarui_pada = NOW()`,
        [id, scheduledAt, location, actor],
      );
      await client.query(
        `UPDATE pendaftaran_ppdb
         SET status = $2,
             catatan_keputusan = COALESCE($4, catatan_keputusan),
             data_tambahan = data_tambahan || $3::jsonb,
             diperbarui_pada = NOW()
         WHERE id = $1`,
        [id, nextStatus, metadata, note],
      );
    } else if (body.action === "COMPLETE_INTERVIEW") {
      const observationNotes = cleanText(body.metadata?.observationNotes, 4000);
      const recommendation = cleanText(body.metadata?.recommendation, 20).toUpperCase();
      const rawScores = body.metadata?.scores;

      const activeCriteria = await client.query(
        `SELECT id::text, kode, bobot::float AS bobot
         FROM kriteria_penilaian_ppdb
         WHERE status = 'ACTIVE' AND status_aktif = TRUE
         ORDER BY urutan ASC, kode ASC`,
      );
      const criteriaList = activeCriteria.rows as Array<{ id: string; kode: string; bobot: number }>;
      const scores: Record<string, number> = {};
      for (const crit of criteriaList) {
        const val = typeof rawScores === "object" && rawScores !== null
          ? Number((rawScores as Record<string, unknown>)[crit.kode])
          : Number.NaN;
        scores[crit.kode] = val;
      }
      const scoresAreValid = criteriaList.length > 0 && criteriaList.every(
        (crit) => Number.isFinite(scores[crit.kode]) && scores[crit.kode] >= 0 && scores[crit.kode] <= 100,
      );
      if (!observationNotes || !["ACCEPT", "WAITLIST", "REJECT"].includes(recommendation) || !scoresAreValid) {
        await client.query("ROLLBACK");
        return c.json({ error: "Seluruh nilai observasi aktif, catatan, dan rekomendasi wajib diisi." }, 400);
      }
      nextStatus = "INTERVIEW_COMPLETED";
      await client.query(
        `INSERT INTO wawancara_ppdb (
           pendaftaran_ppdb_id, jadwal_wawancara, lokasi, pewawancara_id, status, catatan_observasi, rekomendasi, selesai_pada
         )
         SELECT
           a.id,
           COALESCE(p.jadwal_wawancara_umum, NOW()),
           COALESCE(NULLIF(p.lokasi_wawancara_umum, ''), 'KB & TK Internasional Al Mustam'),
           $4,
           'COMPLETED',
           $2,
           $3,
           NOW()
         FROM pendaftaran_ppdb a
         LEFT JOIN periode_ppdb p ON p.id = a.periode_ppdb_id
         WHERE a.id = $1
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           status = 'COMPLETED',
           catatan_observasi = EXCLUDED.catatan_observasi,
           rekomendasi = EXCLUDED.rekomendasi,
           selesai_pada = NOW(),
           pewawancara_id = COALESCE(EXCLUDED.pewawancara_id, wawancara_ppdb.pewawancara_id),
           diperbarui_pada = NOW()`,
        [id, observationNotes, recommendation, actor],
      );
      const totalWeight = criteriaList.reduce((acc, item) => acc + item.bobot, 0) || 100;
      const weightedSum = criteriaList.reduce((acc, item) => acc + scores[item.kode] * (item.bobot / totalWeight), 0);
      const totalScore = Number(weightedSum.toFixed(2));
      const assessment = await client.query(
        `INSERT INTO penilaian_ppdb (
           pendaftaran_ppdb_id, dinilai_oleh, tanggal_penilaian, total_nilai, rekomendasi, catatan
         ) VALUES ($1, $2, NOW(), $3, $4, $5)
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           dinilai_oleh = EXCLUDED.dinilai_oleh,
           tanggal_penilaian = NOW(),
           total_nilai = EXCLUDED.total_nilai,
           rekomendasi = EXCLUDED.rekomendasi,
           catatan = EXCLUDED.catatan,
           diperbarui_pada = NOW()
         RETURNING id`,
        [id, actor, totalScore, recommendation, observationNotes],
      );
      for (const crit of criteriaList) {
        await client.query(
          `INSERT INTO detail_penilaian_ppdb (penilaian_ppdb_id, kriteria_penilaian_ppdb_id, nilai)
           VALUES ($1, $2::uuid, $3)
           ON CONFLICT (penilaian_ppdb_id, kriteria_penilaian_ppdb_id) DO UPDATE SET nilai = EXCLUDED.nilai`,
          [assessment.rows[0].id, crit.id, scores[crit.kode]],
        );
      }
      await client.query(
        `UPDATE pendaftaran_ppdb
         SET status = $2,
             catatan_keputusan = COALESCE($4, catatan_keputusan),
             data_tambahan = data_tambahan || $3::jsonb,
             diperbarui_pada = NOW()
         WHERE id = $1`,
        [id, nextStatus, metadata, note],
      );
    } else if (body.action === "PLACE") {
      const classId = cleanText(body.metadata?.classId, 60);
      const className = cleanText(body.metadata?.className, 80);
      const classSlug = cleanText(body.metadata?.classSlug, 80);
      const nisn = cleanText(body.metadata?.nisn, 40);
      const nitkm = cleanText(body.metadata?.nitkm, 40);
      if ((!classId && !className) || !nitkm) {
        await client.query("ROLLBACK");
        return c.json({ error: "Kelas dan nomor induk wajib diisi untuk penempatan." }, 400);
      }
      const details = await client.query(
        `SELECT a.nomor_pendaftaran, a.nama_lengkap, a.nama_panggilan, a.jenis_kelamin, a.tempat_lahir, a.tanggal_lahir,
                a.alamat, a.nik_calon_siswa, a.agama, a.nomor_kk,
                a.anak_ke, a.jumlah_saudara, a.wali_utama_id, g.nama_lengkap AS nama_wali, g.nomor_hp,
                k.id AS class_id, k.nama AS resolved_class_name, k.kapasitas AS class_capacity
         FROM pendaftaran_ppdb a
         JOIN wali_siswa g ON g.id = a.wali_utama_id
         LEFT JOIN kelas k ON k.status = 'ACTIVE'
           AND (($4 <> '' AND k.id::text = $4) OR k.nama = $2 OR k.nama = $3)
         WHERE a.id = $1 LIMIT 1`,
        [id, className, classSlug, classId],
      );
      if (!details.rows[0]?.class_id) {
        await client.query("ROLLBACK");
        return c.json({ error: "Kelas tujuan belum tersedia di master data." }, 409);
      }
      const resolvedClassId = String(details.rows[0].class_id);
      const resolvedClassName = String(details.rows[0].resolved_class_name);
      const classCapacity = Number(details.rows[0].class_capacity ?? 0);
      if (classCapacity > 0) {
        const capCheck = await client.query(
          `SELECT COUNT(*)::int AS active_count
           FROM siswa_kelas sk
           LEFT JOIN siswa s ON s.id = sk.siswa_id
           WHERE sk.kelas_id = $1
             AND sk.status = 'ACTIVE'
             AND COALESCE(s.pendaftaran_ppdb_id::text, '') <> $2`,
          [resolvedClassId, id],
        );
        if (Number(capCheck.rows[0]?.active_count ?? 0) >= classCapacity) {
          await client.query("ROLLBACK");
          return c.json({ error: `Kapasitas kelas ${resolvedClassName} sudah penuh (${classCapacity} santri).` }, 409);
        }
      }
      const student = await client.query(
        `INSERT INTO siswa (
           nis, nisn, pendaftaran_ppdb_id, nama_lengkap, nama_panggilan, jenis_kelamin,
           tempat_lahir, tanggal_lahir, agama, alamat, nomor_kk,
           anak_ke, jumlah_saudara, tanggal_masuk, catatan, nik
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, CURRENT_DATE, $14, $15)
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           nis = EXCLUDED.nis,
           nisn = COALESCE(EXCLUDED.nisn, siswa.nisn),
           nik = COALESCE(EXCLUDED.nik, siswa.nik),
           diperbarui_pada = NOW()
         RETURNING id`,
        [
          nitkm, nisn || null, id, details.rows[0].nama_lengkap, details.rows[0].nama_panggilan,
          details.rows[0].jenis_kelamin, details.rows[0].tempat_lahir,
          details.rows[0].tanggal_lahir, details.rows[0].agama,
          details.rows[0].alamat, details.rows[0].nomor_kk,
          details.rows[0].anak_ke, details.rows[0].jumlah_saudara, `Sumber data: ${details.rows[0].nomor_pendaftaran}`,
          details.rows[0].nik_calon_siswa,
        ],
      );
      await client.query(
        `INSERT INTO siswa_wali (siswa_id, wali_siswa_id, hubungan, wali_utama)
         VALUES ($1, $2, 'WALI', TRUE)
         ON CONFLICT (siswa_id, wali_siswa_id) DO UPDATE SET wali_utama = TRUE`,
        [student.rows[0].id, details.rows[0].wali_utama_id],
      );
      await client.query(
        `UPDATE siswa_kelas
         SET status = 'TRANSFERRED', tanggal_keluar_kelas = CURRENT_DATE, diperbarui_pada = NOW()
         WHERE siswa_id = $1 AND kelas_id <> $2 AND status = 'ACTIVE'`,
        [student.rows[0].id, resolvedClassId],
      );
      await client.query(
        `INSERT INTO siswa_kelas (siswa_id, kelas_id, tanggal_masuk_kelas, status)
         VALUES ($1, $2, CURRENT_DATE, 'ACTIVE')
         ON CONFLICT (siswa_id, kelas_id) DO UPDATE SET
           status = 'ACTIVE',
           tanggal_masuk_kelas = CURRENT_DATE,
           tanggal_keluar_kelas = NULL,
           diperbarui_pada = NOW()`,
        [student.rows[0].id, resolvedClassId],
      );
      const placeMetadata = JSON.stringify({
        ...(body.metadata ?? {}),
        classId: resolvedClassId,
        className: resolvedClassName,
      });
      await client.query(
        `UPDATE pendaftaran_ppdb
         SET status = 'COMPLETED', data_tambahan = data_tambahan || $2::jsonb,
             diperbarui_pada = NOW(), catatan_keputusan = COALESCE($3, catatan_keputusan)
         WHERE id = $1`,
        [id, placeMetadata, note],
      );
      nextStatus = "COMPLETED";
    } else {
      const decideFeeScheme =
        typeof body.metadata?.skemaBiaya === "string" ? cleanText(body.metadata.skemaBiaya, 80) : undefined;
      const decideFeeNote =
        typeof body.metadata?.catatanBiaya === "string" ? cleanText(body.metadata.catatanBiaya, 400) : undefined;
      await client.query(
        `UPDATE pendaftaran_ppdb
         SET status = $2::varchar(30),
             diputuskan_pada = CASE WHEN $2::varchar(30) IN ('ACCEPTED', 'REJECTED', 'WAITLISTED') THEN NOW() ELSE diputuskan_pada END,
             diputuskan_oleh = CASE WHEN $2::varchar(30) IN ('ACCEPTED', 'REJECTED', 'WAITLISTED') THEN $7 ELSE diputuskan_oleh END,
             diverifikasi_pada = CASE WHEN $5 = 'VERIFY' THEN NOW() ELSE diverifikasi_pada END,
             diverifikasi_oleh = CASE WHEN $5 = 'VERIFY' THEN $7 ELSE diverifikasi_oleh END,
             catatan_verifikasi = CASE WHEN $5 = 'VERIFY' THEN $3 ELSE catatan_verifikasi END,
             dokumen_kurang = CASE WHEN $5 = 'VERIFY' THEN $6::jsonb ELSE dokumen_kurang END,
             catatan_keputusan = CASE WHEN $5 = 'DECIDE' THEN $3 ELSE catatan_keputusan END,
             skema_penyesuaian_biaya = CASE WHEN $8::boolean THEN NULLIF($9, '') ELSE skema_penyesuaian_biaya END,
             catatan_penyesuaian_biaya = CASE WHEN $10::boolean THEN NULLIF($11, '') ELSE catatan_penyesuaian_biaya END,
             data_tambahan = data_tambahan || $4::jsonb,
             diperbarui_pada = NOW()
         WHERE id = $1`,
        [
          id,
          nextStatus,
          note,
          metadata,
          body.action,
          JSON.stringify(body.missingDocuments ?? []),
          actor,
          decideFeeScheme !== undefined,
          decideFeeScheme ?? "",
          decideFeeNote !== undefined,
          decideFeeNote ?? "",
        ],
      );
    }
    if (body.action === "VERIFY") {
      if (nextStatus === "UNDER_REVIEW") {
        const docStats = await client.query(
          `SELECT
             COUNT(*)::int AS total_docs,
             COUNT(*) FILTER (WHERE status_verifikasi = 'REJECTED')::int AS rejected_docs
           FROM dokumen_pendaftaran_ppdb
           WHERE pendaftaran_ppdb_id = $1`,
          [id],
        );
        const totalDocs = Number(docStats.rows[0]?.total_docs ?? 0);
        const rejectedDocs = Number(docStats.rows[0]?.rejected_docs ?? 0);
        if (totalDocs === 0) {
          await client.query("ROLLBACK");
          return c.json({ error: "Belum ada berkas persyaratan yang diunggah oleh pendaftar." }, 400);
        }
        if (rejectedDocs > 0) {
          await client.query("ROLLBACK");
          return c.json({ error: "Masih ada berkas berstatus Ditolak. Minta perbaikan sebelum Verifikasi Lengkap." }, 409);
        }
        await client.query(
          `UPDATE dokumen_pendaftaran_ppdb
           SET status_verifikasi = 'VERIFIED',
               catatan_verifikasi = CASE
                 WHEN status_verifikasi = 'VERIFIED' AND catatan_verifikasi IS NOT NULL THEN catatan_verifikasi
                 ELSE 'Dokumen sah (disahkan melalui Verifikasi Lengkap).'
               END,
               diverifikasi_oleh = $2,
               diverifikasi_pada = NOW()
           WHERE pendaftaran_ppdb_id = $1
             AND status_verifikasi <> 'REJECTED'`,
          [id, actor],
        );
      } else if (nextStatus === "NEEDS_REVISION" && Array.isArray(body.missingDocuments) && body.missingDocuments.length > 0) {
        const targetTerms = body.missingDocuments
          .map((item) => cleanText(item, 120).toLowerCase())
          .filter(Boolean);
        if (targetTerms.length > 0) {
          const uploadedDocs = await client.query(
            `SELECT d.id::text, d.kode_jenis_dokumen AS code, COALESCE(j.nama, d.kode_jenis_dokumen) AS name
             FROM dokumen_pendaftaran_ppdb d
             LEFT JOIN jenis_dokumen_ppdb j ON j.id = d.jenis_dokumen_id
             WHERE d.pendaftaran_ppdb_id = $1`,
            [id],
          );
          const matchedDocIds = uploadedDocs.rows
            .filter((row) => {
              const codeL = String(row.code ?? "").toLowerCase();
              const nameL = String(row.name ?? "").toLowerCase();
              return targetTerms.some(
                (t) => t === codeL || t === nameL || nameL.includes(t) || t.includes(nameL),
              );
            })
            .map((row) => String(row.id));
          if (matchedDocIds.length > 0) {
            await client.query(
              `UPDATE dokumen_pendaftaran_ppdb
               SET status_verifikasi = 'NEEDS_REVISION',
                   catatan_verifikasi = COALESCE($3, 'Mohon unggah ulang dokumen yang jelas dan sesuai.'),
                   diverifikasi_oleh = $2,
                   diverifikasi_pada = NOW()
               WHERE pendaftaran_ppdb_id = $1
                 AND id = ANY($4::uuid[])`,
              [id, actor, note, matchedDocIds],
            );
          }
        }
      }

      await client.query(
        `INSERT INTO verifikasi_ppdb (
           pendaftaran_ppdb_id, status, catatan, diverifikasi_oleh, diverifikasi_pada
         ) VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           status = EXCLUDED.status,
           catatan = EXCLUDED.catatan,
           diverifikasi_oleh = EXCLUDED.diverifikasi_oleh,
           diverifikasi_pada = NOW(),
           diperbarui_pada = NOW()`,
        [id, nextStatus === "UNDER_REVIEW" ? "VALID" : "NEEDS_REVISION", note, actor],
      );

      // Jika jadwal wawancara umum pada periode PPDB sudah ditetapkan, otomatis jadwalkan pendaftar tanpa perlu input satu per satu
      if (nextStatus === "UNDER_REVIEW") {
        const periodSchedule = await client.query(
          `SELECT p.jadwal_wawancara_umum, p.lokasi_wawancara_umum, p.catatan_wawancara_umum
           FROM pendaftaran_ppdb a
           JOIN periode_ppdb p ON p.id = a.periode_ppdb_id
           WHERE a.id = $1
             AND p.jadwal_wawancara_umum IS NOT NULL
           LIMIT 1`,
          [id],
        );
        const gen = periodSchedule.rows[0];
        if (gen?.jadwal_wawancara_umum) {
          const genLoc = cleanText(gen.lokasi_wawancara_umum, 180) || "KB & TK Internasional Al Mustam";
          const genNote = cleanText(gen.catatan_wawancara_umum, 400);
          await client.query(
            `INSERT INTO wawancara_ppdb (
               pendaftaran_ppdb_id, jadwal_wawancara, lokasi, pewawancara_id, status
             ) VALUES ($1, $2, $3, $4, 'SCHEDULED')
             ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
               jadwal_wawancara = EXCLUDED.jadwal_wawancara,
               lokasi = EXCLUDED.lokasi,
               status = 'SCHEDULED',
               diperbarui_pada = NOW()`,
            [id, gen.jadwal_wawancara_umum, genLoc, actor],
          );
          await client.query(
            `UPDATE pendaftaran_ppdb
             SET status = 'INTERVIEW_SCHEDULED',
                 catatan_keputusan = COALESCE($2, catatan_keputusan),
                 diperbarui_pada = NOW()
             WHERE id = $1`,
            [id, genNote ? `Berkas lengkap. Jadwal wawancara umum: ${genLoc} (${genNote})` : `Berkas lengkap. Mengikuti jadwal wawancara umum di ${genLoc}.`],
          );
          nextStatus = "INTERVIEW_SCHEDULED";
        }
      }
    }
    if (body.action === "DECIDE") {
      await client.query(
        `INSERT INTO keputusan_ppdb (
           pendaftaran_ppdb_id, status_keputusan, alasan, diputuskan_oleh, diputuskan_pada
         ) VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (pendaftaran_ppdb_id) DO UPDATE SET
           status_keputusan = EXCLUDED.status_keputusan,
           alasan = EXCLUDED.alasan,
           diputuskan_oleh = EXCLUDED.diputuskan_oleh,
           diputuskan_pada = NOW()`,
        [id, nextStatus, note, actor],
      );
    }
    await client.query(
      `INSERT INTO riwayat_status_ppdb (pendaftaran_ppdb_id, status_sebelumnya, status, catatan, diubah_oleh)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        id,
        previousStatus,
        nextStatus,
        note || (body.action === "PLACE" ? "Penempatan kelas dan nomor induk ditetapkan admin." : null),
        actor,
      ],
    );
    const application = await findApplication(client, id);
    await client.query("COMMIT");
    return c.json({ application });
  } catch (error) {
    await client.query("ROLLBACK");
    const pgCode = (error as { code?: string }).code;
    if (pgCode === "23505") {
      return c.json({ error: "Nomor Induk, NISN, atau NIK sudah digunakan oleh santri lain." }, 409);
    }
    console.error("[ppdb:update]", error);
    return c.json({ error: "Status pendaftaran belum dapat diperbarui." }, 500);
  } finally {
    client.release();
  }
});

app.delete("/registrations/:id", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: "ID pendaftaran tidak valid." }, 400);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const application = await client.query(
      "SELECT wali_utama_id, status FROM pendaftaran_ppdb WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!application.rows[0]) {
      await client.query("ROLLBACK");
      return c.json({ error: "Pendaftaran tidak ditemukan." }, 404);
    }
    const placedStudent = await client.query(
      "SELECT id FROM siswa WHERE pendaftaran_ppdb_id = $1 LIMIT 1",
      [id],
    );
    if (placedStudent.rows[0] || application.rows[0].status === "COMPLETED") {
      await client.query("ROLLBACK");
      return c.json({
        error: "Calon santri sudah ditempatkan sebagai siswa aktif di rombel dan tidak dapat dihapus dari PPDB.",
      }, 409);
    }
    const storedObjects = await client.query(
      "SELECT file_url FROM dokumen_pendaftaran_ppdb WHERE pendaftaran_ppdb_id = $1 AND file_url IS NOT NULL",
      [id],
    );
    await client.query(
      `DELETE FROM detail_penilaian_ppdb
       WHERE penilaian_ppdb_id IN (SELECT id FROM penilaian_ppdb WHERE pendaftaran_ppdb_id = $1)`,
      [id],
    );
    await client.query("DELETE FROM penilaian_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM wawancara_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM verifikasi_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM keputusan_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM riwayat_status_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM dokumen_pendaftaran_ppdb WHERE pendaftaran_ppdb_id = $1", [id]);
    await client.query("DELETE FROM pendaftaran_ppdb WHERE id = $1", [id]);

    const guardianId = application.rows[0].wali_utama_id;
    const remainingRefs = await client.query(
      `SELECT
         (SELECT COUNT(*)::int FROM pendaftaran_ppdb WHERE wali_utama_id = $1) +
         (SELECT COUNT(*)::int FROM siswa_wali WHERE wali_siswa_id = $1) AS total_refs`,
      [guardianId],
    );
    if (Number(remainingRefs.rows[0]?.total_refs ?? 0) === 0) {
      await client.query("DELETE FROM wali_siswa WHERE id = $1", [guardianId]);
    }
    await client.query("COMMIT");
    const objectKeys = storedObjects.rows.map((row) => row.file_url as string);
    await Promise.all(objectKeys.map((objectKey) => (
      s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: objectKey })).catch((error) => {
        console.error("[ppdb:delete-object]", error);
      })
    )));
    return c.body(null, 204);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("[ppdb:delete]", error);
    return c.json({ error: "Data pendaftaran belum dapat dihapus." }, 500);
  } finally {
    client.release();
  }
});

app.get("/cms/media", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  try {
    const result = await pool.query(`
      SELECT
        id::text,
        object_key AS "objectKey",
        nama_file AS "originalName",
        tipe_file AS "mimeType",
        ukuran_file::int AS "fileSizeBytes",
        teks_alternatif AS "altText",
        visibilitas AS visibility,
        dibuat_pada::text AS "createdAt"
      FROM media
      ORDER BY dibuat_pada DESC
      LIMIT 60
    `);
    return c.json({ files: result.rows });
  } catch (error) {
    console.error("[cms:media-list]", error);
    return c.json({ error: "Daftar media gagal dimuat." }, 500);
  }
});

app.post("/cms/media", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  if (!process.env.AWS_ENDPOINT_URL_S3) return c.json({ error: "Penyimpanan media belum tersedia." }, 503);
  const contentLength = Number(c.req.header("content-length") ?? "0");
  if (contentLength > 6 * 1024 * 1024) return c.json({ error: "Ukuran media maksimal 5 MB." }, 413);

  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Form unggahan media tidak valid." }, 400);
  }

  const file = form.get("file");
  const altText = cleanText(form.get("altText"), 250) || null;
  const rawVis = cleanText(form.get("visibility") || "PUBLIC", 20).toUpperCase();
  const visibility = rawVis === "PRIVATE" ? "PRIVATE" : "PUBLIC";

  if (!(file instanceof File) || file.size === 0) return c.json({ error: "Berkas media wajib dipilih." }, 400);
  if (file.size > 5 * 1024 * 1024) return c.json({ error: "Ukuran media maksimal 5 MB." }, 413);

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120) || "media";
  const objectKey = `cms/${randomUUID()}-${safeName}`;
  const mediaBytes = new Uint8Array(await file.arrayBuffer());
  const detectedMediaMime = detectBinaryMime(mediaBytes, true);
  if (!detectedMediaMime || !cmsMediaMimeTypes.has(detectedMediaMime)) {
    return c.json({ error: "Format media harus JPG, PNG, WebP, SVG, atau PDF yang sah." }, 415);
  }

  try {
    await s3.send(new PutObjectCommand({
      Bucket: "ppdb-documents",
      Key: objectKey,
      Body: mediaBytes,
      ContentType: detectedMediaMime,
    }));
    const saved = await pool.query(
      `INSERT INTO media (
         object_key, nama_file, tipe_file, ukuran_file, teks_alternatif, visibilitas, diunggah_oleh
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING
         id::text,
         object_key AS "objectKey",
         nama_file AS "originalName",
         tipe_file AS "mimeType",
         ukuran_file::int AS "fileSizeBytes",
         teks_alternatif AS "altText",
         visibilitas AS visibility,
         dibuat_pada::text AS "createdAt"`,
      [objectKey, safeName, detectedMediaMime, file.size, altText, visibility, actorId(c.req.raw)],
    );
    return c.json({ file: saved.rows[0] }, 201);
  } catch (error) {
    console.error("[cms:media-upload]", error);
    await s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: objectKey })).catch(() => undefined);
    return c.json({ error: "Media gagal diunggah." }, 500);
  }
});

app.delete("/cms/media/:id", async (c) => {
  if (!hasAdminAccess(c.req.raw)) return c.json({ error: "Unauthorized" }, 401);
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: "ID media tidak valid." }, 400);
  const deleted = await pool.query(
    "DELETE FROM media WHERE id = $1 RETURNING object_key",
    [id],
  );
  if (!deleted.rows[0]) return c.json({ error: "Media tidak ditemukan." }, 404);
  const key = String(deleted.rows[0].object_key);
  await s3.send(new DeleteObjectCommand({ Bucket: "ppdb-documents", Key: key })).catch((err) => {
    console.error("[cms:media-delete-object]", err);
  });
  return c.body(null, 204);
});

app.get("/media/:id", async (c) => {
  if (!process.env.AWS_ENDPOINT_URL_S3) return c.json({ error: "Penyimpanan media belum tersedia." }, 503);
  const id = c.req.param("id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: "Media tidak ditemukan." }, 404);
  const result = await pool.query(
    "SELECT object_key, tipe_file, nama_file FROM media WHERE id = $1 AND visibilitas = 'PUBLIC'",
    [id],
  );
  if (!result.rows[0]) return c.json({ error: "Media tidak ditemukan." }, 404);
  try {
    const obj = await s3.send(new GetObjectCommand({
      Bucket: "ppdb-documents",
      Key: String(result.rows[0].object_key),
    }));
    const bytes = await obj.Body?.transformToByteArray();
    if (!bytes) return c.json({ error: "Berkas kosong." }, 404);
    return c.body(new Uint8Array(bytes), 200, {
      "Content-Type": String(result.rows[0].tipe_file || "application/octet-stream"),
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
    });
  } catch (error) {
    console.error("[cms:media-serve]", error);
    return c.json({ error: "Media gagal dimuat." }, 500);
  }
});

export default app;
