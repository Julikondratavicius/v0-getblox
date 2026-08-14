/**
 * Tarjeta 1200×630 que acompaña a todo link compartido de BLOX.
 *
 * Se renderiza con satori (`next/og`), que soporta un subconjunto chico de CSS:
 * todo contenedor con más de un hijo lleva `display: flex` explícito y no hay
 * shorthands raros. Fuente: la del sistema — no bajamos webfonts para no meter
 * una dependencia de red en el camino del crawler, que abandona rápido.
 */

import type { SharePreview } from './link-preview'

const BG = 'linear-gradient(150deg, #0c1e14 0%, #1a3829 58%, #22503c 100%)'
const MINT = '#72e0a0'
const INK = '#FFFFFF'
const MUTED = 'rgba(255,255,255,0.62)'

/** El título manda: cuanto más largo, más chico, para no cortar nunca. */
function titleSize(title: string): number {
  if (title.length > 52) return 54
  if (title.length > 34) return 66
  return 78
}

export function OgCard({ preview }: { preview: SharePreview }) {
  const { kicker, title, lines, footer } = preview

  return (
    <div
      style={{
        width: 1200,
        height: 630,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px 88px',
        background: BG,
        fontFamily: 'sans-serif',
      }}
    >
      {/* Etiqueta de tipo — lo primero que ubica al que recibe el link */}
      <div style={{ display: 'flex' }}>
        <span
          style={{
            display: 'flex',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.16em',
            color: MINT,
            background: 'rgba(114,224,160,0.12)',
            border: '1px solid rgba(114,224,160,0.28)',
            borderRadius: 999,
            padding: '12px 28px',
          }}
        >
          {kicker}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            fontSize: titleSize(title),
            fontWeight: 700,
            color: INK,
            lineHeight: 1.1,
          }}
        >
          {title}
        </div>

        {lines.length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', marginTop: 32, gap: 20 }}>
            {lines.slice(0, 3).map((line, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                {i > 0 ? <span style={{ display: 'flex', fontSize: 30, color: 'rgba(114,224,160,0.5)' }}>·</span> : null}
                <span style={{ display: 'flex', fontSize: 30, color: 'rgba(255,255,255,0.86)' }}>{line}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* La marca va siempre; el club o el coach, cuando lo sabemos. */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: MINT, letterSpacing: '0.14em' }}>
            BLOX
          </span>
          {footer && footer !== 'BLOX' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <span style={{ display: 'flex', width: 6, height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.28)' }} />
              <span style={{ display: 'flex', fontSize: 26, color: 'rgba(255,255,255,0.9)' }}>{footer}</span>
            </div>
          ) : null}
        </div>
        <span style={{ display: 'flex', fontSize: 22, color: MUTED }}>getblox.io</span>
      </div>
    </div>
  )
}

/** Headers de cache: el crawler pega varias veces por el mismo link. */
export const OG_HEADERS = {
  'Cache-Control': 'public, max-age=600, s-maxage=600, stale-while-revalidate=86400',
}
