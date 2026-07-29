'use client'

/**
 * Último recurso: error en el propio root layout.
 *
 * Este boundary REEMPLAZA al root layout, así que tiene que traer su propio
 * <html> y <body>. Eso significa que acá NO hay globals.css, ni tokens de
 * Tailwind, ni las fuentes de next/font cargadas.
 *
 * Por eso va todo con estilos inline y font stack del sistema. No es
 * descuido — es la única forma de que esta pantalla se vea bien justo cuando
 * todo lo demás falló. Tampoco importa componentes: cuantas menos piezas
 * puedan fallar acá, mejor.
 */

import { useEffect } from 'react'
import { reportClientError } from '@/lib/observability/report-error'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportClientError(error, { surface: 'global', digest: error.digest })
  }, [error])

  return (
    <html lang="es-419">
      <body style={{ margin: 0 }}>
        <main
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '48px 20px',
            background: '#0c1e14',
            color: '#ffffff',
            fontFamily:
              "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '384px',
              padding: '28px',
              borderRadius: '16px',
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                color: '#72e0a0',
              }}
            >
              BLOX
            </p>

            <h1
              style={{
                margin: '14px 0 0',
                fontSize: '20px',
                fontWeight: 700,
                lineHeight: 1.25,
                letterSpacing: '-0.01em',
              }}
            >
              Se nos rompió algo
            </h1>

            <p
              style={{
                margin: '10px 0 0',
                fontSize: '14px',
                lineHeight: 1.6,
                color: 'rgba(255,255,255,0.6)',
              }}
            >
              No es culpa tuya. Probá de nuevo — la mayoría de las veces sale a
              la segunda.
            </p>

            <button
              type="button"
              onClick={reset}
              style={{
                marginTop: '28px',
                width: '100%',
                height: '44px',
                border: 'none',
                borderRadius: '12px',
                background: '#3db870',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Reintentar
            </button>

            <a
              href="/"
              style={{
                marginTop: '10px',
                width: '100%',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.8)',
                fontSize: '14px',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Volver al inicio
            </a>

            {error.digest && (
              <p
                style={{
                  margin: '24px 0 0',
                  textAlign: 'center',
                  fontSize: '11px',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  color: 'rgba(255,255,255,0.4)',
                }}
              >
                Código de error: {error.digest}
              </p>
            )}
          </div>
        </main>
      </body>
    </html>
  )
}
