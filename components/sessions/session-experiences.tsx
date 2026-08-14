import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import type { BloxSession, SessionExperience } from '@/lib/sessions/types'

/** Las cuatro estaciones de la mañana. */
export function SessionExperiences({ session }: { session: BloxSession }) {
  const { experiences } = session

  return (
    <SessionSection id="experiencia">
      <div className="max-w-[720px]">
        <Reveal>
          <SessionEyebrow>La mañana</SessionEyebrow>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[clamp(30px,5vw,52px)] font-medium leading-[1.06] tracking-[-0.035em] text-[var(--session-paper)]">
            {experiences.headline}
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mt-5 block max-w-[52ch] text-[16px] leading-[1.6] text-white/60 sm:text-[17.5px]">
            {experiences.body}
          </span>
        </Reveal>
      </div>

      <div className="mt-14 grid gap-4 lg:mt-20 lg:grid-cols-2 lg:gap-5">
        {experiences.items.map((item, i) => (
          <Reveal key={item.index} delay={0.06 * (i % 2)}>
            <ExperienceCard item={item} />
          </Reveal>
        ))}
      </div>
    </SessionSection>
  )
}

function ExperienceCard({ item }: { item: SessionExperience }) {
  return (
    <article className="session-card flex h-full flex-col rounded-[28px] border border-white/[0.09] bg-white/[0.018] p-7 sm:p-9">
      <div className="flex items-baseline gap-4">
        <span
          className="text-[clamp(40px,5vw,58px)] font-medium leading-none tracking-[-0.04em] text-white/[0.34]"
          aria-hidden
        >
          {item.index}
        </span>
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.2em] text-[var(--session-mint)]">
          {item.name}
        </span>
      </div>

      <h3 className="mt-7 text-[clamp(22px,2.8vw,28px)] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--session-paper)]">
        {item.headline}
      </h3>

      <p className="mt-3.5 text-[15px] leading-[1.62] text-white/60 sm:text-[15.5px]">{item.body}</p>

      {item.tags && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {item.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-white/10 px-3 py-1.5 text-[12.5px] text-white/55"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      {/* `mt-auto` lo ancla abajo; `pt-8` garantiza el aire cuando la card es corta. */}
      <div className="mt-auto pt-8">
        <p className="border-t border-white/[0.09] pt-6 text-[14.5px] font-medium leading-[1.4] tracking-[-0.01em] text-[var(--session-soft)]">
          {item.kicker}
        </p>
      </div>
    </article>
  )
}
