import PageHeader from '../components/layout/PageHeader'
import SectionHeading from '../components/ui/SectionHeading'
import { useSEO } from '../hooks/useSEO'
import {
  assessmentAndEvents,
  curriculumGroups,
  dailyRoutines,
  extracurriculars,
  learningThemes,
  p5Projects,
  schoolHabits,
} from '../data/programs'

export default function Kurikulum() {
  useSEO({
    title: 'Kurikulum & Pembiasaan | KB & TK Internasional Al Mustam',
    description: 'Kurikulum Operasional Satuan Pendidikan (KOSP) 2026/2027 KB & TK Internasional Al Mustam: 4 tema intrakurikuler, 2 proyek P5, jadwal harian, ekskul, dan pembiasaan.',
    path: '/kurikulum',
  })

  return (
    <>
      <PageHeader
        eyebrow="KOSP 2026/2027"
        title="Kurikulum Merdeka &amp; Pembiasaan"
        description="Pembelajaran Fase Fondasi yang memadukan nilai agama dan budi pekerti, jati diri, literasi-numerasi harian, Proyek P5, serta ekskul Menyanyi dan Menari."
        crumbs={[{ label: 'Program Pendidikan', href: '/program' }, { label: 'Kurikulum & Pembiasaan' }]}
      />

      {/* ===== 4 TEMA BELAJAR & 2 PROYEK P5 ===== */}
      <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Intrakurikuler &amp; P5"
            title="Tema Belajar &amp; Proyek Tahunan"
          />

          <div className="mt-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-ink-mute">
                4 Tema Belajar Tahunan
              </p>
              <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {learningThemes.map((t) => (
                  <div key={t.id}>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                      {t.semester}
                    </span>
                    <h3 className="mt-1 font-heading text-base font-extrabold text-primary">{t.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-softgreen/60 p-6 sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                2 Proyek P5 Unggulan
              </p>
              <div className="mt-5 space-y-6">
                {p5Projects.map((p) => (
                  <div key={p.id}>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                      {p.badge}
                    </span>
                    <h3 className="mt-1 font-heading text-lg font-extrabold text-primary">{p.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== JADWAL HARIAN & EKSTRAKURIKULER ===== */}
      <section className="bg-cream px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Kegiatan Sekolah"
            title="Jadwal Harian &amp; Ekstrakurikuler"
            subtitle="Senin – Sabtu · Sesi Pagi 07.00–10.00 WIB & Sesi Siang 09.00–12.00 WIB."
          />

          <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:gap-14">
            <ol className="space-y-4">
              {dailyRoutines.map((r) => (
                <li key={r.time} className="grid gap-1 sm:grid-cols-[150px_1fr] sm:gap-5">
                  <div className="pt-0.5">
                    <span className="block font-heading text-sm font-extrabold tabular-nums text-primary">
                      {r.time}
                    </span>
                    <span className="text-[11px] font-medium tabular-nums text-ink-mute">
                      Siang {r.altTime}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-extrabold text-primary sm:text-base">{r.title}</h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{r.desc}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rounded-2xl bg-white p-6 sm:p-7 self-start">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                Ekstrakurikuler
              </p>
              <div className="mt-5 space-y-5">
                {extracurriculars.map((ex) => (
                  <div key={ex.name}>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                      {ex.schedule}
                    </span>
                    <h3 className="mt-1 font-heading text-base font-extrabold text-primary">{ex.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{ex.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CAPAIAN, PEMBIASAAN & PENILAIAN ===== */}
      <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="space-y-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-ink-mute">
                3 Fokus Capaian Anak
              </p>
              {curriculumGroups.map((g) => (
                <div key={g.title}>
                  <h3 className="font-heading text-base font-extrabold text-primary">{g.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{g.note}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-cream/75 p-6 sm:p-8 space-y-6 self-start">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                  Pembiasaan Budaya Sekolah
                </p>
                <ul className="mt-3.5 grid gap-2 sm:grid-cols-2">
                  {schoolHabits.map((item) => (
                    <li key={item.label} className="text-sm font-semibold text-primary">
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                  Penilaian Ramah Anak
                </p>
                <div className="mt-2.5 space-y-2">
                  {assessmentAndEvents.map((note) => (
                    <p key={note} className="text-sm leading-relaxed text-ink-soft">
                      {note}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
