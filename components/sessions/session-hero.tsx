import { ArrowDown } from 'lucide-react'
import { SessionMedia } from './ui/session-media'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * Hero de la Session. Casi pantalla completa, con la foto ocupando todo y
 * muy poco contenido encima. La entrada es escalonada con CSS puro —
 * `prefers-reduced-motion` ya la neutraliza globalmente.
 */
export function SessionHero({ session }: { session: BloxSession }) {
  const { hero, edition, when, venue } = session
  const step = (ms: number) => ({ animationDelay: `${ms}ms` })

  return (
    <section className="relative flex min-h-[92svh] flex-col justify-end overflow-hidden pt-28">
      {/* Fotografía */}
      <div className="absolute inset-0 animate-fade-up" style={step(0)}>
        <SessionMedia media={hero.media} seed={1} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--session-ink)] via-[rgba(12,14,11,0.74)] to-[rgba(12,14,11,0.42)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[rgba(12,14,11,0.7)] via-transparent to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-[1180px] px-5 pb-14 sm:px-8 sm:pb-20">
        {/* Rótulo de edición + cupo */}
        <div
          className="animate-fade-up flex flex-wrap items-center gap-x-4 gap-y-2"
          style={step(120)}
        >
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.24em] text-[var(--session-mint)]">
            {edition}
          </p>
          <span className="h-3 w-px bg-white/20" aria-hidden />
          <p className="text-[11.5px] font-medium uppercase tracking-[0.18em] text-white/55">
            {hero.capacityLabel}
          </p>
        </div>

        <h1
          className="animate-fade-up mt-6 max-w-[15ch] text-[clamp(40px,8.4vw,88px)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--session-paper)]"
          style={step(240)}
        >
          {hero.headline[0]}
          <br />
          {hero.headline[1]}
        </h1>

        <p
          className="animate-fade-up mt-6 max-w-[46ch] text-[16.5px] leading-[1.55] text-white/70 sm:text-[18.5px]"
          style={step(360)}
        >
          {hero.body}
        </p>

        {/* Metadata */}
        <dl
          className="animate-fade-up mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px]"
          style={step(480)}
        >
          <div className="flex items-baseline gap-2">
            <dt className="sr-only">Fecha y hora</dt>
            <dd className="font-semibold tracking-[0.04em] text-[var(--session-paper)]">
              {when.stamp}
            </dd>
          </div>
          <span className="h-3 w-px bg-white/20" aria-hidden />
          <div className="flex items-baseline gap-2">
            <dt className="sr-only">Lugar</dt>
            <dd className="text-white/60">{venue.name}</dd>
          </div>
        </dl>

        <div
          className="animate-fade-up mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center"
          style={step(600)}
        >
          <SessionCta session={session}>{hero.primaryCta}</SessionCta>
          <a
            href="#experiencia"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-white/20 px-7 py-4 text-[15px] font-semibold text-[var(--session-paper)] transition-colors duration-200 hover:border-[var(--session-mint)] hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-ink)]"
          >
            {hero.secondaryCta}
            <ArrowDown className="size-4 shrink-0" strokeWidth={2.2} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  )
}
