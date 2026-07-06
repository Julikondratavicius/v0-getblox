import { BloxLogoLink } from '@/components/blox-logo-link'

const PRODUCT_LINKS = [
  { label: 'Ecosistema',      href: '/#ecosistema' },
  { label: 'Funcionalidades', href: '/funcionalidades' },
  { label: 'Precios',         href: '/precios' },
  { label: 'Partners',        href: '/#partners' },
  { label: 'Nosotros',        href: '/nosotros' },
]

const FEATURE_LINKS = [
  { label: 'Alertas de bienestar',   href: '/funcionalidades/alertas-de-bienestar' },
  { label: 'Dashboard del coach',    href: '/funcionalidades/dashboard-del-coach' },
  { label: 'Gestión del club',       href: '/funcionalidades/gestion-del-club' },
  { label: 'App del atleta',         href: '/funcionalidades/app-del-atleta' },
  { label: 'Permisos y multi-equipo', href: '/funcionalidades/permisos-y-multiequipo' },
]

const PLAN_LINKS = [
  { label: 'Free',       href: '/precios' },
  { label: 'Coach',      href: '/precios' },
  { label: 'Box',        href: '/precios' },
  { label: 'Club / Red', href: '/precios' },
  { label: 'A medida',   href: '/precios' },
]

const COMPANY_LINKS = [
  { label: 'Nosotros',   href: '/nosotros' },
  { label: 'Contacto',   href: 'mailto:getbloxapp@gmail.com' },
  { label: 'Instagram',  href: 'https://www.instagram.com/appblox/' },
  { label: 'Privacidad', href: '/privacidad' },
  { label: 'Términos',   href: '/terminos' },
]

const LINK_COLS = [
  { title: 'Producto',        links: PRODUCT_LINKS },
  { title: 'Funcionalidades', links: FEATURE_LINKS },
  { title: 'Planes',          links: PLAN_LINKS },
  { title: 'Empresa',         links: COMPANY_LINKS },
] as const

// ── Dark overrides cuando la página host es siempre oscura (ej: /atletas) ──
const D = {
  bg:      '#0c0c0a',
  text:    '#a0a89e',
  textHi:  '#edeae2',
  border:  'rgba(255,255,255,0.07)',
  mono:    '#5a5a56',
} as const

export function LandingFooter({ forceDark = false }: { forceDark?: boolean }) {
  if (forceDark) {
    return (
      <footer
        className="px-4 pb-6 pt-16 sm:px-12"
        style={{ background: D.bg }}
      >
        <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
          <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-12">
            <div className="flex flex-col gap-3">
              <BloxLogoLink priority={false} />
              <p className="w-full max-w-[220px] text-[12.5px] leading-[1.65]" style={{ color: D.text }}>
                El rendimiento empieza por el cuidado. Blox conecta alumnos, cuerpo técnico y gestión en un solo lugar.
              </p>
            </div>
            <div className="flex flex-wrap gap-12">
              {LINK_COLS.map((col) => (
                <div key={col.title} className="flex flex-col gap-3">
                  <p className="font-mono text-[10px] uppercase tracking-widest" style={{ color: D.mono }}>
                    {col.title}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          className="text-[13px] font-medium transition-colors hover:opacity-80"
                          style={{ color: D.text }}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div
            className="flex flex-col gap-2 border-t pt-8 sm:flex-row sm:items-center sm:justify-between"
            style={{ borderColor: D.border }}
          >
            <p className="font-mono text-[11.5px]" style={{ color: D.mono }}>
              © 2026 Blox. Todos los derechos reservados.
            </p>
            <p className="text-[11.5px]" style={{ color: D.mono }}>Hecho en LATAM.</p>
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer className="bg-background px-4 pb-6 pt-20 sm:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-3">
            <BloxLogoLink priority={false} />
            <p className="w-full max-w-[220px] text-[12.5px] leading-[1.65] text-muted-foreground">
              Blox ordena alumnos, rutinas, seguimiento y cobros para entrenadores y clubes.
            </p>
          </div>
          <div className="flex flex-wrap gap-12">
            {LINK_COLS.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {col.title}
                </p>
                <ul className="flex flex-col gap-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="footer-link text-[13px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11.5px] text-muted-foreground">
            © 2026 Blox. Todos los derechos reservados.
          </p>
          <p className="text-[11.5px] text-muted-foreground">Hecho en LATAM.</p>
        </div>
      </div>
    </footer>
  )
}
