import { CheckCircle2 } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import SectionHeading from '../components/ui/SectionHeading'
import Reveal from '../components/ui/Reveal'
import { useSEO } from '../hooks/useSEO'
import { site } from '../data/site'
import { useCMS } from '../hooks/useCMS'

const defaultMisi = [
  'Menumbuhkan penghayatan terhadap Iman dan Takwa (Imtaq).',
  'Mendidik anak yang berkarakter kebangsaan dan tanggap terhadap perkembangan Iptek.',
  'Menggali potensi bakat dan kreativitas anak secara optimal.',
  'Menumbuhkan rasa cinta tanah air dengan mengedepankan budaya toleransi dan hidup berdampingan.',
  'Mengembangkan pendidikan dengan berbagai metode dan pendekatan yang efektif.',
  'Menjadikan sekolah yang unggul dalam mutu dan terwujudnya Profil Pelajar Pancasila.',
]

const tujuanSekolah = [
  {
    no: '01',
    title: 'Beriman, Mandiri & Berjiwa Pancasila',
    desc: 'Membentuk pembelajar sepanjang hayat yang berakhlak mulia, mandiri, peduli, cinta tanah air, dan bangga pada budaya bangsanya.',
  },
  {
    no: '02',
    title: 'Kreatif, Kritis & Melek Digital',
    desc: 'Mengembangkan kemampuan berpikir kritis, kreativitas, pemanfaatan teknologi digital secara aman, serta minat dan bakat anak.',
  },
  {
    no: '03',
    title: 'Disiplin Ibadah, Sehat & Peduli Lingkungan',
    desc: 'Meningkatkan budaya disiplin beribadah, kesadaran hidup sehat, wawasan lingkungan, dan kesiapan bermasyarakat.',
  },
]

export default function VisiMisi() {
  const { data } = useCMS()
  const vm = data.pageContent.visionMission || {
    visionText:
      'Menjadikan sekolah yang ramah anak, berakhlak mulia, berjiwa Pancasila dalam menyiapkan generasi yang tangguh di masa sekarang dan yang akan datang.',
    missionList: defaultMisi,
  }

  useSEO({
    title: `Visi, Misi & Tujuan | ${site.name}`,
    description: `Visi, misi, dan tujuan pendidikan ${site.name} sesuai KOSP Tahun Pelajaran 2026/2027.`,
    path: '/visi-misi',
  })

  return (
    <>
      <PageHeader
        title="Visi, Misi &amp; Tujuan Sekolah"
        description="Arah pendidikan KB & TK Internasional Al Mustam sesuai Kurikulum Operasional Satuan Pendidikan (KOSP) 2026/2027."
        crumbs={[{ label: 'Profil Sekolah', href: '/profil' }, { label: 'Visi, Misi & Tujuan' }]}
      />

      {/* ===== VISI & MISI ===== */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 lg:grid-cols-2">
            <Reveal className="flex flex-col justify-between rounded-2xl bg-primary p-7 text-white sm:p-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gold-light">Visi Sekolah</p>
                <h2 className="mt-3 font-heading text-2xl font-extrabold leading-snug sm:text-3xl">
                  “{vm.visionText}”
                </h2>
              </div>
              <p className="mt-6 text-xs text-white/70">
                KB &amp; TK Internasional Al Mustam · KOSP 2026/2027
              </p>
            </Reveal>

            <Reveal delay={80} className="rounded-2xl bg-softgreen/60 p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-wider text-gold-dark">Misi Sekolah</p>
              <ul className="mt-4 space-y-3">
                {vm.missionList.map((m) => (
                  <li key={m} className="flex items-start gap-3 text-sm leading-relaxed text-ink">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== TUJUAN PENDIDIKAN (BAB II KOSP) ===== */}
      <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8" aria-label="Tujuan pendidikan">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Tujuan Satuan Pendidikan"
            title="Arah Capaian Lulusan Al Mustam"
          />

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {tujuanSekolah.map((t, i) => (
              <Reveal key={t.no} delay={i * 70}>
                <div>
                  <span className="font-heading text-xs font-extrabold tabular-nums text-gold-dark">{t.no}</span>
                  <h3 className="mt-1.5 font-heading text-base font-extrabold text-primary sm:text-lg">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
