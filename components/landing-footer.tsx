import { BloxLogoLink } from '@/components/blox-logo-link'

const SOLUTIONS_LINKS = [
  { label: 'Para entrenadores', href: '/coaches' },
  { label: 'Para atletas',      href: '/atletas' },
  { label: 'Hub HYROX',         href: '/hyrox' },
  { label: 'Blog',              href: '/blog' },
]

const COACHES_LINKS = [
  { label: 'Funcionalidades', href: '/coaches#features' },
  { label: 'Precios',         href: '/coaches#precios' },
  { label: 'FAQ',             href: '/coaches#faq' },
  { label: 'Lista de espera', href: '/coaches#waitlist' },
]

const HYROX_LINKS = [
  { label: 'Hub HYROX',      href: '/hyrox' },
  { label: 'Entrenamiento',  href: '/hyrox/entrenamiento' },
  { label: 'Ciudades LATAM', href: '/ciudades' },
]

const COMPANY_LINKS = [
  { label: 'Contacto', href: 'mailto:getbloxapp@gmail.com' },
  { label: 'Instagram', href: '#' },
  { label: 'TikTok',    href: '#' },
  { label: 'LinkedIn',  href: '#' },
]

const LINK_COLS = [
  { title: 'Soluciones', links: SOLUTIONS_LINKS },
  { title: 'Coaches',    links: COACHES_LINKS },
  { title: 'HYROX',      links: HYROX_LINKS },
  { title: 'Empresa',    links: COMPANY_LINKS },
] as const

export function LandingFooter() {
  return (
    <footer className="bg-background px-4 pb-6 pt-20 sm:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-3">
            <BloxLogoLink priority={false} />
            <p className="w-full max-w-[206px] text-[12.5px] leading-[1.65] text-muted-foreground">
              El ecosistema del fitness funcional en LATAM. Para coaches, atletas y marcas.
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
          <p className="text-[11.5px] text-muted-foreground">
            Hecho en LATAM por{' '}
            <a
              href="https://bunny-labs-web.vercel.app/studio"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:text-[var(--color-primary)] transition-colors"
            >
              BunnyStudio
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
