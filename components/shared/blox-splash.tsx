'use client'

/**
 * BloxSplash — la pantalla que se ve mientras carga la superficie.
 *
 * Dos capas, y ese es todo el truco:
 *
 *   1. Un gradiente CSS con la paleta Blox. Viene en el HTML del servidor, así
 *      que pinta en el primer frame con cero JavaScript. Es lo que el usuario
 *      ve de inmediato.
 *   2. El shader WebGL (Velaris) encima, con fade-in, y solo si el equipo da.
 *      Si no hay GPU, si el shader no compila o si el usuario pidió menos
 *      movimiento, nunca sube y no se nota: abajo ya había un gradiente.
 *
 * El contenido real NUNCA espera a esto. El splash es decorado y se saca solo;
 * si algo fallara, la app ya está debajo funcionando.
 *
 * Cuándo se va: cuando pasó el piso de tiempo, la página cargó Y las
 * superficies que engancharon `useSplashGate` terminaron de traer sus datos.
 * Así, al levantarse, el contenido ya está puesto en vez de mostrar skeletons
 * — que era lo que hacía sentir que cargaba dos veces. El techo de MAX_MS
 * manda siempre por encima de todo.
 *
 * Se muestra una vez por sesión (sessionStorage). El coach abre el admin
 * muchas veces por día: un splash que encanta el lunes es fricción el jueves.
 */

import * as React from 'react'
import Velaris from '@/components/ui/velaris'
import { onSplashWorkChange, splashWorkState } from '@/lib/ui/splash-gate'

// Paleta Blox: verde bosque de fondo, menta como señal.
const SPLASH_BG = '#0a1810'
const SPLASH_COLORS = ['#3db870', '#72e0a0', '#12362a', '#0a1810']

/** Mínimo en pantalla: por debajo de esto es un parpadeo, no una transición. */
const MIN_MS = 1250
/** Techo duro: si algo tarda, el splash igual se va. Nunca bloquea. */
const MAX_MS = 3000
const FADE_MS = 500

export type SplashSurface = 'web' | 'app' | 'admin'

const LABELS: Record<SplashSurface, string> = {
  web: 'Enhance Human Performance',
  app: 'Tu entrenamiento',
  admin: 'Panel del coach',
}

/**
 * Corre durante el parseo del HTML, antes de que el splash pinte. Marca el
 * `<html>` para que el CSS lo esconda al instante si ya se vio en esta sesión
 * — así no hay ni un frame de splash en la segunda carga.
 *
 * Va fuera de React a propósito: si esto dependiera de la hidratación, el
 * contenido aparecería primero y el splash lo taparía después, que es
 * exactamente lo que no queremos.
 */
function gateScript(surface: SplashSurface) {
  return `(function(){try{var k='blox_splash_seen:${surface}';var d=document.documentElement;` +
    `d.setAttribute('data-blox-splash', sessionStorage.getItem(k)?'skip':'show');` +
    `}catch(e){document.documentElement.setAttribute('data-blox-splash','show');}})();`
}

/**
 * Heurística barata de capacidad. No creamos un contexto WebGL de prueba
 * porque eso ya gasta uno de los pocos que permite el navegador: dejamos que
 * Velaris lo intente y avise por `onError`. Esto solo filtra lo evidente.
 */
function deviceCanRunShader(): boolean {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const nav = navigator as Navigator & { deviceMemory?: number }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return false
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return false
  return true
}

export function BloxSplash({ surface }: { surface: SplashSurface }) {
  // Arranca visible para que el markup salga en el HTML del servidor y pinte
  // junto con la página. El script de arriba se encarga de esconderlo cuando
  // ya se vio.
  const [mounted, setMounted] = React.useState(true)
  const [leaving, setLeaving] = React.useState(false)
  const [shaderOn, setShaderOn] = React.useState(false)
  const [shaderVisible, setShaderVisible] = React.useState(false)

  React.useEffect(() => {
    const root = document.documentElement
    if (root.getAttribute('data-blox-splash') === 'skip') {
      setMounted(false)
      return
    }

    try {
      sessionStorage.setItem(`blox_splash_seen:${surface}`, '1')
    } catch {
      // Modo incógnito con storage bloqueado: se ve una vez por carga y listo.
    }

    setShaderOn(deviceCanRunShader())

    const startedAt = performance.now()
    let loadFired = document.readyState === 'complete'
    let leavingNow = false
    let minTimer: number
    let removeTimer: number

    const leave = () => {
      if (leavingNow) return
      leavingNow = true
      setLeaving(true)
      // Desmontar libera el contexto WebGL (Velaris lo suelta al limpiar).
      removeTimer = window.setTimeout(() => setMounted(false), FADE_MS)
    }

    /**
     * Se corre cuando se cumplen las tres condiciones: pasó el piso, la página
     * cargó, y ninguna superficie sigue trayendo datos. Si nadie reclamó nada
     * (una página estática, por ejemplo) alcanza con el `load`.
     */
    const evaluate = () => {
      if (leavingNow) return
      if (performance.now() - startedAt < MIN_MS) return
      if (!loadFired) return
      const { claimed, pending } = splashWorkState()
      if (claimed && pending > 0) return
      leave()
    }

    const onLoad = () => { loadFired = true; evaluate() }
    if (!loadFired) window.addEventListener('load', onLoad, { once: true })

    // Tres disparadores: el piso de tiempo, el `load` y cada vez que una
    // superficie termina de cargar lo suyo.
    minTimer = window.setTimeout(evaluate, MIN_MS)
    const unsubscribe = onSplashWorkChange(evaluate)

    // Techo duro: pase lo que pase, el splash se va. Nunca bloquea nada.
    const hardStop = window.setTimeout(leave, MAX_MS)

    return () => {
      window.clearTimeout(hardStop)
      window.clearTimeout(minTimer)
      window.clearTimeout(removeTimer)
      window.removeEventListener('load', onLoad)
      unsubscribe()
      root.setAttribute('data-blox-splash', 'skip')
    }
  }, [surface])

  if (!mounted) return null

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: gateScript(surface) }} />
      <style>{`
        [data-blox-splash="skip"] #blox-splash { display: none !important; }
        @keyframes blox-splash-drift {
          0%   { transform: scale(1.1) translate3d(-2%, -1%, 0); }
          50%  { transform: scale(1.25) translate3d(2%, 2%, 0); }
          100% { transform: scale(1.1) translate3d(-2%, -1%, 0); }
        }
        @keyframes blox-splash-pulse {
          0%, 100% { opacity: 0.55; }
          50%      { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          #blox-splash [data-drift], #blox-splash [data-pulse] { animation: none !important; }
        }
      `}</style>

      <div
        id="blox-splash"
        role="status"
        aria-label="Cargando"
        style={{
          opacity: leaving ? 0 : 1,
          transition: `opacity ${FADE_MS}ms ease`,
          background: SPLASH_BG,
          fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
        }}
        className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      >
        {/* Capa 1 — gradiente CSS. Pinta con el HTML, sin esperar JS. */}
        <div
          data-drift
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(60% 50% at 22% 28%, ${SPLASH_COLORS[1]}55 0%, transparent 60%),
              radial-gradient(55% 45% at 78% 32%, ${SPLASH_COLORS[0]}4d 0%, transparent 62%),
              radial-gradient(70% 60% at 50% 82%, ${SPLASH_COLORS[2]}cc 0%, transparent 70%),
              ${SPLASH_BG}
            `,
            animation: 'blox-splash-drift 9s ease-in-out infinite',
          }}
        />

        {/* Capa 2 — el shader, encima y con fade-in. Puede no llegar nunca. */}
        {shaderOn && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              opacity: shaderVisible ? 1 : 0,
              transition: 'opacity 700ms ease',
            }}
          >
            <Velaris
              height="100%"
              bg={SPLASH_BG}
              colors={SPLASH_COLORS}
              speed={1.6}
              grain={0.25}
              maxDpr={1.5}
              onReady={() => setShaderVisible(true)}
              onError={() => setShaderOn(false)}
            />
          </div>
        )}

        {/* Marca */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
          <span
            className="text-[34px] font-black leading-none tracking-[0.18em] text-white sm:text-[44px]"
            style={{ textShadow: '0 2px 24px rgba(0,0,0,0.35)' }}
          >
            BLOX
          </span>
          <span
            data-pulse
            className="text-[12px] font-semibold uppercase tracking-[0.22em] text-white/70"
            style={{ animation: 'blox-splash-pulse 1.8s ease-in-out infinite' }}
          >
            {LABELS[surface]}
          </span>
        </div>
      </div>
    </>
  )
}

export default BloxSplash
