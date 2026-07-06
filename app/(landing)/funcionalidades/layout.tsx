import type { ReactNode } from 'react'
import type { Viewport } from 'next'
import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { LandingFooter } from '@/components/landing-footer'

// Chrome oscuro del navegador móvil, acorde a la estética Teams.
export const viewport: Viewport = {
  themeColor: '#0C0E0B',
}

export default function FuncionalidadesLayout({ children }: { children: ReactNode }) {
  return (
    <AccessRequestProvider>
      <div className="blox-teams relative min-h-screen overflow-x-hidden">
        <TeamsNavbar />
        <main>{children}</main>
        <div className="relative z-[1]">
          <LandingFooter forceDark />
        </div>
      </div>
    </AccessRequestProvider>
  )
}
