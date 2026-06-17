'use client'

/**
 * Layout del panel de club (/club/[clubId]/plantel, …).
 *
 * Auth gate + provider de sesión + shell visual.
 * La landing de invitación (/club/aceptar) queda fuera de este grupo.
 */

import { useClubSession, ClubCtxProvider } from '@/components/club/club-session-context'
import { ClubShell } from '@/components/club/club-shell'
import { CLUB_BG } from '@/components/club/brand'

export default function ClubPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, session, ready } = useClubSession()

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={CLUB_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div style={{ ...CLUB_BG, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="text-center">
          <p className="text-[16px] font-semibold text-white/80">Necesitás iniciar sesión para acceder al panel del club.</p>
          <a
            href="/blox/admin/login"
            className="mt-4 inline-block rounded-full bg-[#72e0a0] px-6 py-2.5 text-[14px] font-bold text-[#0c1e14] transition-opacity hover:opacity-90"
          >
            Iniciar sesión
          </a>
        </div>
      </div>
    )
  }

  return (
    <ClubCtxProvider supabase={supabase} session={session}>
      <ClubShell supabase={supabase} session={session}>
        {children}
      </ClubShell>
    </ClubCtxProvider>
  )
}
