'use client'

/**
 * Acceso directo al Timer desde la Home del atleta.
 *
 * Es una fila compacta y no una card grande a propósito: lo que importa en la
 * Home es la agenda, y este acceso no tiene por qué comerle espacio.
 *
 * Beneficios NO está acá. Mientras la sección no esté cerrada no ocupa lugar
 * en la Home.
 *
 * Sobre el nombre: "Cronómetro" es correcto pero largo y frío. En un box nadie
 * dice "pasame el cronómetro", dice "poné el timer".
 */

import Link from 'next/link'
import { IconChevronRight as ChevronRight, IconStopwatch as Stopwatch } from '@tabler/icons-react'
import { useAthleteFeatures } from '@/hooks/useAthleteFeatures'

export function HomeShortcuts({ token }: { token: string }) {
  const features = useAthleteFeatures(token)
  if (!features.cronometro) return null

  return (
    <Link
      href={`/c/${token}/timer`}
      // mb-6: 24px extra sobre el gap-3 del contenedor, para despegar el Timer
      // del título de la agenda. Va acá y no en la agenda para que el espacio
      // desaparezca solo cuando esta card no se renderiza.
      className="mb-6 flex items-center gap-3 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3 py-2.5 transition-transform duration-150 active:scale-[0.98]"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--app-accent-soft) text-(color:--app-accent-fg)">
        <Stopwatch className="size-[18px]" stroke={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold leading-tight text-(color:--app-text)">Timer</p>
        <p className="mt-0.5 truncate text-[11px] text-(color:--app-text-muted)">Tabata, EMOM, AMRAP</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
    </Link>
  )
}
