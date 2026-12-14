import { FaWhatsapp } from 'react-icons/fa6'
import SectionHeading from '../components/ui/SectionHeading'
import Reveal from '../components/ui/Reveal'
import { ButtonLink } from '../components/ui/Buttons'
import { useCMS } from '../hooks/useCMS'

const defaultTimeline = [
  { no: '01', title: 'Isi Formulir Online', desc: 'Isi data orang tua dan calon murid melalui portal mandiri PPDB Al-Mustam.' },
  { no: '02', title: 'Unggah Berkas', desc: 'Upload foto/scan dokumen persyaratan pendaftaran sesuai daftar resmi.' },
  { no: '03', title: 'Konfirmasi WhatsApp', desc: 'Dapatkan nomor registrasi dan jadwal observasi ramah anak dari panitia.' },
  { no: '04', title: 'Observasi Ceria', desc: 'Sesi temu ramah anak bersama ustadzah untuk pemetaan gaya belajar anak.' },
  { no: '05', title: 'Daftar Ulang & Seragam', desc: 'Penerbitan Nomor Induk Siswa (NIS) resmi dan pengambilan perlengkapan seragam.' },
]

export default function PPDBSection() {
  const { data, ppdbOperational } = useCMS()
  const { site } = data
  const ppdb = data.pageContent.ppdb
  const waves = ppdbOperational.waves
  const isOpen = ppdbOperational.isOpen
  const yearLabel = ppdbOperational.academicYear ? `Tahun Pelajaran ${ppdbOperational.academicYear}` : 'Informasi Penerimaan Murid Baru'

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

  return (
    <section
      className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24"
      aria-label={`PPDB ${ppdbOperational.academicYear || 'Al-Mustam'}`}
    >
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow={yearLabel}
          title={ppdb.headline || 'Pendaftaran Peserta Didik Baru (PPDB)'}
          subtitle={
            ppdb.description ||
            'Alur pendaftaran online yang ringkas, transparan, dan mudah diakses orang tua.'
          }
        />

        {/* 5 Langkah PPDB bersih tanpa garis pembatas tipis */}
        <ol className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {timeline.map((step) => (
            <li key={`${step.no}-${step.title}`} className="rounded-2xl bg-white p-5">
              <span className="font-heading text-xs font-extrabold tabular-nums text-gold-dark">{step.no}</span>
              <h3 className="mt-2 font-heading text-sm font-extrabold text-primary sm:text-[15px]">{step.title}</h3>
              {step.desc ? (
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{step.desc}</p>
              ) : null}
            </li>
          ))}
        </ol>

        {/* Asymmetric Split: Gelombang on Left + Action Panel on Right */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="flex flex-col gap-3.5">
            {ppdbOperational.status === 'loading' ? (
              <div className="rounded-2xl bg-white p-6 text-sm text-ink-soft">
                Memuat status gelombang pendaftaran dari server PPDB...
              </div>
            ) : ppdbOperational.status === 'error' ? (
              <div className="rounded-2xl border border-amber-200 bg-white p-6 text-sm text-ink-soft">
                Status gelombang PPDB belum dapat terhubung ke server operasional. Silakan hubungi panitia melalui WhatsApp untuk informasi terbaru.
              </div>
            ) : waves.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-sm text-ink-soft">
                Belum ada gelombang pendaftaran aktif yang dibuka untuk periode ini.
              </div>
            ) : (
              waves.map((wave, idx) => (
                <div key={wave.id} className="flex flex-1 flex-col justify-center rounded-2xl bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-[11px] font-extrabold uppercase tracking-wider text-ink-mute">
                      Gelombang {idx + 1}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        wave.status === 'OPEN'
                          ? 'bg-emerald-100 text-emerald-800'
                          : wave.status === 'CLOSED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {wave.status === 'OPEN' ? 'DIBUKA' : wave.status === 'CLOSED' ? 'DITUTUP' : 'SEGERA'}
                    </span>
                  </div>
                  <h4 className="mt-1.5 font-heading text-base font-extrabold text-primary">{wave.name}</h4>
                  <p className="mt-1 text-xs text-ink-soft">
                    {wave.period || (wave.startDate && wave.endDate ? `${wave.startDate} – ${wave.endDate}` : 'Jadwal mengikuti periode aktif')}
                    {typeof wave.remainingQuota === 'number'
                      ? ` • Sisa kuota ${wave.remainingQuota} kursi`
                      : wave.quota
                        ? ` • ${wave.quota}`
                        : ''}
                  </p>
                </div>
              ))
            )}
          </div>

          <Reveal className="flex flex-col justify-between rounded-2xl bg-primary p-6 text-white sm:p-8">
            <div>
              <span
                className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                  isOpen ? 'bg-gold/20 text-gold-light' : 'bg-white/15 text-white'
                }`}
              >
                {ppdbOperational.status === 'loading'
                  ? 'Memeriksa Status PPDB...'
                  : isOpen
                    ? 'Pendaftaran Dibuka'
                    : 'Pendaftaran Ditutup'}{' '}
                · KB, Kelompok A &amp; B
              </span>
              <h3 className="mt-4 font-heading text-xl font-extrabold leading-snug text-white sm:text-2xl">
                {isOpen ? 'Siap Mendaftarkan Buah Hati Anda?' : 'Pendaftaran Saat Ini Belum Dibuka'}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/80">
                {isOpen
                  ? 'Isi formulir pendaftaran online secara mandiri dan pantau status verifikasi berkas langsung dari website.'
                  : ppdb.closedMessage ||
                    'Pendaftaran belum dibuka atau kuota gelombang aktif telah terpenuhi. Hubungi panitia untuk informasi jadwal gelombang berikutnya.'}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {isOpen ? (
                <ButtonLink to="/ppdb/daftar" variant="gold" size="lg" withArrow className="rounded-xl font-bold">
                  Buka Formulir PPDB
                </ButtonLink>
              ) : (
                <ButtonLink
                  to="/ppdb"
                  variant="white"
                  size="lg"
                  className="rounded-xl border border-white/20 bg-white/10 font-bold text-white hover:bg-white/20"
                >
                  Lihat Syarat &amp; Biaya
                </ButtonLink>
              )}

              <a
                href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(
                  isOpen
                    ? 'Assalamualaikum Panitia PPDB, saya ingin konsultasi pendaftaran murid baru KB & TK Internasional Al Mustam.'
                    : 'Assalamualaikum Panitia PPDB, saya ingin menanyakan jadwal pembukaan gelombang pendaftaran berikutnya di KB & TK Internasional Al Mustam.',
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <FaWhatsapp className="h-4 w-4 text-gold-light" aria-hidden="true" />
                <span>Konsultasi Panitia</span>
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
