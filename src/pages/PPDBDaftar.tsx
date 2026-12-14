import { Link } from 'react-router-dom'
import { useCMS } from '../hooks/useCMS'
import PPDBForm from '../components/forms/PPDBForm'
import { site } from '../data/site'
import { RiAlertLine, RiWhatsappLine, RiArrowLeftLine, RiInformationLine, RiRefreshLine } from 'react-icons/ri'

export default function PPDBDaftar() {
  const { data, ppdbOperational, refreshPpdbOperational } = useCMS()
  const ppdb = data.pageContent.ppdb
  const waves = ppdbOperational.waves
  const isAvailable = ppdbOperational.isOpen

  if (ppdbOperational.status === 'loading') {
    return (
      <div className="min-h-[75vh] bg-cream/60 px-4 py-16 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl border border-primary/15 bg-white p-8 text-center shadow-soft space-y-3">
          <p className="font-heading text-lg font-extrabold text-primary">
            Memeriksa Status Pendaftaran PPDB...
          </p>
          <p className="text-xs leading-relaxed text-ink-soft">
            Memvalidasi periode aktif, gelombang pendaftaran, kuota kursi, dan ketentuan usia langsung dari server resmi.
          </p>
        </div>
      </div>
    )
  }

  if (isAvailable) {
    return (
      <div className="min-h-[75vh] bg-cream/60 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <span className="inline-flex rounded-full border border-primary/10 bg-softgreen px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
              PPDB {ppdbOperational.academicYear ?? 'Aktif'}
            </span>
            <h1 className="mt-4 font-heading text-3xl font-extrabold text-primary sm:text-4xl">
              Formulir Pendaftaran Calon Siswa
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
              Isi data sesuai dokumen resmi. Setelah formulir dan berkas terkirim, simpan nomor registrasi untuk memantau proses verifikasi hingga penetapan.
            </p>
            <Link
              to="/ppdb/status"
              className="mt-4 inline-flex min-h-11 items-center rounded-full border border-primary/20 bg-white px-5 text-sm font-bold text-primary hover:bg-softgreen"
            >
              Cek status pendaftaran
            </Link>
          </div>
          <PPDBForm />
        </div>
      </div>
    )
  }

  const isConnectionOrConfigError = ppdbOperational.status === 'error'

  return (
    <div className="min-h-[75vh] bg-cream/60 py-16 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="rounded-3xl border border-amber-200 bg-white p-8 sm:p-10 shadow-soft text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
            <RiAlertLine className="h-8 w-8" />
          </div>

          <div className="inline-block rounded-full bg-rose-50 border border-rose-200 px-3.5 py-1 text-xs font-bold text-rose-700">
            Akses Formulir Pendaftaran Dikunci
          </div>

          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-primary">
            {isConnectionOrConfigError
              ? 'Status Pendaftaran Belum Dapat Diverifikasi'
              : 'Mohon Maaf, Pendaftaran PPDB Saat Ini Belum Dibuka'}
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-ink-soft max-w-xl mx-auto">
            {isConnectionOrConfigError
              ? ppdbOperational.error ||
                'Layanan metadata operasional PPDB sedang tidak tersedia. Formulir dikunci untuk menjaga keakuratan kuota dan syarat pendaftaran.'
              : ppdb.closedMessage ||
                'Mohon maaf, pendaftaran peserta didik baru saat ini belum dibuka atau kuota pada gelombang aktif telah terpenuhi. Silakan hubungi panitia melalui WhatsApp.'}
          </p>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            {isConnectionOrConfigError ? (
              <button
                type="button"
                onClick={() => void refreshPpdbOperational()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/25 bg-softgreen px-5 py-3 text-xs sm:text-sm font-bold text-primary hover:bg-primary hover:text-white transition-all"
              >
                <RiRefreshLine className="h-4 w-4" />
                <span>Periksa Ulang Status</span>
              </button>
            ) : null}

            <a
              href={`https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(
                'Assalamualaikum Admin, saya ingin menanyakan jadwal pendaftaran PPDB KB & TK Internasional Al Mustam.',
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-soft hover:bg-primary-light transition-all"
            >
              <RiWhatsappLine className="h-4 w-4 text-gold" />
              <span>Daftar Tunggu via WhatsApp</span>
            </a>

            <Link
              to="/ppdb"
              className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-cream/70 px-6 py-3 text-xs sm:text-sm font-bold text-primary hover:bg-cream transition-all"
            >
              <RiInformationLine className="h-4 w-4 text-gold-dark" />
              <span>Lihat Syarat &amp; Biaya</span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white px-5 py-3 text-xs sm:text-sm font-bold text-ink-soft hover:bg-slate-50 transition-all"
            >
              <RiArrowLeftLine className="h-4 w-4" />
              <span>Ke Beranda</span>
            </Link>
          </div>
        </div>

        {waves.length > 0 ? (
          <div className="space-y-4">
            <div className="text-center sm:text-left">
              <h2 className="font-heading text-lg font-bold text-primary">
                Jadwal &amp; Status Gelombang Pendaftaran
              </h2>
              <p className="text-xs text-ink-mute">
                Informasi gelombang periode {ppdbOperational.academicYear ?? 'aktif'} dari server PPDB
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {waves.map((wave, idx) => (
                <div key={wave.id} className="rounded-2xl border border-primary/10 bg-white p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-xs font-black uppercase tracking-wider text-primary">
                      Gelombang {idx + 1}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        wave.status === 'OPEN'
                          ? 'bg-emerald-100 text-emerald-800'
                          : wave.status === 'CLOSED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {wave.status === 'OPEN' ? 'DIBUKA' : wave.status === 'CLOSED' ? 'DITUTUP' : 'BELUM DIBUKA'}
                    </span>
                  </div>

                  <h3 className="font-heading text-sm font-bold text-primary">{wave.name}</h3>
                  <p className="text-xs text-ink-mute">
                    <strong>Jadwal:</strong>{' '}
                    {wave.period || (wave.startDate && wave.endDate ? `${wave.startDate} – ${wave.endDate}` : '-')}
                  </p>
                  {(typeof wave.remainingQuota === 'number' || wave.quota) && (
                    <p className="text-xs text-ink-soft">
                      <strong>Kuota:</strong>{' '}
                      {typeof wave.remainingQuota === 'number'
                        ? `Sisa ${wave.remainingQuota} kursi`
                        : wave.quota}
                    </p>
                  )}
                  {wave.description && (
                    <p className="text-xs text-ink-soft border-t border-primary/5 pt-2 italic">
                      &ldquo;{wave.description}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
