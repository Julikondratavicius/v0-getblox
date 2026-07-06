import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Section } from '../ui/section'
import { SectionLabel } from '../ui/section-label'
import { Reveal } from '../ui/reveal'

export type CrossLink = { name: string; benefit: string; href: string }

export function FeatureCrossLinks({
  items,
  title = 'Explorá otras funcionalidades',
}: {
  items: CrossLink[]
  title?: string
}) {
  return (
    <Section className="border-t border-[var(--blox-border)]">
      <Reveal className="flex justify-center">
        <SectionLabel>{title}</SectionLabel>
      </Reveal>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => (
          <Reveal key={it.href} delay={0.05 * i}>
            <Link
              href={it.href}
              className="teams-card group flex h-full flex-col rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-6"
            >
              <div className="flex justify-end">
                <ArrowUpRight
                  className="size-5 text-white/30 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--blox-mint)]"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
              <h3 className="mt-2 text-[17px] font-semibold tracking-[-0.01em] text-white">{it.name}</h3>
              <p className="mt-1.5 text-[13.5px] leading-[1.5] text-white/55">{it.benefit}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
