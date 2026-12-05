import PageHeader from '../components/layout/PageHeader'
import SectionHeading from '../components/ui/SectionHeading'
import Reveal from '../components/ui/Reveal'
import OptimizedImage from '../components/ui/OptimizedImage'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'

export default function Profil() {
  const { data } = useCMS()
  const site = data.site
  const profile = data.pageContent.profile || {
    title: 'Sekolah Ramah Anak, Berakhlak Mulia & Berjiwa Pancasila',
    description: `${site.name} berada di bawah naungan ${site.legalName}, Desa Cijengkol, Kecamatan Setu, Kabupaten Bekasi.`,
    aboutParagraph1: `${site.name} beralamat di Jl. Sengon Raya No. 73B, Kampung Lubang Buaya, Desa Cijengkol, Kecamatan Setu, Kabupaten Bekasi. Berada di lingkungan perumahan yang rindang, aman dari banjir, serta dilengkapi halaman bermain seluas 300 m² dan 5 ruang kelas nyaman.`,
    aboutParagraph2: 'Kami menerapkan Kurikulum Merdeka PAUD Fase Fondasi yang memadukan pembiasaan BTQ & Juz ’Amma, literasi-numerasi harian 30 menit, pendekatan STEAM, Proyek P5, serta ekstrakurikuler Menyanyi dan Menari.',
    image: '/images/content/hero-school.jpg',
    imageAlt: 'Lingkungan belajar KB & TK Internasional Al Mustam',
  }

  useSEO({
    title: `Tentang Sekolah | ${site.name}`,
    description: `Mengenal ${site.name} (${site.legalName}), Kec. Setu, Kab. Bekasi: Kurikulum Merdeka PAUD, BTQ & Juz ’Amma, STEAM, dan Proyek P5.`,
    path: '/profil',
  })

  return (
    <>
      <PageHeader
        title={profile.title}
        description={profile.description}
        crumbs={[{ label: 'Profil Sekolah' }]}
      />

      {/* ===== TENTANG SEKOLAH ===== */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <Reveal className="overflow-hidden rounded-2xl bg-cream">
              <OptimizedImage
                src={profile.image}
                alt={profile.imageAlt || 'Lingkungan belajar KB & TK Internasional Al Mustam'}
                width="720"
                height="540"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </Reveal>

            <Reveal delay={80} className="space-y-4">
              <SectionHeading
                align="left"
                eyebrow="Profil Lembaga"
                title="Tentang KB &amp; TK Internasional Al Mustam"
              />
              <div className="space-y-3.5 text-sm leading-relaxed text-ink-soft sm:text-base">
                <p>{profile.aboutParagraph1}</p>
                <p>{profile.aboutParagraph2}</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== RINGKASAN SEKOLAH ===== */}
      <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white p-6">
              <p className="font-heading text-2xl font-extrabold text-gold-dark sm:text-3xl">500 m²</p>
              <h3 className="mt-2 font-heading text-base font-extrabold text-primary">Area Sekolah</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Gedung 200 m² dan halaman bermain 300 m² di lingkungan rindang serta bebas banjir.</p>
            </div>
            <div className="rounded-2xl bg-white p-6">
              <p className="font-heading text-2xl font-extrabold text-primary sm:text-3xl">100% S1</p>
              <h3 className="mt-2 font-heading text-base font-extrabold text-primary">Tenaga Pendidik</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Kepala Sekolah dan 7 Guru Kelas (A1–A3, B1–B4) seluruhnya berpendidikan S1.</p>
            </div>
            <div className="rounded-2xl bg-white p-6">
              <p className="font-heading text-2xl font-extrabold text-gold-dark sm:text-3xl">30 Menit</p>
              <h3 className="mt-2 font-heading text-base font-extrabold text-primary">Pembiasaan Harian</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Literasi, numerasi harian, serta BTQ &amp; hafalan Juz ’Amma setiap Senin–Kamis.</p>
            </div>
            <div className="rounded-2xl bg-white p-6">
              <p className="font-heading text-2xl font-extrabold text-primary sm:text-3xl">2 Proyek</p>
              <h3 className="mt-2 font-heading text-base font-extrabold text-primary">P5 &amp; Ekskul</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">Proyek Berbhineka Tetap Satu, Chef Cilik, serta ekstrakurikuler Menyanyi dan Menari.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
