import { ImageResponse } from 'next/og'

/**
 * Ícono PWA generado en runtime (no teníamos PNG 192/512, requisito de
 * instalabilidad de Chrome → sin esto el banner "Instalar" nunca aparecía).
 *
 * Uso: /pwa-icon?size=192  ·  /pwa-icon?size=512  ·  /pwa-icon?size=512&maskable=1
 * Marca BLOX: fondo verde oscuro + logomark accent.
 */

// Logomark de BLOX (mismo path que public/icon.svg), relleno en accent verde.
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><path fill="#72e0a0" d="M101.141 53H136.632C151.023 53 162.689 64.6662 162.689 79.0573V112.904H148.112V79.0573C148.112 78.7105 148.098 78.3662 148.072 78.0251L112.581 112.898C112.701 112.902 112.821 112.904 112.941 112.904H148.112V126.672H112.941C98.5504 126.672 86.5638 114.891 86.5638 100.5V66.7434H101.141V100.5C101.141 101.15 101.191 101.792 101.289 102.422L137.56 66.7816C137.255 66.7563 136.945 66.7434 136.632 66.7434H101.141V53Z"/><path fill="#72e0a0" d="M65.2926 124.136L14 66.7372H34.6355L64.7495 100.436V66.7372H80.1365V118.47C80.1365 126.278 70.4953 129.958 65.2926 124.136Z"/></svg>`

const MARK_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(MARK_SVG).toString('base64')}`

export function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const size = Math.min(1024, Math.max(48, Number(searchParams.get('size') ?? 512)))
  const maskable = searchParams.get('maskable') === '1'
  // En maskable el contenido va dentro de la zona segura (~80%) → mark más chico
  const markSize = Math.round(size * (maskable ? 0.5 : 0.64))

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0c1e14',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img width={markSize} height={markSize} src={MARK_DATA_URI} alt="BLOX" />
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    },
  )
}
