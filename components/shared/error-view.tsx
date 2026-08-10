'use client'

/**
 * Pantalla de error compartida.
 *
 * La usan los `error.tsx` de cada superficie (marca, panel coach, panel club,
 * app del atleta). NO la usa `app/global-error.tsx`: ese reemplaza al root
 * layout, así que no tiene globals.css cargado y va con estilos inline.
 *
 * Regla de oro de esta pantalla: el coach está en el gimnasio, con una mano
 * ocupada. Siempre tiene que haber un "Reintentar" — la mayoría de los errores
 * de servidor acá son transitorios (timeout de Supabase, red del celu) y se
 * resuelven solos al segundo intento.
 */

import Link from 'next/link'
import { IconAlertTriangle, IconArrowLeft, IconRefresh } from '@tabler/icons-react'

export type ErrorSurface = 'marca' | 'admin' | 'app'

/** Clases por superficie. Cada una respeta el design system de su panel. */
const SURFACES: Record<
  ErrorSurface,
  { page: string; card: string; title: string; body: string; primary: string; secondary: string; iconWrap: string }
> = {
  // Marca / público: verde profundo, alto contraste.
  marca: {
    page:      'bg-[#0c1e14] text-white',
    card:      'border-white/10 bg-white/[0.03]',
    title:     'text-white',
    body:      'text-white/60',
    primary:   'bg-[#3db870] text-white hover:bg-[#45c97b]',
    secondary: 'border border-white/15 text-white/80 hover:bg-white/5',
    iconWrap:  'bg-[#72e0a0]/10 text-[#72e0a0]',
  },
  // Paneles admin (coach y club): claros, verde solo como acento.
  admin: {
    page:      'bg-[#FAFAFA] text-[#0A0A0A]',
    card:      'border-[#E5E5E5] bg-white',
    title:     'text-[#0A0A0A]',
    body:      'text-[#525252]',
    primary:   'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]',
    secondary: 'border border-[#E5E5E5] text-[#302f2b] hover:bg-[#F5F5F5]',
    iconWrap:  'bg-[#eafaf1] text-[#2a6b4a]',
  },
  // App del atleta: tokens --app-* para que funcione igual en modo noche.
  app: {
    page:      'bg-(--app-bg) text-(--app-text)',
    card:      'border-(--app-border) bg-(--app-surface)',
    title:     'text-(--app-text)',
    body:      'text-(--app-text-muted)',
    primary:   'bg-(--app-btn) text-(--app-btn-fg)',
    secondary: 'border border-(--app-border-3) text-(--app-text-soft)',
    iconWrap:  'bg-(--app-accent-soft) text-(--app-accent-fg)',
  },
}

export interface ErrorViewProps {
  surface?: ErrorSurface
  title?: string
  description?: string
  /** El `reset` que Next le pasa al error boundary. Si no viene, no se muestra el botón. */
  reset?: () => void
  /** Link de escape. Si no viene, no se muestra. */
  homeHref?: string
  homeLabel?: string
  /** `error.digest` de Next: el id con el que se puede rastrear el error en los logs. */
  digest?: string
}

export function ErrorView({
  surface = 'marca',
  title = 'Se nos rompió algo',
  description = 'No es culpa tuya. Probá de nuevo — la mayoría de las veces sale a la segunda.',
  reset,
  homeHref,
  homeLabel = 'Volver al inicio',
  digest,
}: ErrorViewProps) {
  const s = SURFACES[surface]

  return (
    <main className={`flex min-h-[100dvh] flex-col items-center justify-center px-5 py-12 ${s.page}`}>
      <div className={`w-full max-w-sm rounded-2xl border p-7 ${s.card}`}>
        <div className={`mb-5 flex h-11 w-11 items-center justify-center rounded-xl ${s.iconWrap}`}>
          <IconAlertTriangle size={22} stroke={1.8} />
        </div>

        <h1 className={`text-xl font-bold leading-tight tracking-tight ${s.title}`}>{title}</h1>
        <p className={`mt-2.5 text-sm leading-relaxed ${s.body}`}>{description}</p>

        <div className="mt-7 flex flex-col gap-2.5">
          {reset && (
            <button
              type="button"
              onClick={reset}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${s.primary}`}
            >
              <IconRefresh size={17} stroke={2} />
              Reintentar
            </button>
          )}

          {homeHref && (
            <Link
              href={homeHref}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition-colors ${s.secondary}`}
            >
              <IconArrowLeft size={17} stroke={2} />
              {homeLabel}
            </Link>
          )}
        </div>

        {/* El digest es lo que permite encontrar este error exacto en los logs.
            Si el usuario lo reporta, con esto se rastrea en un segundo. */}
        {digest && (
          <p className={`mt-6 text-center font-mono text-[11px] ${s.body}`}>
            Código de error: {digest}
          </p>
        )}
      </div>
    </main>
  )
}
