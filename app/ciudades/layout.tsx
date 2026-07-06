import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { LandingFooter } from '@/components/landing-footer'

export default function CiudadesLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccessRequestProvider>
      <div className="dark blox-teams blox-seo relative min-h-screen overflow-x-hidden bg-[var(--blox-deep)] font-sans">
        <TeamsNavbar />
        <main className="relative z-[1] pt-[110px]">{children}</main>
        <div className="relative z-[1]">
          <LandingFooter forceDark />
        </div>
      </div>
    </AccessRequestProvider>
  )
}
