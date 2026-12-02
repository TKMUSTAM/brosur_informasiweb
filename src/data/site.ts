// ============================================================
// IDENTITAS & DATA UTAMA KB & TK INTERNASIONAL AL MUSTAM
// ============================================================

export const site = {
  name: 'KB & TK Internasional Al Mustam',
  shortName: 'KB & TK Al Mustam',
  legalName: 'Yayasan Rumah Neduh Al Mustam',
  tagline: 'Ramah Anak, Berakhlak Mulia, & Berjiwa Pancasila',
  description:
    'Kelompok Bermain (KB) dan Taman Kanak-Kanak Internasional Al Mustam di bawah naungan Yayasan Rumah Neduh Al Mustam, Kabupaten Bekasi. Menerapkan Kurikulum Merdeka PAUD, BTQ & Juz ’Amma, STEAM, serta Proyek P5.',
  accreditation: 'Kurikulum Merdeka PAUD',
  npsn: 'Kab. Bekasi',
  skKemenkumham: 'Yayasan Rumah Neduh Al Mustam',
  izinOperasional: 'Dinas Pendidikan Kabupaten Bekasi',
  foundedYear: 2016,

  contact: {
    address: 'Jl. Sengon Raya No. 73B, Kp. Lubang Buaya, Desa Cijengkol, Kec. Setu, Kab. Bekasi 17320',
    addressShort: 'Jl. Sengon Raya No. 73B, Cijengkol, Kec. Setu, Kab. Bekasi',
    phone: '+62 21 8765 4321',
    whatsapp: '6281234567890',
    whatsappDisplay: '0812-3456-7890',
    email: 'info@almustam.sch.id',
    emailAdm: 'ppdb@almustam.sch.id',
  },

  hours: 'Senin – Sabtu: 07.00 – 12.00 WIB',
  schoolHours: 'Sesi Pagi 07.00 – 10.00 WIB | Sesi Siang 09.00 – 12.00 WIB',

  social: {
    instagram: 'https://instagram.com/yayasanmustam',
    facebook: 'https://facebook.com/yayasanmustam',
    youtube: 'https://youtube.com/@yayasanmustam',
  },

  mapsEmbed:
    'https://maps.google.com/maps?q=Jl.+Sengon+Raya+No.+73B,+Cijengkol,+Setu,+Kabupaten+Bekasi&t=&z=15&ie=UTF8&iwloc=&output=embed',
  mapsLink: 'https://maps.google.com/?q=Jl.+Sengon+Raya+No.+73B,+Cijengkol,+Setu,+Kabupaten+Bekasi',
}

// ============================================================
// STRUKTUR NAVIGASI UTAMA (BERKELAS & TIDAK MENUMPUK)
// ============================================================

export type NavChild = {
  label: string
  href: string
  desc?: string
  badge?: string
}

export type NavItem = {
  label: string
  href: string
  children?: NavChild[]
}

export const navItems: NavItem[] = [
  { label: 'Beranda', href: '/' },
  {
    label: 'Profil',
    href: '/profil',
    children: [
      { label: 'Tentang Sekolah', href: '/profil', desc: 'Profil KB & TK Internasional Al Mustam & Yayasan Rumah Neduh' },
      { label: 'Visi, Misi & Tujuan', href: '/visi-misi', desc: 'Arah pendidikan ramah anak, Imtaq, Iptek & Pancasila' },
      { label: 'Pendidik & Struktur', href: '/organisasi', desc: 'Kepala sekolah & guru kelas berpendidikan S1' },
      { label: 'Fasilitas Sekolah', href: '/fasilitas', desc: '5 ruang kelas, halaman 300 m², ruang bermain, UKS & tempat ibadah' },
      { label: 'Legalitas & Landasan', href: '/legalitas', desc: 'Penyelenggaraan PAUD resmi di Kabupaten Bekasi' },
    ],
  },
  {
    label: 'Pendidikan',
    href: '/program',
    children: [
      { label: 'Semua Jenjang Kelas', href: '/program', desc: 'Ikhtisar Kelompok Bermain (KB), Kelompok A, dan Kelompok B' },
      { label: 'Kelompok Bermain / KB (3–4 Th)', href: '/program/kb', desc: 'Stimulasi sensori-motorik, kemandirian & sosialisasi ceria' },
      { label: 'Kelompok A (4–5 Tahun)', href: '/program/tk-a', desc: 'Kurikulum Merdeka Fase Fondasi, BTQ & literasi awal' },
      { label: 'Kelompok B Persiapan SD (5–6 Th)', href: '/program/tk-b', desc: 'Kesiapan masuk SD, literasi-numerasi, STEAM & Proyek P5' },
      { label: 'Kurikulum & Pembiasaan', href: '/kurikulum', desc: 'Kurikulum Merdeka, STEAM, P5, Ekskul & Jadwal Harian' },
    ],
  },
  {
    label: 'PPDB 2026/2027',
    href: '/ppdb',
    children: [
      { label: 'Info & Alur PPDB', href: '/ppdb' },
      { label: 'Biaya & Syarat', href: '/ppdb#biaya' },
      { label: 'Daftar Online', href: '/ppdb/daftar' },
      { label: 'Cek Status', href: '/ppdb/status' },
    ],
  },
  {
    label: 'Kegiatan Murid',
    href: '/galeri',
  },
  { label: 'Kontak', href: '/kontak' },
]
