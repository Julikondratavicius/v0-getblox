'use client'

import Link from 'next/link'
import { use, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { IconCalendarMonth as CalendarDays, IconClipboardList as ClipboardList, IconBarbell as Dumbbell, IconHome as Home, IconMessageCircle as MessageCircle, IconUser as UserRound } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useFeatures } from '@/hooks/useFeatures'
import { PersonalDataGate } from './personal-data-gate'

const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

export function ClientAppShell({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  const { token } = use(params)
  const pathname = usePathname()
  const hiddenNav = pathname.includes('/sesion')
  const features = useFeatures()

  const [unread, setUnread] = useState(0)
  const [isClubPlayer, setIsClubPlayer] = useState(false)
  const supabase = useRef(createBrowserSupabase()).current
  const clientIdRef = useRef<string | null>(null)
  const channelRef  = useRef<ReturnType<typeof supabase.channel> | null>(null)

  // ── ¿Es jugador de un club? → habilita el tab Agenda ──────────────────────
  useEffect(() => {
    void supabase
      .rpc('player_has_club', { p_token: token })
      .then(({ data }) => setIsClubPlayer(data === true))
  }, [token, supabase])

  // ── Cargar client_id + unread count + realtime ────────────────────────────

  useEffect(() => {
    if (!features.mensajes) return

    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let clientId: string | null = null
      const { data: byUser } = await supabase
        .from('clients')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle()

      if (byUser) {
        clientId = (byUser as { id: string }).id
      } else {
        const { data: rows } = await supabase.rpc('get_client_by_token', { p_token: token })
        const row = Array.isArray(rows) ? (rows[0] ?? null) : rows
        if (row) clientId = (row as { id: string }).id
      }

      if (!clientId) return
      clientIdRef.current = clientId

      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId)
        .eq('direction', 'outbound')
        .neq('channel', 'note')
        .is('read_at', null)

      setUnread(count ?? 0)

      if (channelRef.current) void supabase.removeChannel(channelRef.current)
      const ch = supabase
        .channel(`shell_msgs:${clientId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `client_id=eq.${clientId}`,
        }, (payload) => {
          const msg = payload.new as { direction: string; channel: string }
          if (msg.direction === 'outbound' && msg.channel !== 'note') {
            setUnread((n) => n + 1)
          }
        })
        .subscribe()
      channelRef.current = ch
    }

    void init()
    return () => { if (channelRef.current) void supabase.removeChannel(channelRef.current) }
  }, [token, supabase, features.mensajes])

  // ── Reset badge cuando el alumno abre el chat ─────────────────────────────

  useEffect(() => {
    if (!features.mensajes) return
    if (!pathname.includes('/mensajes')) return
    setUnread(0)
    const cid = clientIdRef.current
    if (!cid) return
    void supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('client_id', cid)
      .eq('direction', 'outbound')
      .is('read_at', null)
  }, [pathname, supabase, features.mensajes])

  // ── Nav items ─────────────────────────────────────────────────────────────

  // Bottom nav: máximo 5 ítems (heurística mobile). Inicio, Mi plan y Perfil
  // son fijos. Agenda aparece solo para jugadores de club. Si con Mensajes +
  // Agenda se pasarían de 5, se prioriza Agenda (uso diario) sobre Historial,
  // que queda accesible desde Inicio/Perfil.
  const inicio = {
    href: `/c/${token}`,
    label: 'Inicio',
    icon: Home,
    match: (p: string) => p === `/c/${token}` || p === `/c/${token}/`,
    badge: 0,
  }
  const miPlan = {
    href: `/c/${token}/rutina`,
    label: 'Mi plan',
    icon: ClipboardList,
    match: (p: string) => p.startsWith(`/c/${token}/rutina`),
    badge: 0,
  }
  const agenda = {
    href: `/c/${token}/agenda`,
    label: 'Agenda',
    icon: CalendarDays,
    match: (p: string) => p.startsWith(`/c/${token}/agenda`),
    badge: 0,
  }
  const mensajes = {
    href: `/c/${token}/mensajes`,
    label: 'Mensajes',
    icon: MessageCircle,
    match: (p: string) => p.startsWith(`/c/${token}/mensajes`),
    badge: unread,
  }
  const historial = {
    href: `/c/${token}/historial`,
    label: 'Sesiones',
    icon: Dumbbell,
    match: (p: string) => p.startsWith(`/c/${token}/historial`),
    badge: 0,
  }
  const perfil = {
    href: `/c/${token}/perfil`,
    label: 'Perfil',
    icon: UserRound,
    match: (p: string) => p.startsWith(`/c/${token}/perfil`),
    badge: 0,
  }

  const middle = [
    miPlan,
    ...(isClubPlayer ? [agenda] : []),
    ...(features.mensajes ? [mensajes] : []),
    historial,
  ]
  // Inicio + middle + Perfil; recortar middle para no superar 5 en total.
  const trimmedMiddle = middle.slice(0, 3)
  const NAV = [inicio, ...trimmedMiddle, perfil]

  return (
    <div
      className="relative min-h-screen"
      style={{ background: 'var(--app-bg)', ...FONT }}
    >
      {/* Modal de datos personales (teléfono/documento) para quien le falten. */}
      <PersonalDataGate token={token} />

      {/* Contenido con padding inferior para el nav flotante */}
      <div className={cn(
        'mx-auto min-h-screen w-full max-w-[430px]',
        !hiddenNav && 'pb-[88px]',
      )}>
        {children}
      </div>

      {/* ── Nav flotante ─────────────────────────────────────────────────── */}
      {!hiddenNav && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 px-3"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
          aria-label="Navegación"
        >
          <div className="mx-auto max-w-[430px]">
            <div
              className="overflow-hidden rounded-lg border"
              style={{
                background: 'var(--app-nav-bg)',
                borderColor: 'var(--app-nav-border)',
                backdropFilter: 'blur(20px) saturate(1.8)',
                WebkitBackdropFilter: 'blur(20px) saturate(1.8)',
                boxShadow: 'none',
              }}
            >
              <ul className="flex h-[58px] items-stretch">
                {NAV.map(({ href, label, icon: Icon, match, badge }) => {
                  const active = match(pathname)
                  return (
                    <li key={href} className="flex flex-1">
                      <Link
                        href={href}
                        className="relative flex flex-1 flex-col items-center justify-center gap-1 transition-transform duration-100 active:scale-90"
                        aria-current={active ? 'page' : undefined}
                      >
                        {/* Active pill bg */}
                        {active && (
                          <div
                            className="absolute inset-x-1.5 inset-y-1.5 rounded-xl"
                            style={{ background: 'var(--app-accent-soft)' }}
                          />
                        )}

                        <div className="relative z-10 flex flex-col items-center gap-1">
                          <div className="relative">
                            <Icon
                              className={cn(
                                'size-[21px] transition-[color,stroke-width] duration-200',
                                active ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)',
                              )}
                              strokeWidth={active ? 2.4 : 1.7}
                            />
                            {badge > 0 && (
                              <span className="absolute -right-1.5 -top-1.5 flex size-[15px] items-center justify-center rounded-full bg-[#ef4444] text-[8px] font-black text-white">
                                {badge > 9 ? '9+' : badge}
                              </span>
                            )}
                          </div>
                          <span
                            className={cn(
                              'text-[9.5px] font-bold tracking-tight transition-colors duration-200',
                              active ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)',
                            )}
                          >
                            {label}
                          </span>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </nav>
      )}
    </div>
  )
}
