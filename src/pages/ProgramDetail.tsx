import { useParams, Link, Navigate } from 'react-router-dom'
import { FaUsers, FaClock, FaCalendarDays } from 'react-icons/fa6'
import { RiArrowLeftLine, RiCheckLine } from 'react-icons/ri'
import PageHeader from '../components/layout/PageHeader'
import Reveal from '../components/ui/Reveal'
import ContentImage from '../components/illustrations/ContentImage'
import { ButtonLink } from '../components/ui/Buttons'
import { useSEO } from '../hooks/useSEO'
import { useCMS } from '../hooks/useCMS'
import { programs as defaultPrograms } from '../data/programs'
import { iconToScene } from '../lib/scenes'

export default function ProgramDetail() {
  const { data } = useCMS()
  const programs = data.programs.length > 0 ? data.programs : defaultPrograms
  const { slug } = useParams()
  const program = programs.find((p) => p.slug === slug)

  useSEO({
    title: program ? `${program.name} | KB & TK Internasional Al Mustam` : 'Program Pendidikan',
    description: program?.description ?? 'Program pendidikan KB & TK Internasional Al Mustam.',
    path: `/program/${slug}`,
  })

  if (!program) return <Navigate to="/program" replace />

  return (
    <>
      <PageHeader
        eyebrow="Program Pendidikan"
        title={program.name}
        description={program.subtitle}
        crumbs={[{ label: 'Program Pendidikan', href: '/program' }, { label: program.code }]}
        variant="green"
      >
        <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-semibold text-white/90 sm:text-sm">
          <span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5">
            <FaUsers className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" /> {program.ageRange}
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5">
            <FaClock className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" /> {program.schedule}
          </span>
          <span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5">
            <FaCalendarDays className="h-3.5 w-3.5 text-gold-light" aria-hidden="true" /> {program.capacity}
          </span>
        </div>
      </PageHeader>

      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
            <Reveal className="lg:sticky lg:top-28">
              <div className="overflow-hidden rounded-2xl bg-cream">
                <ContentImage
                  image={program.image}
                  scene={iconToScene(program.icon)}
                  palette={program.color}
                  alt={program.name}
                  className="aspect-[4/3] h-auto w-full object-cover"
                />
              </div>
            </Reveal>

            <div className="space-y-7">
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-primary">
                  Fokus Pembelajaran
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-soft sm:text-base">
                  {program.description}
                </p>
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink-mute">
                  Kegiatan Utama
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {program.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-sm font-semibold text-primary">
                      <RiCheckLine className="mt-0.5 h-4 w-4 shrink-0 text-primary-mint" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-4 rounded-2xl bg-softgreen/60 p-5 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-mute">Usia</p>
                  <p className="mt-1 font-heading text-base font-extrabold text-primary">{program.age}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-mute">Rombongan Belajar</p>
                  <p className="mt-1 font-heading text-base font-extrabold text-primary">{program.capacity}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-mute">Pendidik</p>
                  <p className="mt-1 font-heading text-base font-extrabold text-primary">{program.ratio}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ButtonLink to="/ppdb/daftar" variant="primary" size="lg" withArrow className="rounded-xl">
                  Daftar {program.code}
                </ButtonLink>
                <Link
                  to="/program"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-ink-soft transition-colors hover:text-primary"
                >
                  <RiArrowLeftLine className="h-4 w-4" /> Semua Program
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
