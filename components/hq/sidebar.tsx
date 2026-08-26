'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

const NAV = [
  { href: '/hq', label: 'Vistazo' },
  { href: '/hq/crecimiento', label: 'Crecimiento' },
  { href: '/hq/activacion', label: 'Activación' },
  { href: '/hq/uso', label: 'Uso' },
  { href: '/hq/retencion', label: 'Retención' },
  { href: '/hq/cuentas', label: 'Cuentas' },
  { href: '/hq/voz', label: 'Voz y actividad' },
  { href: '/hq/sessions', label: 'Sessions' },
]

export function HqSidebar() {
  const pathname = usePathname()
  const params = useSearchParams()

  const equipo = params.get('equipo') !== '0'
  const lab = params.get('lab') === '1'

  const withParams = (href: string, next?: { equipo?: boolean; lab?: boolean }) => {
    const e = next?.equipo ?? equipo
    const l = next?.lab ?? lab
    const qs: string[] = []
    if (!e) qs.push('equipo=0')
    if (l) qs.push('lab=1')
    return qs.length ? `${href}?${qs.join('&')}` : href
  }

  const isActive = (href: string) =>
    href === '/hq' ? pathname === '/hq' : pathname.startsWith(href)

  return (
    <aside className="hq-side">
      <div className="hq-brand">
        HQ <span>Blox</span>
      </div>

      <nav className="hq-nav">
        {NAV.map((item) => (
          <Link key={item.href} href={withParams(item.href)} data-active={isActive(item.href)}>
            {item.label}
          </Link>
        ))}
      </nav>

      <div>
        <div className="hq-section" style={{ margin: '0 0 8px', paddingLeft: 10 }}>
          Universo
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link className="hq-toggle" data-on={equipo} href={withParams(pathname, { equipo: !equipo })}>
            {equipo ? '✓' : '○'} Cuentas del equipo
          </Link>
          <Link className="hq-toggle" data-on={lab} href={withParams(pathname, { lab: !lab })}>
            {lab ? '✓' : '○'} Laboratorio y demos
          </Link>
        </div>
      </div>

      <div className="hq-side-foot">
        <span>
          Todo lo que se mide acá es una acción que alguien hizo. No hay page views.
        </span>
      </div>
    </aside>
  )
}
