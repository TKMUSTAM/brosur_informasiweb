// ============================================================
// KONTEN: 7 Pilar Karakter, Guru & Pendidik, Fasilitas, Legalitas
// Yayasan & TK Islam Al-Mustam
// ============================================================

// ===== 4 FOKUS PENDIDIKAN KB & TK INTERNASIONAL AL MUSTAM =====
export const pillars = [
  {
    number: '01',
    title: 'Ibadah & Akhlak Harian',
    icon: 'quran',
    color: 'green' as const,
    description:
      'Pembiasaan BTQ, hafalan doa harian, surat pendek Juz ’Amma, dan sikap santun kepada orang tua, guru, dan teman.',
  },
  {
    number: '02',
    title: 'Belajar Ramah Anak',
    icon: 'heart',
    color: 'red' as const,
    description:
      'Belajar sambil bermain sesuai minat dan usia anak bersama guru S1 tanpa tekanan akademik yang kaku.',
  },
  {
    number: '03',
    title: 'Siap Masuk SD',
    icon: 'book',
    color: 'blue' as const,
    description:
      'Latihan membaca, berhitung, dan eksperimen sederhana setiap hari agar anak percaya diri memasuki jenjang SD.',
  },
  {
    number: '04',
    title: 'Kreatif & Hidup Sehat',
    icon: 'leaf',
    color: 'gold' as const,
    description:
      'Mengasah bakat lewat menyanyi, menari, dan proyek karya, serta membiasakan hidup bersih dan peduli lingkungan.',
  },
]

// ===== HADITS ADAB PILIHAN ANAK =====
export type HaditsItem = {
  title: string
  arabic: string
  latin: string
  meaning: string
  narrator: string
}

export const haditsList: HaditsItem[] = [
  {
    title: 'Hadits Senyum adalah Sedekah',
    arabic: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    latin: 'Tabassumuka fii wajhi akhiika laka shodaqoh',
    meaning: 'Senyummu di hadapan saudaramu adalah sedekah bagimu.',
    narrator: 'HR. Tirmidzi',
  },
  {
    title: 'Hadits Menjaga Kebersihan',
    arabic: 'الطَّهُورُ شَطْرُ الإِيمَانِ',
    latin: 'Ath-thahuuru syathrul iimaan',
    meaning: 'Kebersihan dan bersuci itu adalah sebagian dari iman.',
    narrator: 'HR. Muslim',
  },
  {
    title: 'Hadits Adab Makan dengan Tangan Kanan',
    arabic: 'سَمِّ اللَّهَ وَكُلْ بِيَمِينِكَ وَكُلْ مِمَّا يَلِيكَ',
    latin: 'Sammillaaha wa kul bi yamiinika wa kul mimmaa yaliika',
    meaning: 'Bacalah bismillah, makanlah dengan tangan kananmu, dan ambillah makanan yang ada di dekatmu.',
    narrator: 'HR. Bukhari & Muslim',
  },
  {
    title: 'Hadits Menuntut Ilmu Itu Wajib',
    arabic: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
    latin: 'Tholabul ‘ilmi fariidhotun ‘alaa kulli muslim',
    meaning: 'Menuntut ilmu itu wajib bagi setiap muslim.',
    narrator: 'HR. Ibnu Majah',
  },
]

// ===== DOA HARIAN =====
export type Doa = {
  slug: string
  title: string
  arabic: string
  latin: string
  meaning: string
  virtue?: string
  category: string
}

export const doas: Doa[] = [
  {
    slug: 'sebelum-belajar',
    title: 'Doa Sebelum Belajar',
    category: 'Doa Harian',
    arabic: 'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا وَاجْعَلْنِي مِنَ الصَّالِحِينَ',
    latin: 'Robbii zidnii ‘ilmaa warzuqnii fahmaa waj’alnii minash-shoolihiin',
    meaning: 'Ya Tuhanku, tambahkanlah ilmuku, berikanlah aku rezeki kepahaman yang luas, dan jadikanlah aku termasuk golongan orang-orang yang sholeh.',
    virtue: 'Dibaca setiap pagi saat Morning Circle sebelum memulai kegiatan sentra.',
  },
  {
    slug: 'sebelum-makan',
    title: 'Doa Sebelum Makan',
    category: 'Doa Harian',
    arabic: 'اَللّٰهُمَّ بَارِكْ لَنَا فِيْمَا رَزَقْتَنَا وَقِنَا عَذَابَ النَّارِ',
    latin: 'Allahumma baarik lanaa fiimaa rozaqtanaa wa qinaa ‘adzaaban-naar',
    meaning: 'Ya Allah, berkahilah kami pada rezeki yang telah Engkau karuniakan dan peliharalah kami dari siksa api neraka.',
    virtue: 'Dibaca dengan khusyuk sebelum menikmati snack time sehat.',
  },
  {
    slug: 'sesudah-makan',
    title: 'Doa Sesudah Makan',
    category: 'Doa Harian',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    latin: 'Alhamdulillahil ladzii ath’amanaa wa saqoonaa wa ja’alanaa muslimiin',
    meaning: 'Segala puji bagi Allah yang telah memberi kami makan dan minum serta menjadikan kami orang-orang muslim.',
    virtue: 'Bentuk syukur atas nikmat rezeki dan makanan bergizi.',
  },
  {
    slug: 'kedua-orang-tua',
    title: 'Doa untuk Kedua Orang Tua',
    category: 'Doa Harian',
    arabic: 'رَبِّ اغْفِرْ لِيْ وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا',
    latin: 'Robbighfir lii wa liwaalidayya warhamhumaa kamaa robbayaanii shoghiiroo',
    meaning: 'Wahai Tuhanku, ampunilah dosaku dan dosa kedua orang tuaku, serta sayangilah mereka berdua sebagaimana mereka menyayangiku di waktu kecil.',
    virtue: 'Membina cinta dan bakti anak kepada ayah dan bunda.',
  },
  {
    slug: 'keluar-rumah',
    title: 'Doa Keluar Rumah / Menuju Sekolah',
    category: 'Doa Harian',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ',
    latin: 'Bismillahi tawakkaltu ‘alallah, laa hawla wa laa quwwata illaa billaah',
    meaning: 'Dengan menyebut nama Allah, aku bertawakal kepada Allah. Tiada daya dan kekuatan kecuali dengan pertolongan Allah.',
    virtue: 'Perlindungan dari bahaya selama perjalanan menuju sekolah.',
  },
  {
    slug: 'penutup-majlis',
    title: 'Doa Kafaratul Majlis (Penutup Kelas)',
    category: 'Doa Harian',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ',
    latin: 'Subhaanakallahumma wa bihamdika, asyhadu an laa ilaaha illaa anta, astaghfiruka wa atuubu ilaik',
    meaning: 'Maha Suci Engkau ya Allah, dan dengan memuji-Mu, aku bersaksi bahwa tiada Tuhan yang berhak disembah selain Engkau, aku memohon ampun dan bertaubat kepada-Mu.',
    virtue: 'Menutup majelis ilmu dan menghapus kekhilafan selama belajar.',
  },
]

// ===== ARTIKEL PARENTING ISLAMI =====
export const islamicArticles = [
  {
    slug: 'mendidik-anak-tanpa-bentakan',
    title: 'Seni Mendidik Anak Usia Dini Tanpa Bentakan Sesuai Sunnah',
    excerpt:
      'Bagaimana Rasulullah SAW mendidik anak-anak kecil dengan teladan kelembutan, validasi emosi, dan ketegasan penuh kasih sayang.',
    category: 'Parenting Nabawiyah',
    readTime: '4 menit',
    content: [
      'Anak usia dini menyerap energi emosi orang tua; berbicara dengan nada tenang jauh lebih efektif daripada teriakan.',
      'Dengarkan dan beri nama perasaan anak (misal: "Kakak sedang sedih ya mainannya jatuh?").',
      'Fokus pada perilaku alternatif yang benar, bukan sekadar melarang (misal: "Yuk kita taruh di meja pelan-pelan").',
      'Rasulullah SAW tidak pernah memukul atau membentak pelayan maupun anak kecil selama hidup beliau.',
    ],
  },
  {
    slug: 'membiasakan-sholat-gembira',
    title: '5 Kiat Menjadikan Ibadah Sholat Momen yang Dirindukan Anak',
    excerpt:
      'Mengenalkan sholat bukan sebagai beban kewajiban yang kaku, melainkan momen penuh kehangatan dan kebersamaan keluarga.',
    category: 'Pendidikan Karakter',
    readTime: '5 menit',
    content: [
      'Siapkan sajadah mini dan mukena/sarung dengan warna favorit anak.',
      'Ajak anak sholat bersama tanpa memaksakan kesempurnaan gerakan pada awal mula.',
      'Berikan pelukan hangat dan senyuman setelah salam sebagai asosiasi positif.',
      'Ceritakan bahwa sholat adalah waktu kita berbicara langsung kepada Allah Sang Maha Pengasih.',
    ],
  },
  {
    slug: 'stimulasi-sensori-pramembaca',
    title: 'Pentingnya Sensori Motorik Sebelum Anak Belajar Membaca dan Menulis',
    excerpt:
      'Mengapa meremas playdough, melompat, dan menyusun balok adalah fondasi penting sebelum memegang pensil dengan benar.',
    category: 'Tumbuh Kembang',
    readTime: '4 menit',
    content: [
      'Otot jari dan tangan anak membutuhkan latihan kekuatan sebelum mampu mencengkeram pensil secara ergonomis.',
      'Aktivitas meronce manik-manik, melipat kertas, dan bermain pasir melatih koordinasi mata dan tangan (visual motor).',
      'Di TK Islam Al-Mustam, literasi awal disajikan lewat media konkret agar anak tidak tertekan dan senang belajar.',
    ],
  },
]

// ===== STRUKTUR ORGANISASI & TENAGA PENDIDIK (KOSP 2026/2027) =====
export const organization = [
  {
    role: 'Yayasan Penaung',
    name: 'Yayasan Rumah Neduh Al Mustam',
    note: 'Pengelola Kelembagaan, Sarana Prasarana & Pengembangan Pendidikan',
  },
  {
    role: 'Kepala Sekolah',
    name: 'Kepala KB & TK Internasional Al Mustam',
    note: 'Pendidikan S1 • Supervisi Pembelajaran & Manajemen Satuan PAUD',
  },
  {
    role: 'Tim Guru Kelompok A (A1 – A3)',
    name: '3 Guru Kelas Kelompok A',
    note: 'Seluruhnya Berpendidikan S1 • Pendampingan Anak Usia 4–5 Tahun',
  },
  {
    role: 'Tim Guru Kelompok B (B1 – B4)',
    name: '4 Guru Kelas Kelompok B',
    note: 'Seluruhnya Berpendidikan S1 • Persiapan Transisi SD Usia 5–6 Tahun',
  },
  {
    role: 'Tim Pengembang Kurikulum & Komite',
    name: 'TPK & Komite Sekolah Al Mustam',
    note: 'Penyusunan KOSP, Evaluasi Berkala & Kemitraan Wali Murid',
  },
]

// ===== LEGALITAS DAN LANDASAN PENYELENGGARAAN =====
export const legalitas = [
  {
    title: 'Satuan Pendidikan Resmi',
    value: 'KB & TK Internasional Al Mustam',
    note: 'Penyelenggara PAUD di Desa Cijengkol, Kec. Setu, Kab. Bekasi',
  },
  {
    title: 'Yayasan Penaung',
    value: 'Yayasan Rumah Neduh Al Mustam',
    note: 'Lembaga pengelola pendidikan anak usia dini dan pembinaan Al-Qur’an',
  },
  {
    title: 'Kurikulum Berlaku',
    value: 'Kurikulum Merdeka PAUD (KOSP 2026/2027)',
    note: 'Mengacu Permendikbudristek No. 56/M/2022 & Fase Fondasi PAUD',
  },
  {
    title: 'Pembinaan & Pengawasan',
    value: 'Dinas Pendidikan Kabupaten Bekasi',
    note: 'Bidang Pembinaan PAUD dan PNF Kabupaten Bekasi',
  },
]

// ===== FASILITAS SEKOLAH (TABEL 5.1 KOSP 2026/2027) =====
export const fasilitas = [
  {
    icon: 'mosque',
    title: '5 Ruang Kelas Nyaman (@ 32 m²)',
    desc: 'Lima ruang kelas dalam kondisi baik, tertata ramah anak, dilengkapi Alat Peraga Edukatif (APE), laptop, dan konten belajar digital.',
    tag: '5 Ruangan',
  },
  {
    icon: 'blocks',
    title: 'Halaman Bermain Luas (300 m²)',
    desc: 'Area bermain outdoor seluas 300 m² di lingkungan perumahan yang rindang, berpenghijauan, dan aman dari banjir.',
    tag: '300 m² Outdoor',
  },
  {
    icon: 'palette',
    title: 'Ruang Bermain Indoor (32 m²)',
    desc: 'Ruang bermain dalam ruangan untuk aktivitas motorik, seni, menyanyi, menari, dan eksplorasi kelompok.',
    tag: 'Indoor Play',
  },
  {
    icon: 'quran',
    title: 'Tempat Ibadah (300 m²)',
    desc: 'Sarana ibadah luas untuk pembiasaan BTQ, hafalan doa sehari-hari, Juz ’Amma, dan kegiatan keagamaan sekolah.',
    tag: 'Spiritual',
  },
  {
    icon: 'book',
    title: 'Perpustakaan & Media Digital',
    desc: 'Ruang perpustakaan anak, akses internet/WiFi, serta perangkat media belajar digital untuk menunjang literasi dan STEAM.',
    tag: 'Literasi & Digital',
  },
  {
    icon: 'users',
    title: 'Ruang UKS & Fasilitas Pendukung',
    desc: 'Dilengkapi Ruang UKS, Ruang Guru, Ruang Kepala Sekolah, Tata Usaha, Dapur, air bersih PDAM, serta toilet siswa dan guru.',
    tag: 'Kesehatan & Layanan',
  },
]
