'use client'

/**
 * Accesos directos de la Home del atleta.
 *
 * Beneficios y Timer viven acá y NO en la barra de abajo. La barra quedó con
 * el loop diario (dónde entreno, qué entreno, qué hice, quién soy) y estas dos
 * cosas, que son de uso ocasional, se resuelven con una card.
 *
 * La razón concreta: si Beneficios ocupara un lugar de la barra, el atleta sin
 * coach —para quien el timer ES el producto— se quedaría con una pestaña
 * probablemente vacía en lugar de lo único que usa. Acá los dos conviven sin
 * pelearse por un slot, y la card de Beneficios directamente no se renderiza
 * cuando no hay ninguno.
 *
 * Sobre el nombre: "Cronómetro" es correcto pero largo y frío. En un box nadie
 * dice "pasame el cronómetro", dice "poné el timer".
 */

import Link from 'next/link'
import { IconGift as Gift, IconStopwatch as Stopwatch } from '@tabler/icons-react'
import { useAthleteFeatures } from '@/hooks/useAthleteFeatures'
import { useBeneficios } from '@/lib/hooks/use-beneficios'

export function HomeShortcuts({ token }: { token: string }) {
  const features = useAthleteFeatures(token)
  const { offers } = useBeneficios(token)

  const showBeneficios = features.beneficios
  const showTimer = features.cronometro
  if (!showBeneficios && !showTimer) return null

  const count = offers.length

  return (
    <div className="grid grid-cols-2 gap-3">
      {showBeneficios && (
        <ShortcutCard
          href={`/c/${token}/beneficios`}
          icon={<Gift className="size-6" stroke={1.9} />}
          title="Beneficios"
          detail={count === 0
            ? 'Descuentos de marcas'
            : `${count} ${count === 1 ? 'disponible' : 'disponibles'}`}
          highlight={count > 0}
        />
      )}
      {showTimer && (
        <ShortcutCard
          href={`/c/${token}/timer`}
          icon={<Stopwatch className="size-6" stroke={1.9} />}
          title="Timer"
          detail="Tabata, EMOM, AMRAP"
        />
      )}
    </div>
  )
}

function ShortcutCard({
  href, icon, title, detail, highlight = false,
}: {
  href: string
  icon: React.ReactNode
  title: string
  detail: string
  highlight?: boolean
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2.5 rounded-2xl border border-(color:--app-border) bg-(--app-surface) p-4 transition-transform duration-150 active:scale-[0.97]"
    >
      <span
        className={`flex size-11 items-center justify-center rounded-xl ${
          highlight
            ? 'bg-(--app-accent) text-(--app-on-accent)'
            : 'bg-(--app-accent-soft) text-(color:--app-accent-fg)'
        }`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] font-black text-(color:--app-text)">{title}</p>
        <p className="mt-0.5 truncate text-[12px] text-(color:--app-text-muted)">{detail}</p>
      </div>
    </Link>
  )
}
