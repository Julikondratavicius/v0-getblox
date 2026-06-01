import type { CSSProperties } from 'react'

interface Props {
  movementName: string
  value: number
  unit: string
  athleteName: string
  username: string
  location?: string | null
  achievedAt?: string
  forExport?: boolean
}

const W = 1080
const H = 1920

export function StrengthPRCard({
  movementName,
  value,
  unit,
  athleteName,
  username,
  location,
  achievedAt,
  forExport = false,
}: Props) {
  const scale = forExport ? 1 : 0.32
  const date = achievedAt
    ? new Date(achievedAt).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })

  const containerStyle: CSSProperties = forExport
    ? { width: W, height: H, position: 'relative', overflow: 'hidden', fontFamily: '"DM Sans", ui-sans-serif, sans-serif' }
    : {
        width: W,
        height: H,
        position: 'relative',
        overflow: 'hidden',
        fontFamily: '"DM Sans", ui-sans-serif, sans-serif',
        transformOrigin: 'top left',
        transform: `scale(${scale})`,
      }

  return (
    <div style={containerStyle} data-card-root>
      {/* Background */}
      <div style={{ position: 'absolute', inset: 0, background: '#0C0E0B' }} />

      {/* Noise overlay */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.06,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.72' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
        backgroundSize: '260px',
      }} />

      {/* Glow */}
      <div style={{
        position: 'absolute', top: 600, left: '50%', transform: 'translateX(-50%)',
        width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(42,107,74,0.25) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Safe zone content */}
      <div style={{
        position: 'absolute',
        top: 280, bottom: 280, left: 80, right: 80,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
      }}>
        {/* Eyebrow */}
        <div style={{
          fontSize: 28, fontWeight: 700, letterSpacing: '0.12em',
          textTransform: 'uppercase', color: '#6B7368', marginBottom: 12,
        }}>
          {movementName}
        </div>

        {/* Sub */}
        <div style={{ fontSize: 32, color: '#6B7368', marginBottom: 48 }}>
          {location ? `${location} · ` : ''}{date}
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(42,107,74,0.25)', marginBottom: 64 }} />

        {/* Hero number */}
        <div style={{
          fontSize: 240, fontWeight: 300, letterSpacing: '-0.03em',
          lineHeight: 1, color: '#F0F2EF',
        }}>
          {value}
        </div>
        <div style={{
          fontSize: 80, fontWeight: 300, letterSpacing: '-0.02em',
          color: '#A0A89E', marginTop: 8, marginBottom: 48,
        }}>
          {unit}
        </div>

        {/* PR badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'rgba(93,186,132,0.12)', borderRadius: 60,
            padding: '16px 32px', border: '1px solid rgba(93,186,132,0.3)',
          }}>
            <span style={{ color: '#5DBA84', fontSize: 36, fontWeight: 700 }}>↑</span>
            <span style={{ color: '#5DBA84', fontSize: 36, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              Nuevo PR
            </span>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(42,107,74,0.25)', marginTop: 64, marginBottom: 64 }} />

        {/* Athlete */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginBottom: 'auto' }}>
          <div style={{
            width: 96, height: 96, borderRadius: '50%',
            background: '#2a6b4a', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 40, fontWeight: 600, color: '#F0F2EF',
            flexShrink: 0,
          }}>
            {athleteName.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: 44, fontWeight: 600, color: '#F0F2EF' }}>{athleteName}</div>
            <div style={{ fontSize: 32, color: '#6B7368', marginTop: 8 }}>athletes.getblox.io/{username}</div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 100, left: 80, right: 80,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ fontSize: 28, color: '#424840', letterSpacing: '0.04em' }}>
          athletes.getblox.io/{username}
        </div>
        <svg width="48" height="96" viewBox="0 0 31 63" fill="none">
          <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill="#2a6b4a"/>
        </svg>
      </div>
    </div>
  )
}
