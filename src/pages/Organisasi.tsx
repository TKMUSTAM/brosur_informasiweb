import PageHeader from '../components/layout/PageHeader'
import Reveal from '../components/ui/Reveal'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'

export default function Organisasi() {
  const { data } = useCMS()
  const teachers = data.teachers

  useSEO({
    title: 'Struktur & Tenaga Pendidik | KB & TK Internasional Al Mustam',
    description: 'Struktur pengelolaan Yayasan Rumah Neduh Al Mustam serta data tenaga pendidik S1 KB & TK Internasional Al Mustam.',
    path: '/organisasi',
  })

  const leader = teachers[0]
  const restTeachers = teachers.slice(1)

  return (
    <>
      <PageHeader
        eyebrow="Struktur &amp; Pendidik"
        title="Struktur Lembaga &amp; Tenaga Pendidik"
        description="Pengelolaan Yayasan Rumah Neduh Al Mustam bersama Kepala Sekolah dan 7 Guru Kelas berpendidikan S1."
        crumbs={[{ label: 'Profil Sekolah', href: '/profil' }, { label: 'Pendidik & Struktur' }]}
      />

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-6">
          {leader && (
            <Reveal>
              <div className="rounded-2xl bg-primary p-7 text-center text-white sm:p-8">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-light">{leader.role}</p>
                <h2 className="mt-2 font-heading text-xl font-extrabold sm:text-2xl">{leader.name}</h2>
                <p className="mt-1.5 text-sm text-white/80">{leader.note}</p>
              </div>
            </Reveal>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            {restTeachers.map((o, i) => (
              <Reveal key={o.role} delay={i * 60} className="h-full">
                <div className="flex h-full flex-col justify-between rounded-2xl bg-white p-6">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">{o.role}</p>
                    <h3 className="mt-1.5 font-heading text-lg font-extrabold text-primary">{o.name}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{o.note}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {teachers.length === 0 && (
            <p className="rounded-2xl bg-white p-6 text-center text-sm text-ink-mute">
              Data tenaga pendidik sedang diperbarui.
            </p>
          )}
        </div>
      </section>
    </>
  )
}
