import { TeamsLogo } from '@/components/teams/ui/teams-logo'
import type { BloxSession } from '@/lib/sessions/types'

/** Footer de la Session. Marca, promesa y las cuatro coordenadas del evento. */
export function SessionFooter({ session }: { session: BloxSession }) {
  const facts = [
    session.edition,
    session.partnerLine,
    session.venue.name,
    session.when.shortDate,
  ]

  return (
    <footer className="border-t border-white/[0.08] px-5 py-14 sm:px-8">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <TeamsLogo widthPx={86} />
          <p className="mt-4 text-[14px] font-medium tracking-[-0.005em] text-white/55">
            Enhance human performance.
          </p>
        </div>

        <ul className="flex flex-col gap-1.5 text-[13px] text-white/55 sm:items-end">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
