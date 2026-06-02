import Link from 'next/link'
import { BloxLogoLink } from '@/components/blox-logo-link'

export default function CiudadesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Nav */}
      <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between border-b border-border px-6">
        <BloxLogoLink />
        <div className="flex items-center gap-6">
          <Link href="/ciudades" className="text-sm font-semibold text-primary">
            Ciudades
          </Link>
          <Link href="/blog" className="text-sm font-medium text-foreground hover:text-primary">
            Blog
          </Link>
          <Link
            href="/#precios"
            className="rounded-lg bg-primary px-[18px] py-2 text-sm font-medium text-white hover:bg-[var(--blox-primary-dark)]"
          >
            Sumarme
          </Link>
        </div>
      </nav>

      {children}

      {/* Footer */}
      <footer className="border-t border-border px-6 py-6 text-center text-[13px] text-muted-foreground">
        <p>
          © 2026 Blox. Todos los derechos reservados. ·{' '}
          <Link href="/ciudades" className="text-muted-foreground hover:text-foreground">
            Ciudades
          </Link>
          {' · '}
          <Link href="/blog" className="text-muted-foreground hover:text-foreground">
            Blog
          </Link>
        </p>
        <p className="mt-2 text-[11px] text-muted-foreground/70">
          Sitio no oficial. No está afiliado ni asociado con HYROX.
        </p>
      </footer>
    </div>
  )
}
