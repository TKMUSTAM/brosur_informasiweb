import SectionHeading from '../components/ui/SectionHeading'
import ProgramCard from '../components/cards/ProgramCard'
import { ButtonLink } from '../components/ui/Buttons'
import { useCMS } from '../hooks/useCMS'

export default function ProgramsSection() {
  const { data } = useCMS()
  const programs = data.programs
  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-label="Program pendidikan">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Jenjang Pendidikan"
            title="Program Belajar KB &amp; TK Internasional Al Mustam"
            subtitle="Disesuaikan dengan tahap tumbuh kembang anak dari Kelompok Bermain hingga persiapan masuk SD."
          />
          <ButtonLink to="/program" variant="soft" size="md" withArrow className="shrink-0 self-start sm:self-auto">
            Lihat Semua Program
          </ButtonLink>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {programs.map((p, i) => (
            <ProgramCard key={p.slug} program={p} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
