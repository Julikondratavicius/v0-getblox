'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTimer } from '@/hooks/useTimer'
import { useAthleteFeaturesState } from '@/hooks/useAthleteFeatures'
import { normalizeSpec, timerModeMeta } from '@/lib/timer/presets'
import { TimerMenu, TimerConfig } from './timer-setup'
import { TimerScreen } from './timer-screen'
import { TimerSummary } from './timer-summary'
import type { TimerResult } from '@/lib/timer/summary'
import type { TimerSpec } from '@/lib/timer/types'

const DEFAULT_SPEC: TimerSpec = { mode: 'stopwatch', prepareSec: 0 }

/**
 * El timer suelto: `/c/[token]/timer`.
 *
 * Cuatro vistas, y la que está a la vista la decide ESTE componente, no el
 * estado del reloj. Antes se derivaba de `isIdle`, y eso hacía que "Reiniciar"
 * te escupiera de vuelta al menú en vez de dejar el reloj en cero: reiniciar y
 * salir son cosas distintas.
 *
 * Y salir tampoco es terminar: la ✕ abandona la corrida, "Finalizar" la cierra
 * y abre el resumen.
 */
type View =
  | { kind: 'menu' }
  | { kind: 'config'; spec: TimerSpec }
  | { kind: 'run' }
  | { kind: 'done'; result: TimerResult }

export function TimerPageClient({ token }: { token: string }) {
  const router = useRouter()
  const timer = useTimer(DEFAULT_SPEC)
  const { features, ready } = useAthleteFeaturesState(token)
  const [view, setView] = useState<View>({ kind: 'menu' })

  // Si al entrar había un timer corriendo (bloqueaste la pantalla, fuiste a
  // otra parte de la app y volviste), caés directo adentro.
  useEffect(() => {
    if (!timer.isIdle) setView({ kind: 'run' })
    // Solo al montar: después el usuario manda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // El timer está prendido para todos; solo sacamos al atleta si su coach
  // lo apagó a propósito (el interruptor de emergencia por cuenta).
  useEffect(() => {
    if (ready && !features.cronometro) router.replace(`/c/${token}`)
  }, [ready, features.cronometro, router, token])

  if (!features.cronometro) return null

  function pick(raw: TimerSpec) {
    const spec = normalizeSpec(raw)
    // El cronómetro libre no tiene nada que configurar: va derecho al reloj.
    if (timerModeMeta(spec.mode).fields.length === 0) {
      timer.load(spec)
      setView({ kind: 'run' })
      return
    }
    setView({ kind: 'config', spec })
  }

  function exit() {
    timer.reset()
    setView({ kind: 'menu' })
  }

  /** El resumen se queda con los números; el reloj vuelve a cero. */
  function finish(result: TimerResult) {
    timer.reset()
    setView({ kind: 'done', result })
  }

  if (view.kind === 'done') {
    return (
      <TimerSummary
        result={view.result}
        token={token}
        onAgain={() => setView({ kind: 'menu' })}
      />
    )
  }

  if (view.kind === 'run') {
    return <TimerScreen timer={timer} onClose={exit} onFinish={finish} />
  }

  if (view.kind === 'config') {
    const spec = view.spec
    return (
      <TimerConfig
        spec={spec}
        onChange={(s) => setView({ kind: 'config', spec: s })}
        onStart={() => { timer.startWith(spec); setView({ kind: 'run' }) }}
        onBack={() => setView({ kind: 'menu' })}
      />
    )
  }

  return <TimerMenu onPick={pick} />
}
