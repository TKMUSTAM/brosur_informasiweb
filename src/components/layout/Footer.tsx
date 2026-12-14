import { Link } from 'react-router-dom'
import Logo from './Logo'
import { useCMS } from '../../hooks/useCMS'
import {
  FaLocationDot,
  FaEnvelope,
  FaWhatsapp,
  FaInstagram,
  FaFacebookF,
  FaYoutube,
  FaClock,
} from 'react-icons/fa6'

const footerColumns = [
  {
    title: 'Sekolah',
    links: [
      { label: 'Tentang Sekolah', href: '/profil' },
      { label: 'Visi & Misi', href: '/visi-misi' },
      { label: 'Guru & Struktur', href: '/organisasi' },
      { label: 'Fasilitas', href: '/fasilitas' },
      { label: 'Kegiatan Murid', href: '/galeri' },
    ],
  },
  {
    title: 'Pendidikan',
    links: [
      { label: 'Kelompok Bermain (KB)', href: '/program/kb' },
      { label: 'Kelompok A (4–5 Th)', href: '/program/tk-a' },
      { label: 'Kelompok B (5–6 Th)', href: '/program/tk-b' },
      { label: 'Kurikulum & Jadwal', href: '/kurikulum' },
    ],
  },
  {
    title: 'PPDB & Layanan',
    links: [
      { label: 'Info PPDB', href: '/ppdb' },
      { label: 'Daftar Online', href: '/ppdb/daftar' },
      { label: 'Cek Status PPDB', href: '/ppdb/status' },
      { label: 'Hubungi Sekolah', href: '/kontak' },
    ],
  },
]

export default function Footer() {
  const { data, ppdbOperational } = useCMS()
  const site = data.site

  return (
    <footer className="mt-auto bg-primary-deep text-white">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 sm:pt-14 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.45fr_1fr_1fr_1fr] lg:gap-12">
          {/* Identitas & Kontak Singkat */}
          <div className="space-y-4">
            <Logo light />
            <p className="max-w-sm text-xs leading-relaxed text-white/70 sm:text-sm">
              {site.legalName} · {site.accreditation}
            </p>

            <ul className="space-y-2.5 pt-1 text-xs text-white/80 sm:text-sm">
              <li className="flex items-start gap-2.5">
                <FaLocationDot className="mt-1 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                <a
                  href={site.mapsLink}
                  target="_blank"
                  rel="noreferrer"
                  className="leading-relaxed transition-colors hover:text-gold"
                >
                  {site.contact.address}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <FaWhatsapp className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                <a
                  href={`https://wa.me/${site.contact.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold transition-colors hover:text-gold"
                >
                  {site.contact.whatsappDisplay}
                </a>
                <span className="text-white/30">·</span>
                <FaEnvelope className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                <a
                  href={`mailto:${site.contact.email}`}
                  className="truncate transition-colors hover:text-gold"
                >
                  {site.contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-white/70">
                <FaClock className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                <span>{site.hours}</span>
              </li>
            </ul>

            <div className="flex items-center gap-2 pt-1">
              {[
                { icon: FaInstagram, href: site.social.instagram, label: 'Instagram' },
                { icon: FaFacebookF, href: site.social.facebook, label: 'Facebook' },
                { icon: FaYoutube, href: site.social.youtube, label: 'YouTube' },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white/85 transition-colors hover:bg-gold hover:text-primary-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* 3 Kolom Navigasi Rapi */}
          {footerColumns.map((col) => (
            <nav key={col.title} aria-label={`Footer: ${col.title}`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gold-light">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      to={l.href}
                      className="text-sm text-white/75 transition-colors hover:text-gold"
                    >
                      {l.href === '/ppdb'
                        ? ppdbOperational.academicYear
                          ? `Info PPDB ${ppdbOperational.academicYear}`
                          : 'Info PPDB'
                        : l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bar Bawah Ringkas */}
        <div className="mt-10 flex flex-col items-center justify-center gap-3 pt-6 text-xs text-white/55 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}</p>
        </div>
      </div>
    </footer>
  )
}
