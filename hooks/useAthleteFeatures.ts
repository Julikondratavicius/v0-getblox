'use client'

import { useEffect, useState } from 'react'
import { featureFlags, type FeatureFlags } from '@/lib/config/features.config'

/** Cache en memoria: la nav se monta en cada navegación y esto no cambia. */
const cache = new Map<string, FeatureFlags>()

/**
 * Features del coach del atleta, para la app `/c/[token]`.
 *
 * `useFeatures()` no sirve acá: depende de CoachContext, que solo existe en el
 * panel. Sin esto, todo flag nuevo queda invisible del lado del atleta.
 *
 * Mientras carga devuelve el bundle free — o sea, las features en piloto
 * arrancan apagadas y aparecen cuando llega la respuesta. Nunca al revés: que
 * algo se muestre y desaparezca es peor que que tarde un segundo.
 */
export function useAthleteFeatures(token: string): FeatureFlags {
  return useAthleteFeaturesState(token).features
}

/**
 * Igual que `useAthleteFeatures` pero expone si ya llegó la respuesta.
 * Lo necesitan las pantallas que se gatean enteras: mostrar "no disponible"
 * mientras carga y después el contenido es peor que esperar.
 */
export function useAthleteFeaturesState(
  token: string,
): { features: FeatureFlags; ready: boolean } {
  const [state, setState] = useState<{ features: FeatureFlags; ready: boolean }>(
    () => {
      const cached = cache.get(token)
      return { features: cached ?? featureFlags, ready: !!cached }
    },
  )

  useEffect(() => {
    if (!token) return
    const cached = cache.get(token)
    if (cached) { setState({ features: cached, ready: true }); return }

    let alive = true
    void fetch(`/api/client/features?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { features?: Partial<FeatureFlags> } | null) => {
        if (!alive) return
        const merged = { ...featureFlags, ...(data?.features ?? {}) }
        cache.set(token, merged)
        setState({ features: merged, ready: true })
      })
      .catch(() => {
        // Sin red quedan las del bundle free, pero marcamos ready para no
        // dejar una pantalla colgada para siempre.
        if (alive) setState((s) => ({ ...s, ready: true }))
      })

    return () => { alive = false }
  }, [token])

  return state
}
