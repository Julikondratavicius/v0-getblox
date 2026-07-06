import { Check, Minus } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const COLS = ['Free', 'Coach', 'Box', 'Club / Red'] as const

type Val = boolean | string
const ROWS: { label: string; values: [Val, Val, Val, Val] }[] = [
  { label: 'Atletas', values: ['5', '30', '100', 'Ilimitados'] },
  { label: 'App del atleta', values: [true, true, true, true] },
  { label: 'Rutinas básicas', values: [true, true, true, true] },
  { label: 'Plantillas y progresión', values: [false, true, true, true] },
  { label: 'Cobros y recordatorios', values: [false, true, true, false] },
  { label: 'Dashboard del negocio', values: [false, true, true, true] },
  { label: 'Reportes de operación', values: [false, false, true, true] },
  { label: 'Multi-equipo y roster', values: [false, false, false, true] },
  { label: 'Calendario y convocatorias', values: [false, false, false, true] },
  { label: 'Permisos por rol + médico', values: [false, false, false, true] },
  { label: 'Reportes consolidados', values: [false, false, false, true] },
  { label: 'Soporte', values: ['Email', 'Prioritario', 'Prioritario', 'Dedicado'] },
]

function Cell({ v }: { v: Val }) {
  if (v === true)
    return (
      <span className="mx-auto flex size-5 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
        <Check className="size-3" strokeWidth={3} aria-hidden />
      </span>
    )
  if (v === false) return <Minus className="mx-auto size-4 text-white/20" strokeWidth={2} aria-hidden />
  return <span className="text-[13px] font-medium text-white/85">{v}</span>
}

export function PricingCompare() {
  return (
    <Section className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[720px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>Comparativa</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[28px] font-medium leading-[1.14] tracking-[-0.03em] text-white sm:text-[38px]">
            Todo lo que incluye cada plan.
          </span>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <div className="mt-12 overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-[640px] border-collapse text-center">
            <thead>
              <tr>
                <th className="w-[34%] px-4 pb-4 text-left text-[13px] font-semibold uppercase tracking-[0.1em] text-white/40">
                  Funcionalidad
                </th>
                {COLS.map((c) => (
                  <th
                    key={c}
                    className={`px-3 pb-4 text-[14px] font-semibold ${c === 'Club / Red' ? 'text-[var(--blox-mint)]' : 'text-white'}`}
                  >
                    {c}
                    {c === 'Club / Red' && <span className="ml-1 text-[10px] align-top">★</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-t border-[var(--blox-border)]">
                  <td className="px-4 py-3.5 text-left text-[14px] text-white/75">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td key={i} className={`px-3 py-3.5 ${COLS[i] === 'Club / Red' ? 'bg-[rgba(90,228,147,0.04)]' : ''}`}>
                      <Cell v={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>

      <Reveal delay={0.14}>
        <p className="mt-6 text-center text-[13px] text-white/45">
          <span className="font-semibold text-white/70">A medida</span> incluye todo lo anterior, con implementación propia y sin límites operativos.
        </p>
      </Reveal>
    </Section>
  )
}
