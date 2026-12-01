// ============================================================
// PENGETAHUAN CHATBOT LAYANAN INFORMASI
// ------------------------------------------------------------
// Edit konten jawaban di file ini. Struktur intent:
//  - strong:  kata kunci sangat spesifik (bobot ×3)
//  - keywords: kata kunci pendukung (bobot = panjang kata)
//  - links:    tombol cepat yang mengarah ke halaman terkait
// ============================================================

export type ChatLink = { label: string; href: string }

export type ChatIntent = {
  id: string
  strong?: string[]
  keywords: string[]
  answer: string
  links?: ChatLink[]
  suggestions?: string[]
}

export const FALLBACK: ChatIntent = {
  id: 'fallback',
  keywords: [],
  answer:
    'Maaf, saya belum menemukan jawaban untuk pertanyaan tersebut. Silakan coba pertanyaan lain atau hubungi kami langsung melalui WhatsApp untuk bantuan lebih lanjut.',
  links: [{ label: 'Hubungi via WhatsApp', href: '/kontak' }],
  suggestions: ['Bagaimana cara mendaftar PPDB?', 'Apa saja program pendidikannya?', 'Bagaimana kurikulum 5 sentra?'],
}

export const chatIntents: ChatIntent[] = [
  // ===== SAPAAN =====
  {
    id: 'greeting',
    strong: ['assalamualaikum', 'assalamu\'alaikum'],
    keywords: ['halo', 'hai', 'hello', 'hi', 'selamat pagi', 'selamat siang', 'selamat sore', 'permisi', 'pagi', 'siang'],
    answer:
      'Assalamualaikum! Selamat datang di layanan informasi Yayasan & TK Islam Al-Mustam. Ada yang bisa kami bantu mengenai pendaftaran (PPDB), kurikulum 5 sentra, biaya sekolah, atau kunjungan sekolah?',
    suggestions: ['Bagaimana cara mendaftar PPDB?', 'Apa saja program pendidikannya?', 'Berapa rincian biaya sekolah?'],
  },
  {
    id: 'thanks',
    keywords: ['terima kasih', 'makasih', 'syukron', 'jazakallah', 'jazakallahu', 'thanks', 'thank'],
    answer:
      'Sama-sama! Senang bisa membantu. Jika ada pertanyaan lain seputar Yayasan Mustam, jangan ragu untuk bertanya kembali.',
  },
  {
    id: 'bye',
    keywords: ['selamat tinggal', 'sampai jumpa', 'dadah', 'bye', 'permisi dulu'],
    answer:
      'Terima kasih sudah menghubungi kami. Assalamualaikum warahmatullahi wabarakatuh!',
  },

  // ===== PPDB =====
  {
    id: 'ppdb_umum',
    strong: ['ppdb', 'mendaftar', 'daftar sekolah', 'daftar tk', 'daftar kb', 'daftar tpa'],
    keywords: ['daftar', 'pendaftaran', 'formulir', 'cara daftar', 'mendaftarkan', 'registrasi', 'enrollment', 'siswa baru'],
    answer:
      'PPDB (Penerimaan Peserta Didik Baru) Tahun Ajaran 2026/2027 telah dibuka untuk TPA, KB, TK A, dan TK B.\n\nAlurnya mudah: isi formulir online -> verifikasi data -> observasi ramah anak -> pengumuman -> daftar ulang.',
    links: [
      { label: 'Isi Formulir PPDB', href: '/ppdb/daftar' },
      { label: 'Lihat Alur PPDB', href: '/ppdb' },
    ],
    suggestions: ['Apa saja syarat pendaftarannya?', 'Berapa biaya pendidikannya?', 'Kapan batas pendaftarannya?'],
  },
  {
    id: 'ppdb_syarat',
    strong: ['syarat pendaftaran', 'persyaratan pendaftaran', 'syarat', 'persyaratan', 'berkas', 'dokumen'],
    keywords: ['pendaftaran', 'kk', 'akta', 'akta kelahiran', 'kartu keluarga', 'foto anak', 'pas foto', 'kelengkapan'],
    answer:
      'Persyaratan pendaftaran PPDB cukup sederhana:\n\n1. Fotokopi Kartu Keluarga\n2. Fotokopi Akta Kelahiran\n3. Fotokopi KTP Orang Tua / Wali\n4. Pas foto anak 3x4 (2 lembar)\n5. Mengisi formulir pendaftaran online.',
    links: [{ label: 'Detail Persyaratan', href: '/ppdb' }],
  },
  {
    id: 'ppdb_jadwal',
    strong: ['batas pendaftaran', 'jadwal pendaftaran', 'gelombang'],
    keywords: ['kapan', 'tanggal', 'jadwal', 'ditutup', 'dibuka', 'ppdb', 'pendaftaran', 'buka pendaftaran', 'tenggat', 'deadline', 'tahun ajaran'],
    answer:
      'Jadwal penting PPDB 2026/2027:\n\n• Gelombang 1 (Early Bird): 1 Januari – 30 April 2026\n• Gelombang 2 (Reguler): 1 Mei – 10 Juli 2026\n• MPLS / Tahun ajaran baru: Juli 2026\n\nKuota terbatas setiap gelombang, sebaiknya segera mendaftar.',
    links: [{ label: 'Jadwal Lengkap PPDB', href: '/ppdb' }],
  },
  {
    id: 'ppdb_biaya',
    strong: ['biaya', 'spp', 'uang pangkal', 'biaya pendidikan'],
    keywords: ['harga', 'tarif', 'bayar', 'pembayaran', 'cicilan', 'murah', 'berapa'],
    answer:
      'Biaya pendidikan di TK Islam Al-Mustam disampaikan secara transparan dan uang pangkal dapat dicicil hingga 3 kali. Rincian lengkap pendaftaran, seragam, buku sentra, dan SPP bulanan tersedia di halaman PPDB.',
    links: [{ label: 'Lihat Rincian Biaya', href: '/ppdb#biaya' }],
    suggestions: ['Apa saja syarat pendaftarannya?', 'Apa saja program pendidikannya?'],
  },

  // ===== PROGRAM =====
  {
    id: 'program_umum',
    strong: ['program pendidikan', 'jenjang', 'kelas apa saja'],
    keywords: ['program', 'sekolah', 'tingkat', 'taman kanak', 'playgroup', 'paud'],
    answer:
      'Yayasan Mustam memiliki 4 program pendidikan:\n\n1. TPA: Taman Pendidikan Al-Qur\'an (usia 4–12 tahun)\n2. KB: Kelompok Bermain (usia 3–4 tahun)\n3. TK A: usia 4–5 tahun\n4. TK B: usia 5–6 tahun\n\nSemua program memadukan Kurikulum Merdeka dengan muatan diniyah.',
    links: [{ label: 'Lihat Semua Program', href: '/program' }],
    suggestions: ['Apa yang dipelajari di TK A?', 'Berapa usia minimal masuk KB?', 'Apa itu kurikulum diniyah?'],
  },
  {
    id: 'program_tpa',
    strong: ['tpa', 'taman pendidikan al-qur'],
    keywords: ['iqra', 'mengaji', 'al-qur\'an', 'tahsin', 'tahfiz', 'hafalan surat', 'tilawah', 'hijaiyah'],
    answer:
      'TPA (Taman Pendidikan Al-Qur\'an) diperuntukkan bagi anak usia 4–12 tahun. Anak belajar membaca Al-Qur\'an dengan metode iqra hingga tilawah, hafalan surat pendek dan doa harian, serta praktik wudhu dan sholat.\n\nJadwal: Senin–Kamis, 15.30–17.00 WIB. Rasio kelas 1:8 dengan ustadz/ustadzah bersertifikat.',
    links: [{ label: 'Detail TPA', href: '/program/tpa' }],
  },
  {
    id: 'program_kb',
    strong: ['kelompok bermain', 'kb'],
    keywords: ['playgroup', 'usia 3', 'balita', 'bermain sambil belajar'],
    answer:
      'KB (Kelompok Bermain) untuk anak usia 3–4 tahun. Anak belajar bersosialisasi, stimulasi motorik, pengenalan huruf dan angka, kegiatan seni, serta pembiasaan doa dan adab.\n\nJadwal: Senin–Jumat, 07.30–10.00 WIB. Rasio guru 1:6 agar pendampingan optimal.',
    links: [{ label: 'Detail KB', href: '/program/kb' }],
  },
  {
    id: 'program_tka',
    strong: ['tk a', 'tk-a', 'usia 4–5', 'usia 4-5'],
    keywords: ['kelas a', 'kelompok a'],
    answer:
      'TK A diperuntukkan bagi anak usia 4–5 tahun. Materinya mencakup calistung menyenangkan, hafalan doa dan surat pendek, praktik ibadah ringan, serta seni, musik, dan gerak.\n\nJadwal: Senin–Jumat, 07.30–11.00 WIB. Kapasitas 14 anak per kelas dengan rasio 1:7.',
    links: [{ label: 'Detail TK A', href: '/program/tk-a' }],
  },
  {
    id: 'program_tkb',
    strong: ['tk b', 'tk-b', 'usia 5–6', 'usia 5-6'],
    keywords: ['kelas b', 'kelompok b', 'kesiapan sd', 'masuk sd'],
    answer:
      'TK B diperuntukkan bagi anak usia 5–6 tahun, mempersiapkan anak memasuki jenjang SD: kesiapan membaca-menulis-berhitung, target hafalan lebih tinggi, praktik sholat, dan simulasi transisi ke SD.\n\nJadwal: Senin–Jumat, 07.30–11.30 WIB.',
    links: [{ label: 'Detail TK B', href: '/program/tk-b' }],
  },

  // ===== KURIKULUM =====
  {
    id: 'kurikulum',
    strong: ['kurikulum', 'kurikulum merdeka', 'muatan diniyah', 'diniyah'],
    keywords: ['materi', 'pelajaran', 'hafalan', 'doa harian', 'akhlak', 'adab', 'calistung', 'numerasi', 'pembelajaran'],
    answer:
      'Kami memadukan dua kurikulum:\n\n1. Kurikulum Merdeka, kerangka belajar nasional yang berpusat pada anak.\n2. Muatan Diniyah, pembiasaan ibadah dan akhlak sebagai pondasi karakter.\n\nMateri unggulan: Al-Qur\'an & Iqra, hafalan doa harian, hafalan surat pendek, akhlak & adab, praktik ibadah, bahasa, numerasi dasar, seni, motorik, serta sosial-emosional.',
    links: [{ label: 'Detail Kurikulum', href: '/kurikulum' }],
  },

  // ===== GURU =====
  {
    id: 'guru',
    strong: ['tenaga pendidik'],
    keywords: ['guru', 'ustadz', 'ustadzah', 'pengajar', 'pendidik', 'sertifikat', 'kualifikasi'],
    answer:
      'Yayasan Mustam memiliki 12 tenaga pendidik yang berdedikasi, terdiri dari ustadz/ustadzah bersertifikat untuk pengajaran Al-Qur\'an dan guru TK/KB lulusan S1 kependidikan. Setiap kelas didampingi 1–2 guru dengan rasio yang terkontrol.',
    links: [{ label: 'Struktur Organisasi', href: '/organisasi' }],
  },

  // ===== FASILITAS =====
  {
    id: 'fasilitas',
    strong: ['fasilitas'],
    keywords: ['ruang kelas', 'ac', 'bermain', 'mushola', 'perpustakaan', 'seni', 'kreativitas', 'taman', 'gedung'],
    answer:
      'Fasilitas kami dirancang aman dan ramah anak: 6 ruang kelas ber-AC, mushola untuk praktik ibadah, area bermain outdoor & indoor, perpustakaan mini, ruang seni & kreativitas, serta ruang guru dan kantor.',
    links: [{ label: 'Lihat Fasilitas', href: '/fasilitas' }],
  },

  // ===== PROFIL & KONTAK =====
  {
    id: 'profil',
    strong: ['tentang yayasan', 'profil yayasan', 'tentang kami', 'visi misi', 'sejarah'],
    keywords: ['profil', 'sejarah', 'visi', 'misi', 'filosofi', 'didirikan', 'berdiri'],
    answer:
      'TK Islam Al-Mustam adalah lembaga pendidikan anak usia dini yang menaungi TPA, KB, TK A, dan TK B. Berdiri sejak 2016, kami berkomitmen membentuk generasi Qur’ani yang beradab dan cerdas holistik.',
    links: [
      { label: 'Profil Sekolah', href: '/profil' },
      { label: 'Visi & Misi', href: '/visi-misi' },
    ],
  },
  {
    id: 'lokasi',
    strong: ['alamat', 'lokasi', 'di mana', 'dimana'],
    keywords: ['maps', 'gedung', 'alamat sekolah', 'petunjuk', 'arah', 'bekasi', 'setu', 'cijengkol'],
    answer:
      'KB & TK Internasional Al Mustam berlokasi di Jl. Sengon Raya No. 73B, Kampung Lubang Buaya, Desa Cijengkol, Kecamatan Setu, Kabupaten Bekasi 17320. Anda dapat melihat peta lokasi di halaman kontak.',
    links: [{ label: 'Lihat Peta Lokasi', href: '/kontak' }],
  },
  {
    id: 'kontak',
    strong: ['kontak', 'hubungi', 'whatsapp'],
    keywords: ['telepon', 'telpon', 'email', 'instagram', 'facebook', 'youtube', 'admin', 'sekretariat'],
    answer:
      'Anda dapat menghubungi kami melalui:\n\n• WhatsApp: +62 812-3456-7890\n• Email: halo@yayasanmustam.id\n• Telepon: (021) 1234-5678\n\nJam operasional: Senin–Jumat, 07.00–15.00 WIB.',
    links: [{ label: 'Halaman Kontak', href: '/kontak' }],
  },
  {
    id: 'jam_operasional',
    strong: ['jam operasional', 'jam buka'],
    keywords: ['kunjungan', 'tour', 'study tour', 'open house', 'datang', 'berkunjung'],
    answer:
      'Jam operasional yayasan: Senin–Jumat, 07.00–15.00 WIB. Kami terbuka untuk kunjungan orang tua. Disarankan membuat janji terlebih dahulu melalui WhatsApp agar bisa didampingi tim kami.',
    links: [{ label: 'Hubungi Kami', href: '/kontak' }],
  },

  // ===== KEGIATAN MURID =====
  {
    id: 'galeri',
    keywords: ['galeri', 'foto', 'dokumentasi', 'video', 'kegiatan', 'acara', 'aktivitas'],
    answer:
      'Dokumentasi foto kegiatan belajar sentra, murojaah, PHBI, sosial, dan outing murid dapat dilihat di halaman Kegiatan Murid. Foto-foto tersusun rapi dan dapat difilter per kategori.',
    links: [{ label: 'Lihat Foto Kegiatan Murid', href: '/galeri' }],
  },
]

/** Pertanyaan cepat yang ditampilkan saat panel pertama dibuka. */
export const quickReplies = [
  'Bagaimana cara mendaftar PPDB?',
  'Apa saja program pendidikannya?',
  'Apa saja kurikulum & proyek P5?',
  'Apa saja ekstrakurikuler & pembiasaannya?',
  'Apa saja fasilitas sekolah?',
  'Di mana lokasi sekolah?',
]
