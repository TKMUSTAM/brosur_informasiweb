import { useState } from 'react'
import SectionHeading from '../components/ui/SectionHeading'
import {
  assessmentAndEvents,
  curriculumGroups,
  dailyRoutines,
  extracurriculars,
  learningThemes,
  p5Projects,
  schoolHabits,
} from '../data/programs'

export default function Curriculum() {
  const [activeTab, setActiveTab] = useState<'tema' | 'jadwal' | 'pembiasaan'>('tema')

  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-label="Kurikulum dan Pembelajaran">
      <div className="mx-auto max-w-7xl">
        {/* Header + Segmented Tab Bar */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="Kurikulum 2026/2027"
            title="Kurikulum Merdeka &amp; Kegiatan Belajar"
            subtitle="Ringkasan tema belajar, proyek P5, jadwal harian, ekskul, dan pembiasaan murid di KB & TK Internasional Al Mustam."
          />

          <div
            className="no-scrollbar inline-flex max-w-full shrink-0 gap-1 overflow-x-auto rounded-xl bg-cream p-1"
            role="tablist"
          >
            {[
              { id: 'tema' as const, label: 'Tema & Proyek' },
              { id: 'jadwal' as const, label: 'Jadwal & Ekskul' },
              { id: 'pembiasaan' as const, label: 'Pembiasaan & Nilai' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 shrink-0 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'text-ink-soft hover:bg-white/70 hover:text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ===== Tab 1: Tema & Proyek (Editorial 2-Kolom, Tanpa Tumpukan Kotak) ===== */}
        {activeTab === 'tema' && (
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
                    <h3 className="mt-1 font-heading text-base font-extrabold text-primary">
                      {t.title}
                    </h3>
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
                    <h3 className="mt-1 font-heading text-lg font-extrabold text-primary">
                      {p.name}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== Tab 2: Jadwal & Ekskul (Daftar Timetable Bersih + Panel Ekskul) ===== */}
        {activeTab === 'jadwal' && (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr] lg:gap-14">
            <div>
              <p className="text-xs font-bold text-ink-mute">
                Senin – Sabtu · Sesi Pagi <span className="text-primary">07.00–10.00 WIB</span> &amp; Sesi Siang{' '}
                <span className="text-primary">09.00–12.00 WIB</span>
              </p>

              <ol className="mt-5 space-y-4">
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
                      <h3 className="font-heading text-sm font-extrabold text-primary sm:text-base">
                        {r.title}
                      </h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{r.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl bg-cream/75 p-6 sm:p-7 self-start">
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary/75">
                Ekstrakurikuler
              </p>
              <div className="mt-5 space-y-5">
                {extracurriculars.map((ex) => (
                  <div key={ex.name}>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-dark">
                      {ex.schedule}
                    </span>
                    <h3 className="mt-1 font-heading text-base font-extrabold text-primary">
                      {ex.name}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{ex.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== Tab 3: Pembiasaan & Penilaian (Editorial 2-Kolom Bersih) ===== */}
        {activeTab === 'pembiasaan' && (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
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
                  Pembiasaan Harian &amp; Mingguan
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
        )}
      </div>
    </section>
  )
}
