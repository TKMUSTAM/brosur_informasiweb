import { createContext, useContext } from 'react'
import type {
  CMSData,
  SiteData,
  NewsItem,
  ProgramItem,
  TeacherItem,
  GalleryItem,
  PPDBApplicant,
  PPDBBatch,
  OrphanBeneficiary,
  DonationItem,
  FacilityItem,
  PageContent,
  DoaItem,
  IslamicArticle,
} from '../types/cms'
import { site as initialSite } from '../data/site'
import { news as initialNews } from '../data/news'
import { programs as initialPrograms } from '../data/programs'
import { gallery as initialGallery } from '../data/gallery'
import { organization, fasilitas, pillars as initialPillars, doas, islamicArticles } from '../data/content'

export const STORAGE_KEY = 'WEBMUSTAM_CMS_DATA_V5'

export const initialCMSData: CMSData = {
  site: {
    ...initialSite,
    bank: {
      bankName: 'Bank Syariah Indonesia (BSI)',
      accountNumber: '1234-5678-90',
      accountHolder: 'Yayasan Rumah Neduh Al Mustam',
    },
  },
  news: initialNews,
  programs: initialPrograms.map((p) => {
    const fees: Record<string, { monthly: number; entry: number }> = {
      kb: { monthly: 250000, entry: 2500000 },
      'tk-a': { monthly: 300000, entry: 3200000 },
      'tk-b': { monthly: 320000, entry: 3500000 },
      tpa: { monthly: 150000, entry: 500000 },
    }
    return {
      ...p,
      monthlyFee: fees[p.slug]?.monthly ?? 300000,
      entryFee: fees[p.slug]?.entry ?? 3000000,
    }
  }),
  teachers: organization.map((o, idx) => ({
    id: `guru-${idx + 1}`,
    name: o.name,
    role: o.role,
    note: o.note,
    education: o.note.includes('S1') ? 'S1 PAUD' : o.note.includes('M.') ? 'S2 Pendidikan' : 'Sarjana',
  })),
  gallery: initialGallery,
  doas,
  islamicArticles,
  pageContent: {
    hero: {
      eyebrow: 'KB & TK Internasional · Kec. Setu, Kab. Bekasi',
      title: 'Sekolah Ramah Anak,',
      highlight: 'Berakhlak Mulia',
      titleSuffix: '& Cerdas Berjiwa Pancasila.',
      description:
        'Kelompok Bermain (KB) dan TK Internasional Al Mustam di Cijengkol, Setu, Bekasi. Lingkungan belajar aman dengan guru S1 ramah anak dan Kurikulum Merdeka PAUD.',
      image: '/images/content/hero-school.jpg',
      imageAlt: 'Kegiatan belajar anak bersama guru di KB & TK Internasional Al Mustam',
      primaryLabel: 'Daftar PPDB',
      benefits: [
        'Kurikulum Merdeka PAUD',
        'BTQ & Juz ’Amma',
        'Guru Berpendidikan S1',
        'Halaman Bermain 300 m²',
      ],
    },
    welcome: {
      eyebrow: 'Sambutan Kepala Sekolah',
      title: 'Mendampingi Anak Tumbuh dengan Iman, Adab, dan Rasa Ingin Tahu',
      quote: 'Setiap anak adalah amanah yang bertumbuh melalui keteladanan, kasih sayang, dan pembiasaan baik setiap hari.',
      body: 'Kami membangun lingkungan belajar yang hangat, aman, dan dekat dengan keluarga agar anak berani mencoba, senang belajar, serta terbiasa berbuat baik.',
      personName: 'Ustadzah Siti Maryam, S.Pd. PAUD',
      personRole: 'Kepala TK Islam Al-Mustam',
      image: '/images/content/ketua-yayasan.jpg',
      imageAlt: 'Kepala TK Islam Al-Mustam',
    },
    ppdb: {
      academicYear: '2026/2027',
      registrationOpen: true,
      closedMessage:
        'Pendaftaran peserta didik baru saat ini sedang ditutup. Silakan hubungi sekretariat melalui WhatsApp untuk informasi daftar tunggu.',
      waves: [
        {
          id: 'gelombang-1',
          name: 'Gelombang 1 (Early Bird)',
          period: '1 Januari – 30 April 2026',
          quota: 'Sesuai kuota rombel',
          status: 'OPEN',
          description: 'Penerimaan peserta didik baru gelombang pertama dengan potongan early bird uang pangkal.',
        },
        {
          id: 'gelombang-2',
          name: 'Gelombang 2 (Reguler)',
          period: '1 Mei – 10 Juli 2026',
          quota: 'Sesuai ketersediaan rombel',
          status: 'UPCOMING',
          description: 'Penerimaan siswa reguler untuk tahun ajaran baru 2026/2027.',
        },
      ],
      title: 'Bergabung Bersama KB & TK Internasional Al Mustam',
      description: 'Penerimaan peserta didik baru Tahun Pelajaran 2026/2027 untuk Kelompok Bermain (KB), Kelompok A, dan Kelompok B.',
      notice: 'Pendaftaran diproses sesuai ketersediaan kuota rombongan belajar pada gelombang aktif.',
      requirements: [
        'Salinan Kartu Keluarga (KK)',
        'Salinan Akta Kelahiran Anak',
        'Salinan KTP Orang Tua / Wali',
        'Pas foto berwarna anak ukuran 3×4',
        'Catatan riwayat kesehatan / imunisasi (opsional)',
      ],
    },
    profile: {
      title: 'Sekolah Ramah Anak, Berakhlak Mulia & Berjiwa Pancasila',
      description:
        'KB & TK Internasional Al Mustam berada di bawah naungan Yayasan Rumah Neduh Al Mustam, Desa Cijengkol, Kecamatan Setu, Kabupaten Bekasi.',
      aboutParagraph1:
        'KB & TK Internasional Al Mustam beralamat di Jl. Sengon Raya No. 73B, Kampung Lubang Buaya, Desa Cijengkol, Kecamatan Setu, Kabupaten Bekasi. Berada di lingkungan perumahan yang rindang, aman dari banjir, serta dilengkapi halaman bermain seluas 300 m² dan 5 ruang kelas nyaman.',
      aboutParagraph2:
        'Kami menerapkan Kurikulum Merdeka PAUD Fase Fondasi dengan pembelajaran berdiferensiasi yang memadukan pembiasaan BTQ & Juz ’Amma, literasi-numerasi harian 30 menit, pendekatan STEAM, Proyek P5, serta ekstrakurikuler Menyanyi dan Menari.',
      image: '/images/content/hero-school.jpg',
      imageAlt: 'Lingkungan belajar KB & TK Internasional Al Mustam',
    },
    visionMission: {
      visionText:
        'Menjadikan sekolah yang ramah anak, berakhlak mulia, berjiwa Pancasila dalam menyiapkan generasi yang tangguh di masa sekarang dan yang akan datang.',
      missionList: [
        'Menumbuhkan penghayatan terhadap Iman dan Takwa (Imtaq).',
        'Mendidik anak yang berkarakter kebangsaan dan tanggap terhadap perkembangan Iptek.',
        'Menggali potensi bakat dan kreativitas anak secara optimal.',
        'Menumbuhkan rasa cinta tanah air dengan mengedepankan budaya toleransi dan hidup berdampingan.',
        'Mengembangkan pendidikan dengan berbagai metode dan pendekatan yang efektif.',
        'Menjadikan sekolah yang unggul dalam mutu dan terwujudnya Profil Pelajar Pancasila.',
      ],
    },
    sejarah: {
      milestones: [
        {
          year: '2012',
          title: 'Majelis Taklim & TPQ Lingkungan',
          desc: 'Kegiatan belajar baca-tulis Al-Qur’an dan pembiasaan doa harian dimulai bagi anak-anak di lingkungan sekitar.',
        },
        {
          year: '2016',
          title: 'Pendirian Resmi Yayasan Al-Mustam',
          desc: 'Yayasan resmi berbadan hukum melalui akta notaris dan SK Kemenkumham RI untuk memperkuat tata kelola lembaga.',
        },
        {
          year: '2018',
          title: 'Pembukaan Kelompok Bermain (Playgroup / KB)',
          desc: 'KB dibuka untuk melayani anak usia 3–4 tahun dengan metode stimulasi sensori-motorik dan pembiasaan doa harian.',
        },
        {
          year: '2020',
          title: 'Penyelenggaraan TK Islam Al-Mustam (TK A & TK B)',
          desc: 'Menerapkan Kurikulum Merdeka PAUD yang terintegrasi muatan diniyah dan metode 5 Sentra (BCCT).',
        },
        {
          year: '2026',
          title: 'Integrasi Layanan Digital Akademik & PPDB',
          desc: 'Penerapan sistem informasi pendaftaran peserta didik baru, pemantauan tumbuh kembang, dan publikasi kegiatan sekolah.',
        },
      ],
    },
  },
  ppdbApplicants: [],
  ppdbBatches: [],
  orphans: [],
  donations: [],
  facilities: fasilitas.map((f, idx) => ({
    id: `fac-${idx + 1}`,
    icon: f.icon,
    title: f.title,
    desc: f.desc,
    tag: f.tag,
  })),
  pillars: initialPillars,
  faqs: [
    {
      id: 'faq-1',
      category: 'PPDB',
      question: 'Berapa usia minimal untuk mendaftar Playgroup (KB) dan TK A?',
      answer:
        'Untuk Playgroup (KB) minimal usia 3 tahun pada bulan Juli tahun berjalan. Untuk TK A minimal usia 4 tahun, dan TK B minimal 5 tahun.',
    },
    {
      id: 'faq-2',
      category: 'PPDB',
      question: 'Bagaimana jadwal jam belajar di KB & TK Internasional Al Mustam?',
      answer:
        'Kegiatan belajar berlangsung hari Senin sampai Sabtu dengan pilihan Sesi Pagi (07.00–10.00 WIB) dan Sesi Siang (09.00–12.00 WIB).',
    },
    {
      id: 'faq-3',
      category: 'Kurikulum',
      question: 'Apa saja kegiatan unggulan dalam Kurikulum Merdeka di Al Mustam?',
      answer:
        'Setiap pekan anak mengikuti pembiasaan BTQ & Juz ’Amma (Senin–Kamis), literasi & numerasi 30 menit per hari, STEAM, 2 Proyek P5, serta ekstrakurikuler Menyanyi dan Menari.',
    },
  ],
  lastUpdated: new Date().toISOString(),
}

export type ToastNotification = {
  id: string
  type: 'success' | 'info' | 'error'
  message: string
}

export type CMSContextType = {
  data: CMSData
  isLoggedIn: boolean
  login: (usernameOrPin: string, password?: string) => boolean
  logout: () => void
  toasts: ToastNotification[]
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void
  removeToast: (id: string) => void

  updateSite: (partial: Partial<SiteData>) => void
  updatePageContent: <K extends keyof PageContent>(section: K, partial: Partial<PageContent[K]>) => void

  addNews: (item: NewsItem) => void
  updateNews: (slug: string, item: Partial<NewsItem>) => void
  deleteNews: (slug: string) => void

  updateProgram: (slug: string, item: Partial<ProgramItem>) => void

  addTeacher: (item: Omit<TeacherItem, 'id'>) => void
  updateTeacher: (id: string, item: Partial<TeacherItem>) => void
  deleteTeacher: (id: string) => void

  addGalleryItem: (item: Omit<GalleryItem, 'id'>) => void
  updateGalleryItem: (id: number, item: Partial<GalleryItem>) => void
  deleteGalleryItem: (id: number) => void

  addDoa: (item: DoaItem) => void
  updateDoa: (slug: string, item: Partial<DoaItem>) => void
  deleteDoa: (slug: string) => void

  addIslamicArticle: (item: IslamicArticle) => void
  updateIslamicArticle: (slug: string, item: Partial<IslamicArticle>) => void
  deleteIslamicArticle: (slug: string) => void

  addPPDBApplicant: (
    applicant: Omit<PPDBApplicant, 'id' | 'date' | 'status'> & { id?: string; status?: PPDBApplicant['status'] }
  ) => string
  updatePPDBApplicantStatus: (id: string, status: PPDBApplicant['status']) => void
  deletePPDBApplicant: (id: string) => void
  updatePPDBBatch: (id: string, item: Partial<PPDBBatch>) => void

  addOrphan: (item: Omit<OrphanBeneficiary, 'id'>) => void
  updateOrphan: (id: string, item: Partial<OrphanBeneficiary>) => void
  deleteOrphan: (id: string) => void
  addDonation: (item: Omit<DonationItem, 'id' | 'date'>) => void
  updateDonationStatus: (id: string, status: DonationItem['status']) => void

  addFacility: (item: Omit<FacilityItem, 'id'>) => void
  updateFacility: (id: string, item: Partial<FacilityItem>) => void
  deleteFacility: (id: string) => void

  exportBackup: () => void
  importBackup: (jsonString: string) => boolean
  resetToDefaults: () => void
}

export const CMSContext = createContext<CMSContextType | null>(null)

export function useCMS() {
  const ctx = useContext(CMSContext)
  if (!ctx) {
    throw new Error('useCMS must be used within a CMSProvider')
  }
  return ctx
}
