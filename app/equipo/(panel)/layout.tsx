'use client'

/**
 * Layout del panel del colaborador (/equipo, /equipo/[groupId], …).
 *
 * Gate de auth único + provider de sesión + shell estilo admin. La landing de
 * invitación (/equipo/aceptar) queda FUERA de este grupo de rutas, así que no
 * hereda el shell ni el gate (el invitado todavía no tiene acceso ahí).
 */

import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { EquipoCtxProvider } from '@/components/equipo/equipo-session-context'
import { EquipoLogin } from '@/components/equipo/equipo-login'
import { EquipoShell } from '@/components/equipo/equipo-shell'
import { EQUIPO_BG } from '@/components/equipo/brand'

export default function EquipoPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, session, ready } = useEquipoSession()

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={EQUIPO_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  if (!session?.user) {
    return (
      <div style={EQUIPO_BG} className="min-h-screen">
        <EquipoLogin supabase={supabase} />
      </div>
    )
  }

  return (
    <EquipoCtxProvider supabase={supabase} session={session}>
      <EquipoShell supabase={supabase} session={session}>
        {children}
      </EquipoShell>
    </EquipoCtxProvider>
  )
}
