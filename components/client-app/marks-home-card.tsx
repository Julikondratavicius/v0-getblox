'use client'

/**
 * "Marcas del plantel" — gancho en la Home del jugador.
 * Solo se renderiza para jugadores de club. Muestra un acceso al ranking y, si
 * hay marcas de compañeros esperando, un badge para engancharlo a validar.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { IconTrophy as Trophy, IconChevronRight as ChevronRight } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

export function MarksHomeCard({ token }: { token: string }) {
  const [isClubPlayer, setIsClubPlayer] = useState<boolean | null>(null)
  const [toValidate, setToValidate] = useState(0)

  useEffect(() => {
    const supabase = createBrowserSupabase()
    void supabase.rpc('player_has_club', { p_token: token }).then(({ data }) => {
      const ok = data === true
      setIsClubPlayer(ok)
      if (ok) {
        void supabase.rpc('get_marks_to_validate', { p_token: token }).then(({ data: rows }) => {
          setToValidate(Array.isArray(rows) ? rows.length : 0)
        })
      }
    })
  }, [token])

  if (!isClubPlayer) return null

  return (
    <Link
      href={`/c/${token}/marcas`}
      className="group flex items-center gap-3 overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-4 transition-transform active:scale-[0.98]"
    >
      <div
        className="flex size-11 shrink-0 items-center justify-center rounded-xl"
        style={{ background: '#f5d76e22' }}
      >
        <Trophy className="size-5 text-[#c79a1e]" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-black text-(color:--app-text)">Marcas del plantel</p>
        <p className="mt-0.5 text-[12px] text-(color:--app-text-muted)">
          {toValidate > 0
            ? `${toValidate} marca${toValidate > 1 ? 's' : ''} de compañeros para validar`
            : 'Cargá tus PR y competí en el ranking'}
        </p>
      </div>

      {toValidate > 0 && (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#ef4444] text-[11px] font-black text-white">
          {toValidate > 9 ? '9+' : toValidate}
        </span>
      )}
      <ChevronRight className="size-5 shrink-0 text-(color:--app-text-faint)" />
    </Link>
  )
}
