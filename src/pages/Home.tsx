import { useSEO } from '../hooks/useSEO'
import Hero from '../sections/Hero'
import Pillars from '../sections/Pillars'
import ProgramsSection from '../sections/ProgramsSection'
import Curriculum from '../sections/Curriculum'
import PPDBSection from '../sections/PPDBSection'
import GallerySection from '../sections/GallerySection'
import CTASection from '../components/ui/CTASection'
import { useCMS } from '../hooks/useCMS'

export default function Home() {
  const { data } = useCMS()
  const { site } = data
  useSEO({
    title: `${site.name} | Ramah Anak, Berakhlak Mulia & Berjiwa Pancasila`,
    description:
      'KB & TK Internasional Al Mustam di bawah Yayasan Rumah Neduh Al Mustam, Kec. Setu, Kab. Bekasi. Kurikulum Merdeka PAUD, BTQ & Juz ’Amma, STEAM, Proyek P5, dan layanan PPDB resmi.',
    path: '/',
  })

  return (
    <>
      <Hero />
      <Pillars />
      <div className="cv-auto">
        <ProgramsSection />
      </div>
      <div className="cv-auto">
        <Curriculum />
      </div>
      <div className="cv-auto">
        <PPDBSection />
      </div>
      <div className="cv-auto">
        <GallerySection />
      </div>
      <div className="cv-auto">
        <CTASection
          title={
            <>
              Mari Berkunjung &amp; Kenali Lebih Dekat <span className="text-gold">KB &amp; TK Al Mustam.</span>
            </>
          }
          description="Kunjungi lingkungan belajar kami di Cijengkol, Setu, Bekasi untuk melihat ruang kelas, halaman bermain, dan konsultasi pendaftaran."
          primaryLabel="Hubungi Kontak Sekolah"
          primaryTo="/kontak"
          secondaryLabel="Portal PPDB Online"
          secondaryTo="/ppdb/daftar"
        />
      </div>
    </>
  )
}
