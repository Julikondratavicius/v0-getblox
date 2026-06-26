import { ImageResponse } from 'next/og'

// Edge runtime = sin cold start → ícono disponible instantáneo al instalar el PWA
export const runtime = 'edge'

/**
 * Ícono PWA generado en runtime (no teníamos PNG 192/512, requisito de
 * instalabilidad de Chrome → sin esto el banner "Instalar" nunca aparecía).
 *
 * Uso: /pwa-icon?size=192  ·  /pwa-icon?size=512  ·  /pwa-icon?size=512&maskable=1
 * Marca BLOX: fondo verde oscuro + logomark accent.
 */

// Logomark REAL de BLOX (mismo path que public/favicon-blox.svg), en accent verde.
// OJO: public/icon.svg es el logo de v0 (scaffolding) — NO usar ese path.
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="39" height="37" viewBox="0 0 39 37" fill="none"><g clip-path="url(#c)"><mask id="m" style="mask-type:luminance" maskUnits="userSpaceOnUse" x="0" y="0" width="19" height="38"><path d="M18.3704 0.5H0V37.5H18.3704V0.5Z" fill="white"/></mask><g mask="url(#m)"><path fill="#72e0a0" d="M17.8321 0.5H14.4675C14.0959 0.5 13.7946 0.798477 13.7946 1.16667V10.1356C13.7946 10.7415 13.0447 11.0333 12.6286 10.5893L7.72065 5.35283C7.45671 5.07123 7.00776 5.0684 6.74027 5.3467L4.30324 7.88185C4.05898 8.13592 4.05534 8.53411 4.2949 8.79258L10.4034 15.3824C10.7997 15.8099 10.4936 16.5 9.90779 16.5H0.672907C0.301271 16.5 0 16.7984 0 17.1667V20.8333C0 21.2016 0.301271 21.5 0.672907 21.5H9.86252C10.4552 21.5 10.7584 22.204 10.3484 22.6279L4.14578 29.0402C3.89691 29.2975 3.89627 29.7032 4.14434 29.9612L6.58412 32.4992C6.84705 32.7728 7.28676 32.7754 7.55301 32.5049L12.64 27.3392C13.0615 26.9111 13.7946 27.2068 13.7946 27.8046V36.8334C13.7946 37.2017 14.0959 37.5 14.4675 37.5H17.8321C18.2037 37.5 18.505 37.2017 18.505 36.8334V23.1095C18.505 22.9327 18.4341 22.7631 18.3079 22.638L15.9527 20.3047C15.6899 20.0444 15.6899 19.6222 15.9527 19.362L18.3079 17.0286C18.4341 16.9036 18.505 16.734 18.505 16.5572V1.16667C18.505 0.798477 18.2037 0.5 17.8321 0.5Z"/></g><path fill="#72e0a0" d="M38.6376 21.4792C38.6376 25.9935 35.9285 29.495 31.7338 29.495C29.7238 29.495 28.0343 28.5979 26.84 26.9774V29.2056H23.1113V8.42847H27.1604V15.7497C28.2965 14.2449 29.8694 13.4636 31.7338 13.4636C35.9285 13.4636 38.6376 16.9072 38.6376 21.4792ZM34.472 21.4792C34.472 18.5276 32.8116 17.0229 30.8307 17.0229C28.879 17.0229 27.1895 18.4987 27.1895 21.4214C27.1895 24.344 28.8208 25.9067 30.8307 25.9067C32.8116 25.9067 34.472 24.373 34.472 21.4792Z"/></g><defs><clipPath id="c"><rect width="39" height="37" fill="white"/></clipPath></defs></svg>`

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
        <img width={markSize} height={Math.round(markSize * 37 / 39)} src={MARK_DATA_URI} alt="BLOX" />
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    },
  )
}
