import SectionHeading from '../components/ui/SectionHeading'
import Reveal from '../components/ui/Reveal'
import { useCMS } from '../hooks/useCMS'

export default function Pillars() {
  const { data } = useCMS()

  return (
    <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-label="Pilar pendidikan">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.68fr_1.32fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading
              eyebrow="Pendekatan Pendidikan"
              title="Pembiasaan karakter yang hadir dalam kegiatan harian"
              subtitle="Pilar ini menjadi panduan guru saat merancang aktivitas belajar, berinteraksi dengan anak, dan bermitra dengan orang tua."
            />
          </div>

          <ol className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {data.pillars.map((pillar, index) => (
              <Reveal as="li" key={pillar.number} delay={index * 45} className="py-1">
                <div className="flex gap-3.5">
                  <span className="font-heading text-xs font-extrabold tabular-nums text-gold-dark pt-1">
                    {pillar.number}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-extrabold text-primary">{pillar.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{pillar.description}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
