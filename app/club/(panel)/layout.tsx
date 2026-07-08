'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useClubSession, ClubCtxProvider } from '@/components/club/club-session-context'
import { ClubShell } from '@/components/club/club-shell'
import { CLUB_BG } from '@/components/club/brand'
import { CoachProvider } from '@/components/blox-admin/coach-context'
import { Toaster } from '@/components/ui/sonner'
import '@/app/blox/admin/blox-admin.css'

export default function ClubPanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, session, ready } = useClubSession()
  const router   = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (ready && !session?.user) {
      router.replace(`/club/acceder?next=${encodeURIComponent(pathname)}`)
    }
  }, [ready, session, router, pathname])

  if (!ready || !session?.user) {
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
        is_superadmin={false}
        dbFeatures={{}}
        orgId={null}
        orgFeatures={{}}
        avatarUrl={null}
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
