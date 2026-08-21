/**
 * HQ — Carga y caché.
 *
 * Leer la plataforma entera son ~30 consultas. Hacerlas en cada click de
 * navegación sería absurdo, así que la data cruda se cachea en memoria del
 * proceso por unos minutos y los filtros se recalculan sobre esa copia
 * (el cálculo es puro y corre en microsegundos).
 */

import { WEEKS_OF_HISTORY } from './config'
import { buildAccountDetail, buildMetrics, type AccountDetail, type Metrics } from './metrics'
import { loadRawData, type RawData } from './source'

const TTL_MS = 5 * 60_000

let cache: { at: number; data: RawData } | null = null
let inFlight: Promise<RawData> | null = null

export type HqParams = { equipo: boolean; lab: boolean; refresh: boolean }

/** Query params del dashboard. Todo el estado vive en la URL: es compartible. */
export function parseParams(sp: Record<string, string | string[] | undefined>): HqParams {
  const one = (k: string): string | undefined => {
    const v = sp[k]
    return Array.isArray(v) ? v[0] : v
  }
  return {
    // El founder operando Caranchos es uso real: entra por default.
    equipo: one('equipo') !== '0',
    lab: one('lab') === '1',
    refresh: one('refresh') === '1',
  }
}

/** Conserva los filtros al navegar entre secciones. */
export function hqQuery(params: HqParams): string {
  const parts: string[] = []
  if (!params.equipo) parts.push('equipo=0')
  if (params.lab) parts.push('lab=1')
  return parts.length ? `?${parts.join('&')}` : ''
}

async function getRaw(force: boolean): Promise<RawData> {
  const fresh = cache && Date.now() - cache.at < TTL_MS
  if (fresh && !force) return cache!.data

  // Dos pestañas abiertas no deben disparar dos cargas completas.
  if (!inFlight) {
    inFlight = loadRawData()
      .then((data) => {
        cache = { at: Date.now(), data }
        return data
      })
      .finally(() => {
        inFlight = null
      })
  }
  return inFlight
}

export async function getMetrics(params: HqParams): Promise<Metrics> {
  const raw = await getRaw(params.refresh)
  return buildMetrics(raw, {
    equipo: params.equipo,
    lab: params.lab,
    weeks: WEEKS_OF_HISTORY,
  })
}

export async function getFetchedAt(params: HqParams): Promise<string> {
  const raw = await getRaw(params.refresh)
  return raw.fetchedAt
}

export async function getAccountDetail(key: string, params: HqParams): Promise<AccountDetail | null> {
  const raw = await getRaw(params.refresh)
  return buildAccountDetail(raw, key, { weeks: WEEKS_OF_HISTORY })
}

/** Link "Actualizar" de cada página, conservando los filtros activos. */
export function refreshHref(path: string, params: HqParams): string {
  const qs = hqQuery(params)
  return qs ? `${path}${qs}&refresh=1` : `${path}?refresh=1`
}

/** Edad del caché en segundos, para mostrarla en la UI. */
export function cacheAgeSeconds(): number | null {
  return cache ? Math.round((Date.now() - cache.at) / 1000) : null
}
