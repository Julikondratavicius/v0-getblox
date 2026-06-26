import { ImageResponse } from 'next/og'

export const runtime = 'edge'

/**
 * Ícono PWA — genera PNG con fondo #0c1e14 y logo BLOX completo en #72e0a0.
 * Uso: /pwa-icon?size=192&v=3  ·  /pwa-icon?size=512&v=3  ·  /pwa-icon?size=512&maskable=1&v=3
 *
 * IMPORTANTE: paths inline en JSX (NO <img>): Satori no soporta
 * data:image/svg+xml en <img>, lo que causaba PNG vacío y fallback al favicon.
 *
 * Paths copiados del logo oficial logo-blox.svg (viewBox 0 0 135 63).
 */
export function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const size = Math.min(1024, Math.max(48, Number(searchParams.get('size') ?? 512)))
  const maskable = searchParams.get('maskable') === '1'

  // Logo 135:63 → escalar para que quepa en el cuadrado con buen padding
  const markW = Math.round(size * (maskable ? 0.52 : 0.64))
  const markH = Math.round(markW * 63 / 135)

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
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={markW}
          height={markH}
          viewBox="0 0 135 63"
        >
          {/* Marca izquierda — bracket/asterisco */}
          <path
            fill="#72e0a0"
            d="M30.0916 0H24.4139C23.7868 0 23.2784 0.508217 23.2784 1.13514V16.4066C23.2784 17.4383 22.013 17.9351 21.3107 17.179L13.0286 8.26293C12.5832 7.78345 11.8256 7.77863 11.3742 8.25249L7.26172 12.5691C6.84952 13.0017 6.84339 13.6797 7.24764 14.1198L17.5558 25.3403C18.2245 26.0682 17.708 27.2432 16.7194 27.2432H1.13553C0.508395 27.2432 0 27.7514 0 28.3784V34.6216C0 35.2486 0.508394 35.7568 1.13553 35.7568H16.643C17.6431 35.7568 18.1548 36.9555 17.4629 37.6773L6.99601 48.5954C6.57603 49.0335 6.57495 49.7243 6.99357 50.1637L11.1107 54.4851C11.5544 54.9509 12.2964 54.9554 12.7457 54.4949L21.33 45.6991C22.0412 44.9703 23.2784 45.4737 23.2784 46.4917V61.8649C23.2784 62.492 23.7868 63 24.4139 63H30.0916C30.7187 63 31.2271 62.492 31.2271 61.8649V38.4972C31.2271 38.1962 31.1075 37.9074 30.8945 37.6945L26.9201 33.7216C26.4767 33.2783 26.4767 32.5595 26.9201 32.1163L30.8945 28.1433C31.1075 27.9304 31.2271 27.6417 31.2271 27.3406V1.13514C31.2271 0.508218 30.7187 0 30.0916 0Z"
          />
          {/* Wordmark: b · l · o · x */}
          <path
            fill="#72e0a0"
            d="M65.2005 35.7216C65.2005 43.4081 60.6289 49.37 53.5504 49.37C50.1586 49.37 47.3075 47.8426 45.2921 45.0834V48.8773H39V13.5H45.8328V25.9658C47.7499 23.4036 50.4043 22.0733 53.5504 22.0733C60.6289 22.0733 65.2005 27.9367 65.2005 35.7216ZM58.1711 35.7216C58.1711 30.6959 55.3692 28.1337 52.0265 28.1337C48.733 28.1337 45.8819 30.6466 45.8819 35.6231C45.8819 40.5995 48.6347 43.2603 52.0265 43.2603C55.3692 43.2603 58.1711 40.6488 58.1711 35.7216ZM76.4609 48.8773H69.579V13.5H76.4609V48.8773ZM94.189 49.37C86.5697 49.37 80.8675 43.3588 80.8675 35.7216C80.8675 28.0352 86.5697 22.0733 94.189 22.0733C101.808 22.0733 107.51 28.0352 107.51 35.7216C107.51 43.3588 101.808 49.37 94.189 49.37ZM94.189 43.3096C97.5808 43.3096 100.481 40.5995 100.481 35.7216C100.481 30.8437 97.5808 28.183 94.189 28.183C90.7972 28.183 87.8969 30.8437 87.8969 35.7216C87.8969 40.5995 90.7972 43.3096 94.189 43.3096ZM115.736 48.8773H108.117L116.965 35.4753L108.707 22.566H116.572L121.93 31.6321L127.337 22.566H134.514L126.354 35.7216L135.153 48.8773H127.386L121.488 39.417L115.736 48.8773Z"
          />
        </svg>
      </div>
    ),
    {
      width: size,
      height: size,
      headers: {
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    },
  )
}
