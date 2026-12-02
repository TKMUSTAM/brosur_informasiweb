import PageHeader from '../components/layout/PageHeader'
import ProgramCard from '../components/cards/ProgramCard'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'
import { programs as defaultPrograms } from '../data/programs'

export default function Program() {
  const { data } = useCMS()
  const programs = data.programs.length > 0 ? data.programs : defaultPrograms

  useSEO({
    title: 'Program Pendidikan | KB & TK Internasional Al Mustam',
    description: 'Jenjang pendidikan KB & TK Internasional Al Mustam: Kelompok Bermain (KB), Kelompok A, dan Kelompok B dengan Kurikulum Merdeka PAUD.',
    path: '/program',
  })

  return (
    <>
      <PageHeader
        eyebrow="Program Pendidikan"
        title="Jenjang Kelas KB &amp; TK Al Mustam"
        description="Dirancang sesuai tahap tumbuh kembang anak dengan Kurikulum Merdeka PAUD, BTQ & Juz ’Amma, STEAM, dan Proyek P5."
        crumbs={[{ label: 'Program Pendidikan' }]}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <h2 className="sr-only">Daftar Jenjang Kelas</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {programs.map((p, i) => (
              <ProgramCard key={p.slug} program={p} index={i} />
            ))}
          </div>

          <div className="mt-10 grid gap-6 rounded-2xl bg-softgreen/65 p-6 sm:p-8 lg:grid-cols-3">
            {[
              { title: 'Guru Berpendidikan S1', desc: 'Kepala sekolah dan 7 guru kelas berpendidikan S1 mendampingi anak secara ramah.' },
              { title: 'Lingkungan Asri & Luas', desc: '5 ruang kelas, ruang bermain indoor, tempat ibadah, dan halaman bermain 300 m².' },
              { title: 'Pembiasaan & Ekskul', desc: 'BTQ & Juz ’Amma, literasi-numerasi harian, Proyek P5, serta ekskul Menyanyi dan Menari.' },
            ].map((c) => (
              <div key={c.title}>
                <h3 className="font-heading text-base font-extrabold text-primary">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
