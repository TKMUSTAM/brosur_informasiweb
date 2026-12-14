import { useState } from 'react'
import { RiCheckLine } from 'react-icons/ri'
import PageHeader from '../components/layout/PageHeader'
import SectionHeading from '../components/ui/SectionHeading'
import { ButtonLink } from '../components/ui/Buttons'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'
import {
  FEE_FREQUENCY_LABELS,
  calculateAgeAtCutoff,
  formatRupiah,
} from '../lib/ppdbOperational'

const defaultTimeline = [
  { no: '01', title: 'Isi Formulir Online', desc: 'Lengkapi data calon siswa dan orang tua melalui formulir PPDB.' },
  { no: '02', title: 'Verifikasi Berkas', desc: 'Panitia memeriksa berkas dan mengonfirmasi jadwal lewat WhatsApp.' },
  { no: '03', title: 'Observasi Ramah Anak', desc: 'Pertemuan santai anak bersama guru tanpa tes akademik kaku.' },
  { no: '04', title: 'Pengumuman & Daftar Ulang', desc: 'Hasil penempatan kelas dapat dicek di menu Cek Status.' },
  { no: '05', title: 'MPLS & Mulai Belajar', desc: 'Masa Pengenalan Lingkungan Sekolah dimulai sesuai kalender akademik.' },
]

export default function PPDB() {
  const { data, ppdbOperational } = useCMS()
  const ppdb = data.pageContent.ppdb
  const yearLabel = ppdbOperational.academicYear ?? 'Periode Aktif'
  const ageCutoffDate = ppdbOperational.ageCutoffDate
  const ageRules = ppdbOperational.ageRules
  const officialFees = ppdbOperational.fees
  const documentTypes = ppdbOperational.documentTypes
  const waves = ppdbOperational.waves
  const activePeriod = ppdbOperational.activePeriod

  const timeline =
    Array.isArray(ppdb.timeline) && ppdb.timeline.length > 0
      ? ppdb.timeline.map((step, idx) =>
          typeof step === 'string'
            ? { no: String(idx + 1).padStart(2, '0'), title: step, desc: '' }
            : {
                no: step.no || step.step || String(idx + 1).padStart(2, '0'),
                title: step.title || step.label || '',
                desc: step.desc || step.description || '',
              },
        )
      : defaultTimeline

  useSEO({
    title: `PPDB ${yearLabel} | KB & TK Internasional Al Mustam`,
    description: ppdb.description,
    path: '/ppdb',
  })

  const [birthDate, setBirthDate] = useState('')
  const [calcResult, setCalcResult] = useState<{
    valid: boolean
    ageStr: string
    recommendation: string
  } | null>(null)

  const handleCalculateAge = () => {
    if (!birthDate) return
    const result = calculateAgeAtCutoff(birthDate, ageCutoffDate, ageRules)
    if (!ageCutoffDate || ageRules.length === 0) {
      setCalcResult({
        valid: false,
        ageStr: '-',
        recommendation:
          result.error ||
          'Aturan perhitungan usia resmi dari server PPDB belum tersedia.',
      })
      return
    }
    const ageStr =
      result.totalMonths >= 0 ? `${result.years} Tahun ${result.months} Bulan` : '-'
    const recommendation = result.matchedRule
      ? `Cocok untuk ${result.matchedRule.levelName} (rentang ${result.matchedRule.minAgeMonths}–${result.matchedRule.maxAgeMonths} bulan).`
      : result.error || 'Usia anak berada di luar rentang jenjang yang dibuka pada periode ini.'
    setCalcResult({
      valid: result.valid,
      ageStr,
      recommendation,
    })
  }

  return (
    <>
      <PageHeader
        eyebrow={`PPDB ${yearLabel}`}
        title={ppdb.headline || 'Pendaftaran Peserta Didik Baru'}
        description={
          ppdb.description ||
          'Penerimaan murid baru KB, Kelompok A, dan Kelompok B sesuai kalender dan kuota resmi.'
        }
        crumbs={[{ label: `PPDB ${yearLabel}` }]}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          {ppdbOperational.isOpen ? (
            <ButtonLink to="/ppdb/daftar" variant="gold" size="lg" withArrow className="rounded-xl">
              Daftar Online
            </ButtonLink>
          ) : null}
          <ButtonLink
            to="/ppdb/status"
            variant="white"
            size="lg"
            className="rounded-xl bg-white/12 text-white hover:bg-white/20"
          >
            Cek Status
          </ButtonLink>
        </div>
      </PageHeader>

      {/* ===== CEK USIA MASUK ===== */}
      <section className="bg-white px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl bg-cream/75 p-6 sm:p-8">
            <div className="grid items-end gap-4 lg:grid-cols-[1fr_260px_auto]">
              <div>
                <h2 className="font-heading text-lg font-extrabold text-primary">
                  Cek Kesesuaian Usia Anak
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {ageCutoffDate && ageRules.length > 0
                    ? `Masukkan tanggal lahir anak untuk melihat jenjang kelas per acuan resmi ${ageCutoffDate}.`
                    : 'Kalkulator penentuan jenjang membutuhkan acuan tanggal & aturan usia aktif dari server PPDB.'}
                </p>
              </div>

              <div>
                <label htmlFor="tgl-lahir-calc" className="mb-1.5 block text-xs font-bold text-ink-soft">
                  Tanggal Lahir Anak
                </label>
                <input
                  id="tgl-lahir-calc"
                  type="date"
                  value={birthDate}
                  disabled={!ageCutoffDate || ageRules.length === 0}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-ink outline-none ring-1 ring-primary/15 focus:ring-2 focus:ring-primary disabled:opacity-60"
                />
              </div>

              <button
                type="button"
                disabled={!birthDate || !ageCutoffDate || ageRules.length === 0}
                onClick={handleCalculateAge}
                className="min-h-11 rounded-xl bg-primary px-6 text-sm font-bold text-white transition-colors hover:bg-primary-light disabled:opacity-60"
              >
                Cek Kelas
              </button>
            </div>

            {calcResult ? (
              <div
                className={`mt-5 flex flex-col justify-between gap-3 rounded-xl px-5 py-4 sm:flex-row sm:items-center ${
                  calcResult.valid ? 'bg-softgreen/70' : 'bg-amber-50 border border-amber-200'
                }`}
              >
                <div>
                  {calcResult.ageStr !== '-' ? (
                    <p className="text-xs font-semibold text-ink-mute">
                      Usia per {ageCutoffDate}:{' '}
                      <span className="font-bold text-primary">{calcResult.ageStr}</span>
                    </p>
                  ) : null}
                  <p className="mt-0.5 text-sm font-bold text-primary">{calcResult.recommendation}</p>
                </div>
                {calcResult.valid && ppdbOperational.isOpen ? (
                  <ButtonLink to="/ppdb/daftar" variant="primary" size="sm" withArrow className="shrink-0 rounded-xl">
                    Daftar Sekarang
                  </ButtonLink>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ===== ALUR PENDAFTARAN ===== */}
      <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Alur pendaftaran">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Alur PPDB" title="Tahapan Pendaftaran" />

          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {timeline.map((step) => (
              <li key={`${step.no}-${step.title}`}>
                <span className="font-heading text-xs font-extrabold tabular-nums text-gold-dark">{step.no}</span>
                <h3 className="mt-1.5 font-heading text-base font-extrabold text-primary">{step.title}</h3>
                {step.desc ? (
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.desc}</p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== RINCIAN BIAYA RESMI ===== */}
      <section id="biaya" className="scroll-mt-24 bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Rincian biaya">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Biaya Pendidikan"
            title="Rincian Biaya Resmi PPDB"
            subtitle={ppdb.feeIntro || 'Komponen biaya resmi yang ditetapkan untuk periode aktif.'}
          />

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
            <div>
              {ppdbOperational.status === 'loading' ? (
                <div className="rounded-xl bg-cream/60 p-6 text-sm text-ink-soft">
                  Memuat rincian biaya resmi dari server PPDB...
                </div>
              ) : ppdbOperational.status === 'error' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                  Rincian biaya resmi belum dapat dimuat karena koneksi ke server PPDB gagal. Silakan muat ulang atau hubungi sekretariat.
                </div>
              ) : officialFees.length === 0 ? (
                <div className="rounded-xl border border-dashed border-primary/25 bg-cream/50 p-6 text-sm text-ink-soft">
                  Rincian biaya resmi untuk periode ini belum diterbitkan oleh panitia PPDB. Silakan hubungi sekretariat melalui WhatsApp untuk konfirmasi biaya terbaru.
                </div>
              ) : (
                <ul className="space-y-4">
                  {officialFees.map((f) => (
                    <li
                      key={f.id}
                      className="flex flex-col justify-between gap-1 rounded-xl bg-cream/60 px-5 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-primary">
                          {f.name}{' '}
                          <span className="text-xs font-semibold text-ink-mute">
                            ({f.educationLevelName || 'Semua Jenjang'}
                            {f.track ? ` • ${f.track}` : ''})
                          </span>
                        </p>
                        <p className="text-xs text-ink-mute">
                          {FEE_FREQUENCY_LABELS[f.frequency] ?? f.frequency}
                          {f.billingNote ? ` — ${f.billingNote}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 font-heading text-base font-extrabold tabular-nums text-primary">
                        {formatRupiah(f.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-softgreen/60 p-6 sm:p-7 self-start space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                Catatan Biaya &amp; Pembayaran
              </p>
              <p className="text-sm leading-relaxed text-ink">
                {ppdb.feeNote ||
                  'Seluruh nominal biaya mengacu pada ketetapan resmi panitia PPDB untuk periode berjalan.'}
              </p>
              {ppdb.notice ? (
                <p className="text-xs leading-relaxed text-ink-soft border-t border-primary/10 pt-3">
                  {ppdb.notice}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ===== SYARAT BERKAS & JADWAL GELOMBANG ===== */}
      <section id="syarat" className="scroll-mt-24 bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Syarat dan jadwal">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-primary">Syarat Berkas</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {ppdb.documentGuide || 'Diunggah saat mendaftar online sesuai ketentuan aktif.'}
            </p>

            {ppdbOperational.status === 'loading' ? (
              <p className="mt-5 text-sm text-ink-soft">Memuat daftar berkas...</p>
            ) : documentTypes.length === 0 ? (
              <p className="mt-5 text-sm text-ink-soft">
                Daftar syarat berkas resmi belum tersedia dari server PPDB.
              </p>
            ) : (
              <ul className="mt-5 space-y-2.5">
                {documentTypes.map((doc) => (
                  <li key={doc.code} className="flex items-start gap-2.5 text-sm font-medium text-ink">
                    <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                    <span>
                      {doc.name}{' '}
                      <span className="text-xs font-bold text-ink-mute">
                        ({doc.isRequired ? 'Wajib' : 'Opsional'})
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="font-heading text-xl font-extrabold text-primary">Jadwal Gelombang</h2>
            <p className="mt-1 text-sm text-ink-soft">{yearLabel}</p>

            <dl className="mt-5 space-y-3.5">
              {waves.length === 0 ? (
                <div className="text-sm text-ink-soft">
                  Belum ada gelombang terjadwal pada periode ini.
                </div>
              ) : (
                waves.map((w) => (
                  <div key={w.id} className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
                    <dt className="text-sm text-ink-soft">{w.name}</dt>
                    <dd className="font-heading text-sm font-extrabold text-primary">
                      {w.period || (w.startDate && w.endDate ? `${w.startDate} – ${w.endDate}` : w.status)}
                    </dd>
                  </div>
                ))
              )}

              <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
                <dt className="text-sm text-ink-soft">Observasi &amp; Wawancara Umum</dt>
                <dd className="font-heading text-sm font-extrabold text-primary">
                  {activePeriod?.generalInterviewScheduledAt
                    ? `${new Intl.DateTimeFormat('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        dateStyle: 'long',
                        timeStyle: 'short',
                      }).format(new Date(activePeriod.generalInterviewScheduledAt))} WIB${
                        activePeriod.generalInterviewLocation
                          ? ` (${activePeriod.generalInterviewLocation})`
                          : ''
                      }`
                    : 'Mengikuti pengumuman panitia PPDB'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </>
  )
}
