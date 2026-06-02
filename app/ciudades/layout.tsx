import { LandingNavbar } from '@/components/landing-navbar'
import { LandingFooter } from '@/components/landing-footer'

export default function CiudadesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background font-sans">
      <LandingNavbar />
      <main className="pt-24">{children}</main>
      <div className="border-t border-border/40 px-6 py-4 text-center text-[11px] text-muted-foreground/60">
        Sitio no oficial. No está afiliado ni asociado con HYROX.
      </div>
      <LandingFooter />
    </div>
  )
}
