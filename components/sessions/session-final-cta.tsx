import { Reveal } from '@/components/teams/ui/reveal'
import { SessionMedia } from './ui/session-media'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/** Cierre. Vuelve a la imagen y deja una sola acción sobre la mesa. */
export function SessionFinalCta({ session }: { session: BloxSession }) {
  const { finalCta } = session

  return (
    <section className="relative flex min-h-[76svh] flex-col justify-center overflow-hidden px-5 py-24 sm:px-8">
      <div className="absolute inset-0">
        <SessionMedia media={finalCta.media} seed={5} />
        <div className="absolute inset-0 bg-[rgba(12,14,11,0.78)]" />
      </div>

      <div className="relative mx-auto w-full max-w-[820px] text-center">
        <Reveal>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.28em] text-[var(--session-mint)]">
            {finalCta.eyebrow}
          </p>
        </Reveal>

        <Reveal delay={0.06} as="h2">
          <span className="mt-7 block text-[clamp(30px,5.6vw,60px)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--session-paper)]">
            {finalCta.headline}
          </span>
        </Reveal>

        <Reveal delay={0.12}>
          <p className="mx-auto mt-7 max-w-[40ch] text-[17px] leading-[1.55] text-white/65 sm:text-[19px]">
            {finalCta.lines.join(' ')}
          </p>
        </Reveal>

        <Reveal delay={0.18}>
          <div className="mt-10 flex justify-center">
            <SessionCta session={session}>{finalCta.cta}</SessionCta>
          </div>
        </Reveal>

        <Reveal delay={0.24}>
          <p className="mt-8 text-[12.5px] font-medium uppercase tracking-[0.16em] text-white/55">
            {finalCta.footnote}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
