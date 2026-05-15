'use client'

import Link from 'next/link'
import { use, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ClipboardList, History, Home, MessageCircle, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { createBrowserSupabase } from '@/lib/supabase/browser'

const FONT: React.CSSProperties = { fontFamily: "'Satoshi', system-ui, sans-serif" }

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

  const [unread, setUnread] = useState(0)
  const supabase = useRef(createBrowserSupabase()).current
  const clientIdRef = useRef<string | null>(null)
  const channelRef  = useRef<ReturnType<typeof supabase.channel> | null>(null)

  // ── Cargar client_id + unread count + realtime ────────────────────────────

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Obtener client_id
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

      // Contar mensajes no leídos del coach
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId)
        .eq('direction', 'outbound')
        .neq('channel', 'note')
        .is('read_at', null)

      setUnread(count ?? 0)

      // Realtime: nuevo mensaje del coach → incrementar badge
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
  }, [token, supabase])

  // ── Reset badge cuando el alumno abre el chat ─────────────────────────────

  useEffect(() => {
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
  }, [pathname, supabase])

  // ── Nav items ─────────────────────────────────────────────────────────────

  const NAV = [
    {
      href: `/c/${token}`,
      label: 'Inicio',
      icon: Home,
      match: (p: string) => p === `/c/${token}` || p === `/c/${token}/`,
      badge: 0,
    },
    {
      href: `/c/${token}/rutina`,
      label: 'Mi plan',
      icon: ClipboardList,
      match: (p: string) => p.startsWith(`/c/${token}/rutina`),
      badge: 0,
    },
    {
      href: `/c/${token}/mensajes`,
      label: 'Mensajes',
      icon: MessageCircle,
      match: (p: string) => p.startsWith(`/c/${token}/mensajes`),
      badge: unread,
    },
    {
      href: `/c/${token}/historial`,
      label: 'Historial',
      icon: History,
      match: (p: string) => p.startsWith(`/c/${token}/historial`),
      badge: 0,
    },
    {
      href: `/c/${token}/perfil`,
      label: 'Perfil',
      icon: UserRound,
      match: (p: string) => p.startsWith(`/c/${token}/perfil`),
      badge: 0,
    },
  ]

  return (
    <div className="relative min-h-screen" style={{ background: '#fafaf8', ...FONT }}>
      <div className={cn('mx-auto min-h-screen w-full max-w-[430px]', !hiddenNav && 'pb-20')}>
        {children}
      </div>

      {!hiddenNav && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#edece7] bg-white"
          style={{ height: 64 }}
          aria-label="Navegación"
        >
          <ul className="mx-auto flex h-full max-w-[430px] items-stretch justify-around px-1">
            {NAV.map(({ href, label, icon: Icon, match, badge }) => {
              const active = match(pathname)
              return (
                <li key={href} className="flex flex-1">
                  <Link
                    href={href}
                    className={cn(
                      'relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors',
                      active ? 'text-[#2a6b4a]' : 'text-[#8f8e8b]',
                    )}
                  >
                    <div className="relative">
                      <Icon
                        className="size-[22px] shrink-0"
                        strokeWidth={active ? 2.25 : 1.75}
                        aria-hidden
                      />
                      {badge > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-[#ef4444] text-[9px] font-black text-white">
                          {badge > 9 ? '9+' : badge}
                        </span>
                      )}
                    </div>
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </div>
  )
}
