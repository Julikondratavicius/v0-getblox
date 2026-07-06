import { SiteNavbar }    from '@/components/site-navbar'
import { LandingFooter } from '@/components/landing-footer'

export default function CiudadesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark min-h-screen bg-background font-sans">
      <SiteNavbar forceDark />
      <main className="pt-[110px]">{children}</main>
      <LandingFooter forceDark />
    </div>
  )
}
