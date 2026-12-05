import { useCMS } from '../hooks/useCMS'
import { toLocalWebp } from '../lib/devicePerf'

const DEFAULT_HERO_JPG = '/images/content/hero-school.jpg'

export default function Hero() {
  const { data } = useCMS()
  const hero = data.pageContent.hero
  const isDefaultHero = hero.image === DEFAULT_HERO_JPG
  const localWebp = !isDefaultHero ? toLocalWebp(hero.image) : null

  return (
    <section
      className="relative isolate flex flex-col justify-center overflow-hidden bg-cream md:min-h-[calc(100svh-68px)] md:max-h-[820px]"
      aria-labelledby="hero-title"
    >
      {/* Main Editorial Content — rendered immediately at opacity 1 without observer delay */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="py-10 sm:py-14 md:max-w-[54%] md:py-16 lg:max-w-[49%]">
          <div>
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
          </div>
        </div>
      </div>

      {/* Single responsive photo stage: bottom band on mobile, full-bleed backdrop on md+ */}
      <div className="relative -mt-2 h-64 w-full overflow-hidden sm:h-80 md:pointer-events-none md:absolute md:inset-0 md:mt-0 md:h-full">
        <picture className="contents">
          {isDefaultHero ? (
            <>
              <source
                media="(max-width: 767px)"
                srcSet="/images/content/hero-school-640w.webp"
                type="image/webp"
              />
              <source
                media="(min-width: 768px)"
                srcSet="/images/content/hero-school.webp"
                type="image/webp"
              />
            </>
          ) : localWebp ? (
            <source srcSet={localWebp} type="image/webp" />
          ) : null}
          <img
            src={hero.image}
            alt={hero.imageAlt}
            width={1200}
            height={896}
            fetchPriority="high"
            decoding="async"
            className="h-full w-full object-cover object-center md:object-[76%_center] lg:object-[86%_center]"
          />
        </picture>

        {/* Mobile top feathered cream gradient */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 md:hidden"
          style={{
            background:
              'linear-gradient(to bottom, #faf7f2 0%, rgba(250,247,242,0.72) 45%, rgba(250,247,242,0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Desktop left feathered cream gradient for AAA text contrast without GPU blur */}
        <div
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(90deg, rgba(250,247,242,0.98) 0%, rgba(250,247,242,0.94) 32%, rgba(250,247,242,0.72) 46%, rgba(250,247,242,0.12) 62%, rgba(250,247,242,0) 100%)',
          }}
          aria-hidden="true"
        />
      </div>
    </section>
  )
}
