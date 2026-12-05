import { useState } from 'react'
import { RiCheckLine } from 'react-icons/ri'
import PageHeader from '../components/layout/PageHeader'
import SectionHeading from '../components/ui/SectionHeading'
import { ButtonLink } from '../components/ui/Buttons'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'

const defaultTimeline = [
  { no: '01', title: 'Isi Formulir Online', desc: 'Lengkapi data calon siswa dan orang tua melalui formulir PPDB.' },
  { no: '02', title: 'Verifikasi Berkas', desc: 'Panitia memeriksa berkas dan mengonfirmasi jadwal lewat WhatsApp.' },
  { no: '03', title: 'Observasi Ramah Anak', desc: 'Pertemuan santai anak bersama guru tanpa tes akademik kaku.' },
  { no: '04', title: 'Pengumuman & Daftar Ulang', desc: 'Hasil penempatan kelas dapat dicek di menu Cek Status.' },
  { no: '05', title: 'MPLS & Mulai Belajar', desc: 'Masa Pengenalan Lingkungan Sekolah dimulai 17–21 Juli 2026.' },
]

const defaultFeeBreakdown = [
  { item: 'Pendaftaran & Observasi', nominal: 'Rp 150.000', note: 'Dibayar sekali di awal' },
  { item: 'Uang Pangkal', nominal: 'Rp 2.500.000', note: 'Dapat dicicil hingga 3 kali' },
  { item: 'Paket Seragam & Atribut', nominal: 'Rp 750.000', note: '4 setel seragam sekolah' },
  { item: 'Buku & Alat Peraga (1 Tahun)', nominal: 'Rp 450.000', note: 'Media belajar & kegiatan anak' },
  { item: 'SPP Bulanan', nominal: 'Rp 250.000', note: 'Per bulan, termasuk snack sehat' },
]

export default function PPDB() {
  const { data } = useCMS()
  const ppdb = data.pageContent.ppdb
  const requirements = ppdb.requirements
  const timeline = ppdb.timeline && ppdb.timeline.length > 0 ? ppdb.timeline : defaultTimeline
  const feeBreakdown = ppdb.feeBreakdown && ppdb.feeBreakdown.length > 0 ? ppdb.feeBreakdown : defaultFeeBreakdown
  const startYear = Number(ppdb.academicYear.split('/')[0]) || new Date().getFullYear()

  useSEO({
    title: `PPDB ${ppdb.academicYear} | KB & TK Internasional Al Mustam`,
    description: ppdb.description,
    path: '/ppdb',
  })

  const [birthDate, setBirthDate] = useState('')
  const [calcResult, setCalcResult] = useState<{ ageStr: string; recommendation: string } | null>(null)

  const handleCalculateAge = () => {
    if (!birthDate) return
    const birth = new Date(birthDate)
    const targetDate = new Date(ppdb.ageCutoffDate || `${startYear}-07-01`)

    let years = targetDate.getFullYear() - birth.getFullYear()
    let months = targetDate.getMonth() - birth.getMonth()
    if (months < 0) {
      years--
      months += 12
    }

    const totalMonths = years * 12 + months
    const ageStr = `${years} Tahun ${months} Bulan`

    let recommendation = ''
    if (totalMonths < 36) {
      recommendation = 'Usia ananda masih di bawah 3 tahun (belum masuk jenjang KB).'
    } else if (totalMonths < 48) {
      recommendation = 'Cocok untuk Kelompok Bermain (KB · usia 3–4 tahun).'
    } else if (totalMonths < 60) {
      recommendation = 'Cocok untuk Kelompok A (TK A · usia 4–5 tahun).'
    } else if (totalMonths <= 84) {
      recommendation = 'Cocok untuk Kelompok B Persiapan SD (TK B · usia 5–6 tahun).'
    } else {
      recommendation = 'Usia ananda sudah siap untuk jenjang Sekolah Dasar (SD).'
    }

    setCalcResult({ ageStr, recommendation })
  }

  return (
    <>
      <PageHeader
        eyebrow={`PPDB ${ppdb.academicYear}`}
        title="Pendaftaran Peserta Didik Baru"
        description="Penerimaan murid baru KB, Kelompok A, dan Kelompok B Tahun Pelajaran 2026/2027."
        crumbs={[{ label: `PPDB ${ppdb.academicYear}` }]}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          {ppdb.registrationOpen && (
            <ButtonLink to="/ppdb/daftar" variant="gold" size="lg" withArrow className="rounded-xl">
              Daftar Online
            </ButtonLink>
          )}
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
                  Masukkan tanggal lahir anak untuk melihat jenjang kelas per 1 Juli {startYear}.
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
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-ink outline-none ring-1 ring-primary/15 focus:ring-2 focus:ring-primary"
                />
              </div>

              <button
                type="button"
                onClick={handleCalculateAge}
                className="min-h-11 rounded-xl bg-primary px-6 text-sm font-bold text-white transition-colors hover:bg-primary-light"
              >
                Cek Kelas
              </button>
            </div>

            {calcResult && (
              <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-softgreen/70 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-ink-mute">
                    Usia per Juli {startYear}: <span className="font-bold text-primary">{calcResult.ageStr}</span>
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-primary">{calcResult.recommendation}</p>
                </div>
                <ButtonLink to="/ppdb/daftar" variant="primary" size="sm" withArrow className="shrink-0 rounded-xl">
                  Daftar Sekarang
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== ALUR PENDAFTARAN (5 LANGKAH RINGKAS) ===== */}
      <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Alur pendaftaran">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Alur PPDB"
            title="5 Langkah Pendaftaran"
          />

          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {timeline.map((step) => (
              <li key={step.no}>
                <span className="font-heading text-xs font-extrabold tabular-nums text-gold-dark">{step.no}</span>
                <h3 className="mt-1.5 font-heading text-base font-extrabold text-primary">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ===== RINCIAN BIAYA ===== */}
      <section id="biaya" className="scroll-mt-24 bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Rincian biaya">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Biaya Pendidikan"
            title="Rincian Biaya PPDB"
            subtitle="Berlaku untuk jenjang KB, Kelompok A, dan Kelompok B."
          />

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
            <ul className="space-y-4">
              {feeBreakdown.map((f) => (
                <li
                  key={f.item}
                  className="flex flex-col justify-between gap-1 rounded-xl bg-cream/60 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-primary">{f.item}</p>
                    <p className="text-xs text-ink-mute">{f.note}</p>
                  </div>
                  <span className="shrink-0 font-heading text-base font-extrabold tabular-nums text-primary">
                    {f.nominal}
                  </span>
                </li>
              ))}
            </ul>

            <div className="rounded-2xl bg-softgreen/60 p-6 sm:p-7 self-start">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                Ketentuan Pembayaran
              </p>
              <ul className="mt-4 space-y-3 text-sm text-ink">
                <li className="flex items-start gap-2.5">
                  <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                  <span>Uang pangkal dapat dicicil hingga 3 kali pembayaran.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                  <span>SPP bulanan sudah termasuk snack sehat anak.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                  <span>Potongan Early Bird 10% uang pangkal untuk Gelombang 1.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                  <span>Pertimbangan penyesuaian biaya berdasarkan pekerjaan &amp; pendapatan orang tua.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ===== SYARAT BERKAS & JADWAL GELOMBANG ===== */}
      <section id="syarat" className="scroll-mt-24 bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Syarat dan jadwal">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="font-heading text-xl font-extrabold text-primary">Syarat Berkas</h2>
            <p className="mt-1 text-sm text-ink-soft">Diunggah saat mendaftar online atau dibawa saat observasi.</p>

            <ul className="mt-5 space-y-2.5">
              {requirements.map((r) => (
                <li key={r} className="flex items-start gap-2.5 text-sm font-medium text-ink">
                  <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-xl font-extrabold text-primary">Jadwal Gelombang</h2>
            <p className="mt-1 text-sm text-ink-soft">Tahun Pelajaran {ppdb.academicYear}</p>

            <dl className="mt-5 space-y-3.5">
              {[
                { label: 'Gelombang 1 (Early Bird)', value: '1 Januari – 30 April 2026' },
                { label: 'Gelombang 2 (Reguler)', value: '1 Mei – 10 Juli 2026' },
                {
                  label: 'Observasi & Wawancara Umum',
                  value: ppdb.generalInterviewScheduledAt
                    ? `${new Intl.DateTimeFormat('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        dateStyle: 'long',
                        timeStyle: 'short',
                      }).format(new Date(ppdb.generalInterviewScheduledAt))} WIB${
                        ppdb.generalInterviewLocation ? ` (${ppdb.generalInterviewLocation})` : ''
                      }`
                    : 'Serentak sesuai jadwal gelombang aktif',
                },
                { label: 'MPLS & Masuk Sekolah', value: '17 – 21 Juli 2026' },
              ].map((s) => (
                <div key={s.label} className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
                  <dt className="text-sm text-ink-soft">{s.label}</dt>
                  <dd className="font-heading text-sm font-extrabold text-primary">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  )
}
