// ============================================================
// DATA PROGRAM PENDIDIKAN & KURIKULUM — KB & TK INTERNASIONAL AL MUSTAM
// Berdasarkan KOSP Tahun Pelajaran 2026/2027
// ============================================================

export type Program = {
  slug: string
  code: string
  name: string
  subtitle: string
  age: string
  ageRange: string
  color: 'green' | 'blue' | 'gold' | 'red'
  icon: string
  description: string
  highlights: string[]
  schedule: string
  capacity: string
  ratio: string
  image: string
  objectives: string[]
}

export const programs: Program[] = [
  {
    slug: 'kb',
    code: 'KB',
    name: 'Kelompok Bermain (KB)',
    subtitle: 'Bermain Bermakna, Motorik & Pembiasaan Akhlak',
    age: '3–4 Tahun',
    ageRange: 'Usia 3–4 tahun',
    color: 'blue',
    icon: 'blocks',
    description:
      'Langkah awal pendidikan anak usia dini dengan pendekatan Merdeka Bermain. Fokus pada stimulasi motorik kasar dan halus, kemandirian diri, sosialisasi ceria, serta pengenalan doa harian dan nilai kebaikan bersama guru S1 PAUD.',
    highlights: [
      'Stimulasi motorik kasar, halus, dan sensori',
      'Pembiasaan doa harian & akhlak mulia',
      'Pengenalan warna, bentuk, dan cerita bergambar',
      'Kemandirian dasar & regulasi emosi anak',
      'Ekstrakurikuler Menyanyi dan Menari',
    ],
    schedule: 'Senin–Sabtu, Sesi Pagi (07.00–10.00) / Siang (09.00–12.00)',
    capacity: 'Rombel terkontrol',
    ratio: 'Pendampingan Guru S1',
    image: '/images/content/prog-kb.jpg',
    objectives: [
      'Anak nyaman beradaptasi di lingkungan sekolah dan senang belajar',
      'Koordinasi motorik, bahasa lisan, dan rasa ingin tahu berkembang optimal',
      'Terbiasa menjaga kebersihan diri dan bersikap santun kepada teman serta guru',
    ],
  },
  {
    slug: 'tk-a',
    code: 'Kelompok A',
    name: 'Kelompok A (TK A)',
    subtitle: 'Kurikulum Merdeka Fase Fondasi, BTQ & STEAM',
    age: '4–5 Tahun',
    ageRange: 'Usia 4–5 tahun',
    color: 'gold',
    icon: 'pencil',
    description:
      'Pembelajaran berdiferensiasi sesuai kesiapan dan minat anak. Memadukan BTQ serta hafalan Juz ’Amma, penguatan literasi dan numerasi harian 30 menit, eksperimen STEAM sederhana, dan proyek P5 Profil Pelajar Pancasila.',
    highlights: [
      'BTQ, hafalan doa sehari-hari & Juz ’Amma (Senin–Kamis)',
      'Pendampingan Literasi & Numerasi 30 menit setiap hari',
      'Pembelajaran STEAM & media konten digital aman',
      '2 Proyek P5 tahunan (Berbhineka Tetap Satu & Chef Cilik)',
      'Ekstrakurikuler Menyanyi (Senin) & Menari (Selasa)',
    ],
    schedule: 'Senin–Sabtu, Sesi Pagi (07.00–10.00) / Siang (09.00–12.00)',
    capacity: '3 Rombel (A1, A2, A3)',
    ratio: 'Guru Kelas S1',
    image: '/images/content/prog-tk-a.jpg',
    objectives: [
      'Mengenal nilai agama, praktik ibadah dasar, dan akhlak mulia',
      'Menunjukkan minat pramembaca, pramenulis, dan berhitung konkret',
      'Mampu berkolaborasi dalam kelompok dan menghargai keberagaman budaya',
    ],
  },
  {
    slug: 'tk-b',
    code: 'Kelompok B',
    name: 'Kelompok B (Persiapan SD)',
    subtitle: 'Kematangan Literasi, Numerasi, Kemandirian & Kesiapan SD',
    age: '5–6 Tahun',
    ageRange: 'Usia 5–6 tahun',
    color: 'green',
    icon: 'star',
    description:
      'Program pemantapan Fase Fondasi untuk menyiapkan transisi matang ke jenjang Sekolah Dasar. Memperkuat kemampuan berpikir kritis, kreatif, problem solving, kemandirian penuh, BTQ & hafalan Juz ’Amma, serta kesiapan belajar SD.',
    highlights: [
      'Pemantapan kesiapan membaca, menulis & numerasi logis',
      'Model belajar Problem, Project, Cooperative & Discovery Learning',
      'Penguatan BTQ, doa harian, dan Juz ’Amma',
      'Pembiasaan Bank Sampah, Jumat Bersih & Jumat Sehat',
      'Asesmen ramah anak (catatan anekdot, hasil karya & foto berseri)',
    ],
    schedule: 'Senin–Sabtu, Sesi Pagi (07.00–10.00) / Siang (09.00–12.00)',
    capacity: '4 Rombel (B1, B2, B3, B4)',
    ratio: 'Guru Kelas S1',
    image: '/images/content/prog-tk-b.jpg',
    objectives: [
      'Siap memasuki jenjang Sekolah Dasar (SD) secara akademik dan emosional',
      'Mampu bernalar kritis, menyampaikan gagasan, dan memecahkan masalah sederhana',
      'Memiliki karakter berakhlak mulia, mandiri, kreatif, dan cinta tanah air',
    ],
  },
]

// ============================================================
// 4 TEMA INTRAKURIKULER (TABEL 1.2 & 1.3 KOSP 2026/2027)
// ============================================================
export const learningThemes = [
  {
    id: 'cinta-indonesia',
    semester: 'Semester 1',
    title: 'Aku Cinta Indonesia',
    desc: 'Mengenal diri, keluarga, hewan Indonesia, perayaan HUT RI, dan keragaman budaya.',
  },
  {
    id: 'sayang-bumi',
    semester: 'Semester 1',
    title: 'Aku Sayang Bumi',
    desc: 'Berkebun, memilah sampah daur ulang, eksperimen air-udara-api, dan mengenal alam.',
  },
  {
    id: 'bermain-kerjasama',
    semester: 'Semester 2',
    title: 'Bermain & Bekerja Sama',
    desc: 'Mengenal transportasi darat-air-udara, alam semesta, rekreasi, dan dunia binatang.',
  },
  {
    id: 'imajinasiku',
    semester: 'Semester 2',
    title: 'Imajinasiku',
    desc: 'Mengamati cuaca serta mengenal aneka profesi cita-cita: TNI-Polri, Koki, Pilot, dan Guru.',
  },
]

// ============================================================
// 2 PROYEK P5 & 4 MODEL PEMBELAJARAN (TABEL 2.9, 2.10 & BAB III)
// ============================================================
export const p5Projects = [
  {
    id: 'p5-sem1',
    badge: 'Semester 1 · Desember',
    name: 'Berbhineka Tetap Satu',
    desc: 'Mengenal rumah adat, lagu daerah, dan kolase budaya, ditutup pawai serta peragaan busana adat.',
  },
  {
    id: 'p5-sem2',
    badge: 'Semester 2 · Mei–Juni',
    name: 'Chef / Koki Cilik',
    desc: 'Mengenal buah nusantara dan berkunjung ke kebun buah, ditutup praktik cooking class sate buah.',
  },
]

export const learningModels = [
  'Problem Based Learning',
  'Project Based Learning',
  'Cooperative Learning',
  'Discovery Learning',
]

export const sentraList = [
  ...learningThemes.map((t) => ({
    id: t.id,
    name: t.title,
    badge: t.semester,
    desc: t.desc,
    color: 'emerald',
  })),
  ...p5Projects.map((p) => ({
    id: p.id,
    name: p.name,
    badge: p.badge,
    desc: p.desc,
    color: 'amber',
  })),
]

// ============================================================
// EKSTRAKURIKULER RESMI (TABEL 3.1 KOSP 2026/2027)
// ============================================================
export const extracurriculars = [
  {
    name: 'Menyanyi',
    schedule: 'Setiap Senin',
    desc: 'Melatih keberanian, kreativitas, dan kemandirian anak lewat lagu anak dan lagu daerah.',
  },
  {
    name: 'Menari',
    schedule: 'Setiap Selasa',
    desc: 'Mengolah motorik dalam gerak seirama, melatih kekompakan, dan mengenalkan budaya bangsa.',
  },
]

// ============================================================
// JADWAL RUTINITAS HARIAN (TABEL 4.3 KOSP 2026/2027)
// ============================================================
export const dailyRoutines = [
  {
    time: '07.00 – 07.15',
    altTime: '09.00 – 09.15',
    title: 'Pemanasan & Olah Tubuh',
    desc: 'Berbaris rapi dan gerak pagi ceria sebelum masuk kelas.',
  },
  {
    time: '07.15 – 07.45',
    altTime: '09.15 – 09.45',
    title: 'BTQ, Doa Harian & Juz ’Amma',
    desc: 'Setiap Senin–Kamis (Jumat–Sabtu diisi kegiatan tematik).',
  },
  {
    time: '07.45 – 08.15',
    altTime: '10.45 – 11.15',
    title: 'Ekskul & Kegiatan Tematik',
    desc: 'Menyanyi (Senin), Menari (Selasa), dan tematik (Rabu–Kamis).',
  },
  {
    time: '08.15 – 08.30',
    altTime: '11.15 – 11.30',
    title: 'Istirahat & Makan Bekal',
    desc: 'Cuci tangan, berdoa, dan makan bekal sehat bersama.',
  },
  {
    time: '08.30 – 09.30',
    altTime: '11.00 – 11.30',
    title: 'Kegiatan Inti, Literasi & Numerasi',
    desc: 'Eksplorasi STEAM, alat peraga, media digital, serta baca-hitung harian.',
  },
  {
    time: '09.30 – 10.00',
    altTime: '11.30 – 12.00',
    title: 'Penutup & Refleksi',
    desc: 'Mengulas kegiatan hari ini, doa pulang, dan penjemputan aman.',
  },
]

// ============================================================
// 3 ELEMEN CAPAIAN PEMBELAJARAN FASE FONDASI (BAB III KOSP)
// ============================================================
export const curriculumGroups = [
  {
    title: 'Nilai Agama & Budi Pekerti',
    icon: 'mosque',
    note: 'Pembiasaan BTQ, doa harian, Juz ’Amma, sikap jujur dan santun, menjaga kebersihan, serta merawat alam.',
  },
  {
    title: 'Jati Diri & Kemandirian',
    icon: 'sparkles',
    note: 'Melatih motorik, mengelola emosi, membangun pertemanan sehat, dan bangga sebagai anak Indonesia.',
  },
  {
    title: 'Dasar Literasi & STEAM',
    icon: 'blocks',
    note: 'Pramembaca, pramatematika, eksperimen sederhana, karya seni, dan pengenalan media digital secara aman.',
  },
]

// ============================================================
// 8 PEMBIASAAN BUDAYA SEKOLAH (TABEL 2.7 KOSP 2026/2027)
// ============================================================
export const schoolHabits = [
  { label: 'Upacara Bendera (Senin)', icon: 'mosque' },
  { label: 'BTQ & Hafalan Juz ’Amma (Senin–Kamis)', icon: 'quran' },
  { label: 'Literasi & Numerasi Harian', icon: 'book' },
  { label: 'Bank Sampah & Daur Ulang (Rabu)', icon: 'blocks' },
  { label: 'Jumat Bersih & Jumat Sehat', icon: 'heart' },
  { label: 'Bank Food, Tarhib Ramadhan & HUT RI', icon: 'hands' },
]

export const assessmentAndEvents = [
  'Tanpa tes akademik kaku, dipantau lewat catatan anekdot, hasil karya, ceklis perkembangan, dan foto berseri.',
  'Media belajar memadukan alat peraga edukatif (APE), benda nyata, serta laptop & konten digital aman.',
]

export const curriculumItems = [
  ...schoolHabits,
  { label: 'Ekstrakurikuler Menyanyi (Senin)', icon: 'message' },
  { label: 'Ekstrakurikuler Menari (Selasa)', icon: 'palette' },
]
