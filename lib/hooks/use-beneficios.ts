'use client'

/**
 * Los beneficios visibles para este atleta.
 *
 * El filtrado por vigencia ya viene hecho del servidor: acá no se vuelve a
 * decidir qué se muestra. Un beneficio pausado o vencido no llega ni escondido
 * al dispositivo.
 *
 * El `code` viene en null salvo que el atleta ya lo haya obtenido — así el
 * código queda legible offline para el que lo canjeó, sin repartirlo entre
 * todos los que solo abrieron la lista.
 */

import { useCallback, useEffect, useState } from 'react'
import type { Partner, PartnerOffer } from '@/lib/partners'

export type AthleteOffer = PartnerOffer & {
  claimed_at: string | null
}

export type BeneficiosState = {
  offers: AthleteOffer[]
  partners: Map<string, Partner>
  loading: boolean
  error: string | null
  /** Marca uno como obtenido sin volver a pedir toda la lista. */
  markClaimed: (offerId: string, code: string | null, claimedAt: string) => void
  reload: () => void
}

export function useBeneficios(token: string): BeneficiosState {
  const [offers, setOffers] = useState<AthleteOffer[]>([])
  const [partners, setPartners] = useState<Map<string, Partner>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!token) return
    let alive = true
    setLoading(true)

    void fetch(`/api/client/beneficios?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('fetch'))))
      .then((data: { offers?: AthleteOffer[]; partners?: Partner[] }) => {
        if (!alive) return
        setOffers(data.offers ?? [])
        setPartners(new Map((data.partners ?? []).map((p) => [p.id, p])))
        setError(null)
      })
      .catch(() => {
        // Sin red no se vacía lo que ya estaba en pantalla: en el gimnasio la
        // señal se corta todo el tiempo y perder la lista por eso es peor que
        // mostrarla un minuto desactualizada.
        if (alive) setError('offline')
      })
      .finally(() => { if (alive) setLoading(false) })

    return () => { alive = false }
  }, [token, nonce])

  const markClaimed = useCallback((offerId: string, code: string | null, claimedAt: string) => {
    setOffers((prev) => prev.map((o) => (
      o.id === offerId ? { ...o, code: code ?? o.code, claimed_at: claimedAt } : o
    )))
  }, [])

  const reload = useCallback(() => setNonce((n) => n + 1), [])

  return { offers, partners, loading, error, markClaimed, reload }
}
