'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTimer } from '@/hooks/useTimer'
import { useAthleteFeaturesState } from '@/hooks/useAthleteFeatures'
import { loadRecent } from '@/lib/timer/persist'
import { TimerSetup } from './timer-setup'
import { TimerScreen } from './timer-screen'
import type { TimerSpec } from '@/lib/timer/types'

const DEFAULT_SPEC: TimerSpec = { mode: 'stopwatch', prepareSec: 0 }

/**
 * El cronómetro suelto: `/c/[token]/timer`.
 *
 * Sin rutina, sin coach, sin nada. Es la única parte del producto que tiene
 * valor por sí sola, y por eso vive en la nav de abajo.
 */
export function TimerPageClient({ token }: { token: string }) {
  const router = useRouter()
  const timer = useTimer(DEFAULT_SPEC)
  const { features, ready } = useAthleteFeaturesState(token)
  const [recent, setRecent] = useState<TimerSpec[]>([])

  useEffect(() => { setRecent(loadRecent()) }, [])

  // El cronómetro está prendido para todos, así que renderizamos optimista y
  // solo sacamos al atleta si su coach lo apagó a propósito (el interruptor de
  // emergencia por cuenta). Esperar la respuesta para mostrar la pantalla sería
  // un blanco de medio segundo a cambio de nada.
  useEffect(() => {
    if (ready && !features.cronometro) router.replace(`/c/${token}`)
  }, [ready, features.cronometro, router, token])

  if (!features.cronometro) return null

  // Si al entrar había un timer en curso (volviste de bloquear la pantalla o
  // de otra parte de la app), caés directo en él.
  const running = !timer.isIdle

  function handleStart(spec: TimerSpec) {
    timer.startWith(spec)
  }

  function handleClose() {
    setRecent(loadRecent())
  }

  if (running) {
    return <TimerScreen timer={timer} onClose={handleClose} />
  }

  return (
    <TimerSetup
      recent={recent}
      onStart={handleStart}
      onBack={() => router.push(`/c/${token}`)}
    />
  )
}
