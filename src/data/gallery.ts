// ============================================================
// GALERI
// ============================================================

export type GalleryItem = {
  id: number
  title: string
  category: string
  scene: string // variant ilustrasi
  palette: 'green' | 'blue' | 'gold' | 'red' | 'mixed'
  tall?: boolean
  image?: string // foto konten (placeholder sementara)
}

export const galleryCategories = [
  'Semua',
  'BTQ & Ibadah',
  'Proyek P5',
  'Pembelajaran',
  'Ekstrakurikuler',
  'Lingkungan',
]

export const gallery: GalleryItem[] = [
  { id: 1, title: 'Pembiasaan BTQ & Membaca Al-Qur’an', category: 'BTQ & Ibadah', scene: 'quran', palette: 'green', image: '/images/content/galeri-1.jpg' },
  { id: 2, title: 'Hafalan Doa Harian & Juz ’Amma Pagi', category: 'BTQ & Ibadah', scene: 'read', palette: 'blue', tall: true, image: '/images/content/galeri-2.jpg' },
  { id: 3, title: 'Belajar Konstruksi & Alat Peraga Edukatif', category: 'Pembelajaran', scene: 'blocks', palette: 'gold', image: '/images/content/galeri-3.jpg' },
  { id: 4, title: 'Proyek P5: Berbhineka Tetap Satu', category: 'Proyek P5', scene: 'mosque', palette: 'red', tall: true, image: '/images/content/galeri-4.jpg' },
  { id: 5, title: 'Tema Aku Sayang Bumi: Berkebun & Penghijauan', category: 'Lingkungan', scene: 'nature', palette: 'mixed', image: '/images/content/galeri-5.jpg' },
  { id: 6, title: 'Praktik Ibadah & Tarhib Ramadhan', category: 'BTQ & Ibadah', scene: 'pray', palette: 'green', image: '/images/content/galeri-6.jpg' },
  { id: 8, title: 'Kreativitas Seni, Kolase & Mewarnai', category: 'Pembelajaran', scene: 'paint', palette: 'gold', tall: true, image: '/images/content/galeri-8.jpg' },
  { id: 9, title: 'Literasi Harian 30 Menit di Perpustakaan', category: 'Pembelajaran', scene: 'books', palette: 'blue', image: '/images/content/galeri-9.jpg' },
  { id: 10, title: 'Ekstrakurikuler Menyanyi & Menari', category: 'Ekstrakurikuler', scene: 'hands', palette: 'mixed', image: '/images/content/galeri-10.jpg' },
  { id: 11, title: 'Proyek P5: Cooking Class Chef Cilik', category: 'Proyek P5', scene: 'mosque', palette: 'green', image: '/images/content/galeri-11.jpg' },
  { id: 12, title: 'Pemanasan Olah Tubuh & Jumat Sehat', category: 'Lingkungan', scene: 'blocks', palette: 'blue', image: '/images/content/galeri-12.jpg' },
]
