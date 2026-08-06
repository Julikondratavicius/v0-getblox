'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useClubSession, ClubCtxProvider } from '@/components/club/club-session-context'
import { ClubShell } from '@/components/club/club-shell'
import { CLUB_BG } from '@/components/club/brand'
import { CoachProvider } from '@/components/blox-admin/coach-context'
import type { FeatureFlags } from '@/lib/config/features.config'
import { Toaster } from '@/components/ui/sonner'
import '@/app/blox/admin/blox-admin.css'

/**
 * Overrides de features de la cuenta, para el panel de club.
 *
 * Antes esto iba hardcodeado en vacío, así que adentro del club `useFeatures()`
 * resolvía solo desde `PLAN_FEATURES.club` y los overrides individuales
 * (`trainers.features`) no llegaban nunca. Por eso las features de club en
 * testing se gateaban con chequeos sueltos de `is_superadmin` en cada
 * componente. Con esto se pueden gatear por cuenta, que es la regla nueva.
 *
 * El `plan` sigue siendo "club" a propósito: acá manda el plan del workspace,
 * no el plan personal del coach que entró.
 */
type TrainerOverrides = {
  isSuperadmin: boolean
  features:     Partial<FeatureFlags>
  avatarUrl:    string | null
}

const NO_OVERRIDES: TrainerOverrides = { isSuperadmin: false, features: {}, avatarUrl: null }

export default function ClubPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, session, ready } = useClubSession()
  const router   = useRouter()
  const pathname = usePathname()

  const [overrides, setOverrides] = useState<TrainerOverrides | null>(null)

  useEffect(() => {
    if (ready && !session?.user) {
      router.replace(`/club/acceder?next=${encodeURIComponent(pathname)}`)
    }
  }, [ready, session, router, pathname])

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    void (async () => {
      try {
        // Un miembro del cuerpo técnico puede no tener fila en `trainers`; en ese
        // caso no hay overrides y el panel resuelve por el plan del club, como antes.
        const { data } = await supabase
          .from('trainers')
          .select('is_superadmin, features, avatar_url')
          .eq('id', userId)
          .maybeSingle()

        if (cancelled) return

        const row = data as {
          is_superadmin?: boolean
          features?:      Partial<FeatureFlags> | null
          avatar_url?:    string | null
        } | null

        setOverrides({
          isSuperadmin: row?.is_superadmin ?? false,
          features:     row?.features ?? {},
          avatarUrl:    row?.avatar_url ?? null,
        })
      } catch {
        // El panel nunca se queda colgado por esto: sin overrides funciona igual
        // que antes, resolviendo por el plan del club.
        if (!cancelled) setOverrides(NO_OVERRIDES)
      }
    })()

    return () => { cancelled = true }
  }, [supabase, userId])

  // Se espera a los overrides para que una feature gateada por cuenta no
  // aparezca y desaparezca en el primer render.
  if (!ready || !session?.user || !overrides) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={CLUB_BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
      </div>
    )
  }

  return (
    <ClubCtxProvider supabase={supabase} session={session}>
      <CoachProvider
        trainerId={session.user.id}
        email={session.user.email ?? ''}
        name={
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : typeof session.user.user_metadata?.name === 'string'
              ? session.user.user_metadata.name
              : session.user.email?.split('@')[0] ?? 'Coach'
        }
        plan="club"
        is_superadmin={overrides.isSuperadmin}
        dbFeatures={overrides.features}
        orgId={null}
        orgFeatures={{}}
        avatarUrl={overrides.avatarUrl}
        athleteToken={null}
      >
        <ClubShell supabase={supabase} session={session}>
          {children}
        </ClubShell>
        <Toaster position="top-center" richColors />
      </CoachProvider>
    </ClubCtxProvider>
  )
}
