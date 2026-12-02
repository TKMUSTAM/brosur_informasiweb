import Reveal from '../components/ui/Reveal'
import { useCMS } from '../hooks/useCMS'

export default function Hero() {
  const { data } = useCMS()
  const hero = data.pageContent.hero

  return (
    <section
      className="relative isolate flex flex-col justify-center overflow-hidden bg-cream md:min-h-[calc(100svh-68px)] md:max-h-[820px]"
      aria-labelledby="hero-title"
    >
      {/* Full-bleed atmospheric background photo on tablet & desktop */}
      <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
        {/* Sharp full-bleed photo anchored right so teacher & students remain clearly visible */}
        <img
          src={hero.image}
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover object-[76%_center] lg:object-[86%_center]"
        />

        {/* Selective soft blur strictly behind the left typography zone */}
        <img
          src={hero.image}
          alt=""
          className="absolute inset-0 h-full w-full scale-[1.04] object-cover object-[76%_center] blur-[10px] lg:object-[86%_center]"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, black 0%, black 34%, transparent 56%)',
            maskImage: 'linear-gradient(to right, black 0%, black 34%, transparent 56%)',
          }}
        />

        {/* Warm cream feathered gradient: high contrast on left text, clear vibrant photo on right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(250,247,242,0.97) 0%, rgba(250,247,242,0.91) 30%, rgba(250,247,242,0.62) 45%, rgba(250,247,242,0.10) 60%, rgba(250,247,242,0) 100%)',
          }}
        />
      </div>

      {/* Main Editorial Content — vertically centered in one cohesive hero frame */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="py-10 sm:py-14 md:max-w-[54%] md:py-16 lg:max-w-[49%]">
          <Reveal>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-dark sm:text-xs">
              {hero.eyebrow}
            </p>

            <h1
              id="hero-title"
              className="mt-4 text-balance font-heading text-[2.1rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-primary sm:text-[2.75rem] lg:text-[3.4rem]"
            >
              {hero.title}{' '}
              <span className="text-gold-dark">{hero.highlight}</span>{' '}
              {hero.titleSuffix}
            </h1>

            <p className="mt-5 max-w-lg text-pretty text-sm leading-relaxed text-ink-soft sm:text-base">
              {hero.description}
            </p>
          </Reveal>
        </div>
      </div>

      {/* Mobile full-bleed photo band seamlessly feathered into cream */}
      <div className="relative -mt-2 h-64 w-full overflow-hidden sm:h-80 md:hidden">
        <img
          src={hero.image}
          alt={hero.imageAlt}
          fetchPriority="high"
          className="h-full w-full object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20"
          style={{
            background:
              'linear-gradient(to bottom, #faf7f2 0%, rgba(250,247,242,0.72) 45%, rgba(250,247,242,0) 100%)',
          }}
          aria-hidden="true"
        />
      </div>
    </section>
  )
}
