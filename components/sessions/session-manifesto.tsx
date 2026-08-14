import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection } from './ui/session-section'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * Manifiesto. Primer corte de luz de la página: plate de papel después del
 * hero oscuro. Acá el recurso visual es la tipografía y el ritmo del scroll,
 * nada más.
 */
export function SessionManifesto({ session }: { session: BloxSession }) {
  const { manifesto } = session

  return (
    <SessionSection tone="plate" narrow>
      <Reveal as="h2">
        <span className="block max-w-[16ch] text-[clamp(30px,5.4vw,58px)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--session-ink)]">
          {manifesto.headline}
        </span>
      </Reveal>

      <ul className="mt-12 border-t border-[rgba(12,14,11,0.12)]">
        {manifesto.lines.map((line, i) => (
          <Reveal key={line} as="li" delay={0.06 * i} y={12}>
            <span className="block border-b border-[rgba(12,14,11,0.12)] py-4 text-[clamp(19px,2.6vw,28px)] font-normal leading-[1.3] tracking-[-0.02em] text-[rgba(12,14,11,0.62)]">
              {line}
            </span>
          </Reveal>
        ))}
      </ul>

      <Reveal delay={0.12}>
        <p className="mt-12 text-[clamp(24px,3.6vw,38px)] font-medium leading-[1.15] tracking-[-0.03em] text-[var(--session-live)]">
          {manifesto.closing}
        </p>
      </Reveal>

      <Reveal delay={0.18}>
        <p className="mt-6 max-w-[52ch] text-[16px] leading-[1.62] text-[rgba(12,14,11,0.62)] sm:text-[17.5px]">
          {manifesto.body}
        </p>
      </Reveal>
    </SessionSection>
  )
}
