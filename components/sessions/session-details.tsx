import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import type { BloxSession } from '@/lib/sessions/types'

/** Información del evento. Mantiene el lienzo oscuro y se lee de un vistazo. */
export function SessionDetails({ session }: { session: BloxSession }) {
  return (
    <SessionSection id="informacion" className="border-t border-white/[0.08]">
      {/* El nombre de la edición hace de encabezado de la sección: no hay otro
          título posible acá y sin él el bloque queda sin ancla para lectores. */}
      <Reveal as="h2">
        <SessionEyebrow>{session.edition}</SessionEyebrow>
      </Reveal>

      <dl className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {session.details.map((detail, i) => (
          <Reveal key={detail.label} delay={0.04 * i}>
            <div className="border-t border-white/[0.09] pt-5">
              <dt className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-white/50">
                {detail.label}
              </dt>
              <dd className="mt-3 text-[clamp(24px,3vw,32px)] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--session-paper)]">
                {detail.value}
                {detail.hint && (
                  <span className="mt-1 block text-[clamp(24px,3vw,32px)] leading-[1.1] text-[var(--session-mint)]">
                    {detail.hint}
                  </span>
                )}
              </dd>
            </div>
          </Reveal>
        ))}
      </dl>
    </SessionSection>
  )
}
