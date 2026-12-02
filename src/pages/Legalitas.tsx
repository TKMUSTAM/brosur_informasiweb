import PageHeader from '../components/layout/PageHeader'
import Reveal from '../components/ui/Reveal'
import { useSEO } from '../hooks/useSEO'
import { legalitas } from '../data/content'
import { site } from '../data/site'

export default function Legalitas() {
  useSEO({
    title: `Legalitas & Landasan | ${site.name}`,
    description: 'Landasan penyelenggaraan resmi KB & TK Internasional Al Mustam di bawah Yayasan Rumah Neduh Al Mustam dan pembinaan Dinas Pendidikan Kabupaten Bekasi.',
    path: '/legalitas',
  })

  return (
    <>
      <PageHeader
        eyebrow="Legalitas &amp; Landasan"
        title="Landasan Penyelenggaraan Sekolah"
        description={`${site.name} menyelenggarakan pendidikan anak usia dini di bawah ${site.legalName} dengan mengacu pada Kurikulum Merdeka PAUD dan pembinaan Dinas Pendidikan Kabupaten Bekasi.`}
        crumbs={[{ label: 'Profil Sekolah', href: '/profil' }, { label: 'Legalitas & Landasan' }]}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-5 sm:grid-cols-2">
            {legalitas.map((l, i) => (
              <Reveal key={l.title} delay={i * 60} className="h-full">
                <div className="flex h-full flex-col rounded-2xl bg-white p-6">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">{l.title}</p>
                  <h2 className="mt-1.5 font-heading text-lg font-extrabold text-primary">{l.value}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{l.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
