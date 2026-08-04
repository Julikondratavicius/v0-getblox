/**
 * Coordinación entre el splash de carga y los datos de la primera pantalla.
 *
 * El problema que resuelve: el splash se iba con el evento `load` del browser,
 * que dispara cuando terminaron de bajar los recursos — pero los dashboards
 * traen sus datos después, ya hidratados. Resultado: veías la animación, se
 * iba, y recién ahí aparecían los skeletons. Parecía que cargaba dos veces.
 *
 * Ahora cada superficie avisa "estoy trayendo lo mío" y el splash espera a que
 * termine antes de correrse. Cuando se levanta, el contenido ya está puesto.
 *
 * Los skeletons siguen intactos para el uso normal: el splash aparece una vez
 * por sesión, así que en cualquier navegación posterior mandan ellos.
 */

import { useEffect, useRef } from 'react'

let pending = 0
/** Si alguien reclamó alguna vez. Sin esto no sabríamos si esperar o no. */
let claimed = false
const subscribers = new Set<() => void>()

function notify() {
  for (const fn of subscribers) fn()
}

/**
 * Avisa que hay datos en vuelo para la primera pantalla.
 * Devuelve la función que marca el fin. Es idempotente.
 */
export function beginSplashWork(): () => void {
  claimed = true
  pending += 1
  notify()

  let released = false
  return () => {
    if (released) return
    released = true
    pending -= 1
    notify()
  }
}

export function splashWorkState(): { claimed: boolean; pending: number } {
  return { claimed, pending }
}

export function onSplashWorkChange(fn: () => void): () => void {
  subscribers.add(fn)
  return () => { subscribers.delete(fn) }
}

/**
 * Engancha una superficie al splash. `ready` pasa a `true` cuando esa pantalla
 * ya tiene lo que necesita para mostrarse sin skeletons.
 *
 * Si nadie usa este hook, el splash cae al comportamiento anterior (se va con
 * el evento `load`), así que las páginas estáticas no necesitan tocar nada.
 */
export function useSplashGate(ready: boolean): void {
  const releaseRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    releaseRef.current = beginSplashWork()
    return () => {
      releaseRef.current?.()
      releaseRef.current = null
    }
  }, [])

  useEffect(() => {
    if (ready) releaseRef.current?.()
  }, [ready])
}
