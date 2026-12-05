import PageHeader from '../components/layout/PageHeader'
import Reveal from '../components/ui/Reveal'
import Icon from '../components/ui/Icon'
import OptimizedImage from '../components/ui/OptimizedImage'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'

export default function Fasilitas() {
  const { data } = useCMS()
  const fasilitas = data.facilities

  useSEO({
    title: 'Fasilitas Sekolah | KB & TK Internasional Al Mustam',
    description: 'Sarana dan prasarana KB & TK Internasional Al Mustam: 5 ruang kelas, halaman bermain 300 m², ruang bermain indoor, tempat ibadah, perpustakaan, UKS, dan media digital.',
    path: '/fasilitas',
  })

  return (
    <>
      <PageHeader
        eyebrow="Sarana &amp; Prasarana"
        title="Fasilitas Sekolah Ramah Anak"
        description="Berdiri di atas lahan 500 m² dengan gedung 200 m² dan halaman bermain 300 m² di lingkungan perumahan rindang yang aman dari banjir."
        crumbs={[{ label: 'Profil Sekolah', href: '/profil' }, { label: 'Fasilitas Sekolah' }]}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fasilitas.map((f, i) => (
              <Reveal key={f.title} delay={i * 60} className="h-full">
                <div className="flex h-full flex-col rounded-2xl bg-white p-6">
                  {f.image && (
                    <OptimizedImage
                      src={f.image}
                      alt={f.imageAlt || f.title}
                      width="640"
                      height="360"
                      className="mb-4 aspect-[16/9] w-full rounded-xl object-cover"
                      loading="lazy"
                    />
                  )}
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-softgreen text-primary">
                    <Icon name={f.icon} className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-heading text-lg font-extrabold text-primary">{f.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {fasilitas.length === 0 && (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink-mute">
              Informasi fasilitas sedang diperbarui.
            </p>
          )}
        </div>
      </section>
    </>
  )
}
