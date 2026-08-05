'use client'

/**
 * La imagen de la convocatoria: 1080×1350, el entregable que el coach pega en el
 * grupo del equipo. Tiene que ser mejor que cualquier cosa que él pueda escribir
 * a mano — si no, la feature no se adopta.
 *
 * Se renderiza fuera de pantalla y se captura con generateCardPng. Todo va con
 * estilos inline y medidas absolutas: html-to-image no resuelve variables CSS ni
 * clases de Tailwind con capas, y cualquier unidad relativa desalinea la captura.
 */

import { forwardRef } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { PARTIDO_GRADIENT } from '@/lib/club/calendar-types'

export interface ShareCardPlayer {
  full_name: string
}

export interface ShareCardData {
  categoryName: string
  opponent:     string | null
  isHome:       boolean | null
  startsAt:     string
  timeTbd:      boolean
  location:     string | null
  meetingPoint: string | null
  clubName:     string
  titulares:    ShareCardPlayer[]
  suplentes:    ShareCardPlayer[]
}

const MINT = '#72e0a0'

function cap(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export const ConvocatoriaShareCard = forwardRef<HTMLDivElement, { data: ShareCardData }>(
  function ConvocatoriaShareCard({ data }, ref) {
    const date = cap(format(new Date(data.startsAt), "EEEE d 'de' MMMM", { locale: es }))
    const time = format(new Date(data.startsAt), 'HH:mm')
    const condition = data.isHome === false ? 'Visitante' : 'Local'

    // Con muchos convocados el bloque se comprime en vez de desbordar la imagen.
    const total = data.titulares.length + data.suplentes.length
    const nameSize = total > 24 ? 27 : total > 18 ? 31 : 35
    const rowGap   = total > 24 ? 6 : total > 18 ? 9 : 12

    return (
      <div
        ref={ref}
        style={{
          width: 1080,
          height: 1350,
          background: PARTIDO_GRADIENT,
          fontFamily: "'DM Sans', system-ui, sans-serif",
          display: 'flex',
          flexDirection: 'column',
          padding: '64px 72px',
          boxSizing: 'border-box',
          color: '#fff',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Encabezado */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 4,
              textTransform: 'uppercase',
              color: MINT,
            }}
          >
            Convocatoria
          </span>
          <span style={{ fontSize: 22, fontWeight: 700, color: 'rgba(255,255,255,0.55)' }}>
            {data.clubName}
          </span>
        </div>

        {/* Rival y categoría */}
        <div style={{ marginTop: 44 }}>
          <p style={{ margin: 0, fontSize: 26, fontWeight: 800, color: MINT, letterSpacing: 1 }}>
            {data.categoryName}
          </p>
          <p
            style={{
              margin: '10px 0 0',
              fontSize: data.opponent && data.opponent.length > 18 ? 72 : 88,
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: -2,
            }}
          >
            {data.opponent ? `vs ${data.opponent}` : 'Convocatoria'}
          </p>
        </div>

        {/* Datos del partido */}
        <div style={{ marginTop: 30, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {[
            data.timeTbd ? `${date} · Horario a definir` : `${date} · ${time} hs`,
            condition,
            data.location,
            data.meetingPoint ? `Citación: ${data.meetingPoint}` : null,
          ].filter(Boolean).map((chip) => (
            <span
              key={chip as string}
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: 'rgba(255,255,255,0.82)',
                background: 'rgba(255,255,255,0.09)',
                border: '1px solid rgba(114,224,160,0.22)',
                borderRadius: 999,
                padding: '10px 22px',
              }}
            >
              {chip}
            </span>
          ))}
        </div>

        <div style={{ height: 1, background: 'rgba(255,255,255,0.12)', margin: '34px 0 28px' }} />

        {/* Convocados */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: 3,
              textTransform: 'uppercase',
              color: 'rgba(255,255,255,0.45)',
            }}
          >
            Titulares · {data.titulares.length}
          </p>
          <div
            style={{
              marginTop: 16,
              display: 'grid',
              gridTemplateColumns: data.titulares.length > 8 ? '1fr 1fr' : '1fr',
              columnGap: 40,
              rowGap,
            }}
          >
            {data.titulares.map((player, index) => (
              <div key={`${player.full_name}-${index}`} style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                {/* El número es la posición en la lista que armó el coach, no la
                    camiseta del jugador. */}
                <span
                  style={{
                    fontSize: nameSize - 4,
                    fontWeight: 800,
                    color: MINT,
                    minWidth: 46,
                    textAlign: 'right',
                  }}
                >
                  {index + 1}
                </span>
                <span style={{ fontSize: nameSize, fontWeight: 600, color: '#fff' }}>
                  {player.full_name}
                </span>
              </div>
            ))}
          </div>

          {data.suplentes.length > 0 && (
            <>
              <p
                style={{
                  margin: '30px 0 0',
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: 3,
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.45)',
                }}
              >
                Suplentes · {data.suplentes.length}
              </p>
              <div
                style={{
                  marginTop: 14,
                  display: 'grid',
                  gridTemplateColumns: data.suplentes.length > 6 ? '1fr 1fr' : '1fr',
                  columnGap: 40,
                  rowGap: rowGap - 2,
                }}
              >
                {data.suplentes.map((player, index) => (
                  <span
                    key={`${player.full_name}-${index}`}
                    style={{ fontSize: nameSize - 4, fontWeight: 500, color: 'rgba(255,255,255,0.8)' }}
                  >
                    {player.full_name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Pie */}
        <div
          style={{
            marginTop: 24,
            paddingTop: 22,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>
            {data.clubName}
          </span>
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, color: MINT }}>
            BLOX
          </span>
        </div>
      </div>
    )
  },
)
