'use client'

/**
 * /club — selector de club. Si el usuario tiene exactamente uno, redirige
 * directo al plantel. Si tiene más de uno, muestra la lista para elegir.
 */

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useClubCtx } from '@/components/club/club-session-context'
import { Users } from 'lucide-react'

type Club = {
  club_id: string
  club_name: string
  club_slug: string
  sport: string[]
  wm_role: string
  joined_at: string
}

export default function ClubEntryPage() {
  const { supabase } = useClubCtx()
  const router = useRouter()
  const [clubs, setClubs] = useState<Club[] | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.rpc('get_my_clubs')
    const list = (data as Club[] | null) ?? []
    setClubs(list)
    if (list.length === 1) {
      router.replace(`/club/${list[0].club_slug}/dashboard`)
    }
  }, [supabase, router])

  useEffect(() => { void load() }, [load])

  if (clubs === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (clubs.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
          <Users className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-[17px] font-bold text-[#302f2b]">Todavía no tenés acceso a ningún club</p>
          <p className="mt-1 text-[14px] text-[#8f8e8b]">Cuando te inviten como parte del cuerpo técnico, el club va a aparecer acá.</p>
        </div>
      </div>
    )
  }

  // Multiple clubs — show picker
  return (
    <div className="p-5 md:p-6">
      <div className="mb-6">
        <h1 className="text-[22px] font-black text-[#302f2b]">Tus clubes</h1>
        <p className="mt-0.5 text-[13px] text-[#9ca3af]">Seleccioná el club con el que querés trabajar</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {clubs.map((c) => (
          <button
            key={c.club_id}
            onClick={() => router.push(`/club/${c.club_slug}/dashboard`)}
            className="flex items-center gap-4 rounded-2xl border border-[#edece7] bg-white px-5 py-4 text-left transition-all hover:border-[#c8ecd8] hover:shadow-md"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[18px] font-black text-[#2a6b4a]">
              {c.club_name[0]?.toUpperCase() ?? '?'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-black text-[#302f2b]">{c.club_name}</p>
              <p className="mt-0.5 text-[12px] text-[#8f8e8b]">
                {c.sport.join(' · ')} · {c.wm_role}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
