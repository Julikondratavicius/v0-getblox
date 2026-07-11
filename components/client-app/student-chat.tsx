'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IconSend as Send, IconMessageCircle as MessageCircle, IconBarbell as Dumbbell } from '@tabler/icons-react'
import { toast } from 'sonner'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { localDateKey } from '@/lib/timezone'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type MessageRow = {
  id: string
  client_id: string
  trainer_id: string
  direction: string
  body: string
  channel: string
  sent_at: string
  read_at: string | null
}

type ChatData = {
  clientId: string
  trainerId: string
  clientName: string
  coachName: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}

function formatMsgDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
}

function groupByDate(messages: MessageRow[]): { date: string; items: MessageRow[] }[] {
  const groups: { date: string; items: MessageRow[] }[] = []
  for (const msg of messages) {
    const dateKey = localDateKey(msg.sent_at)
    const last = groups[groups.length - 1]
    if (last && last.date === dateKey) last.items.push(msg)
    else groups.push({ date: dateKey, items: [msg] })
  }
  return groups
}

function coachInitials(name: string): string {
  return name.split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?'
}

// ── Componente ────────────────────────────────────────────────────────────────

export function StudentChat({ token }: { token: string }) {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const router = useRouter()

  const [chatData, setChatData]     = React.useState<ChatData | null>(null)
  const [loading, setLoading]       = React.useState(true)
  const [authReady, setAuthReady]   = React.useState(false)
  const [isAuthed, setIsAuthed]     = React.useState(false)
  const [messages, setMessages]     = React.useState<MessageRow[]>([])
  const [draft, setDraft]           = React.useState('')
  const [sending, setSending]       = React.useState(false)

  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const textareaRef    = React.useRef<HTMLTextAreaElement>(null)
  const realtimeRef    = React.useRef<ReturnType<typeof supabase.channel> | null>(null)

  // ── Comprobar auth primero ─────────────────────────────────────────────────

  React.useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthed(!!session)
      setAuthReady(true)
    })
  }, [supabase])

  // ── Cargar chat vía RPCs SECURITY DEFINER (funcionan con o sin auth) ──────

  React.useEffect(() => {
    if (!authReady) return

    async function init() {
      setLoading(true)

      // ── 1. Obtener mensajes por token ───────────────────────────────────
      const { data: msgs, error: msgsErr } = await supabase
        .rpc('get_messages_for_token', { p_token: token })

      if (msgsErr) {
        // RPC no existe aún (migración no aplicada) → tabla directa como fallback
        const { data: fallbackMsgs } = await supabase
          .from('messages')
          .select('*')
          .eq('client_id', token) // fallback vacío — client_id no es el token
          .limit(0)
        setMessages(fallbackMsgs as MessageRow[] ?? [])
      } else {
        setMessages((msgs ?? []) as MessageRow[])
      }

      // ── 2. Datos del chat (cliente + coach) ────────────────────────────
      const { data: clientRows } = await supabase.rpc('get_client_by_token', { p_token: token })
      const clientRow = Array.isArray(clientRows) ? (clientRows[0] ?? null) : clientRows

      if (!clientRow) { setLoading(false); return }

      const clientId  = clientRow.id  as string
      const trainerId = clientRow.trainer_id as string | null

      // ── 3. Nombre del coach ─────────────────────────────────────────────
      let coachName = 'Tu entrenador'
      if (trainerId) {
        // Por RPC (solo nombre/avatar, seguro bajo RLS). Fallback al query directo
        // si el RPC aún no está desplegado.
        const { data: info, error: rpcErr } = await supabase.rpc('get_coach_public_info', { p_trainer_id: trainerId })
        const rpcMissing = !!rpcErr && /get_coach_public_info|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')
        let name: string | null = null
        if (rpcMissing) {
          const { data: trainerRow } = await supabase
            .from('trainers').select('name').eq('id', trainerId).maybeSingle()
          name = (trainerRow as { name?: string } | null)?.name ?? null
        } else {
          name = (info as { name?: string } | null)?.name ?? null
        }
        if (name) coachName = name.split(' ')[0] ?? coachName
      }

      setChatData({
        clientId,
        trainerId: trainerId ?? '',
        clientName: clientRow.name as string,
        coachName,
      })

      // ── 4. Marcar mensajes del coach como leídos ────────────────────────
      void supabase.rpc('mark_messages_read_for_token', { p_token: token })

      setLoading(false)

      // ── 5. Realtime (solo si autenticado, progressive enhancement) ──────
      if (isAuthed) {
        if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current)
        const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`
        const channel = supabase
          .channel(`student_chat:${clientId}:${nonce}`)
          .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `client_id=eq.${clientId}`,
          }, (payload) => {
            const msg = payload.new as MessageRow
            if (msg.channel === 'note') return
            setMessages((prev) => prev.some(m => m.id === msg.id) ? prev : [...prev, msg])
            if (msg.direction === 'outbound') {
              void supabase.rpc('mark_messages_read_for_token', { p_token: token })
            }
          })
          .subscribe()
        realtimeRef.current = channel
      }
    }

    void init()
    return () => { if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current) }
  }, [token, supabase, authReady, isAuthed])

  // Auto-scroll
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [draft])

  // ── Enviar mensaje ─────────────────────────────────────────────────────────

  async function handleSend() {
    if (!chatData || !draft.trim() || sending) return
    const body = draft.trim()
    setSending(true)
    setDraft('')

    const { data, error } = await supabase
      .rpc('send_message_for_token', { p_token: token, p_body: body })

    setSending(false)

    if (error || !data) {
      setDraft(body) // restore draft
      toast.error('No se pudo enviar el mensaje. Intentá de nuevo.')
      return
    }

    const rows = Array.isArray(data) ? data : [data]
    const newMsg = rows[0] as MessageRow | undefined
    if (newMsg) {
      setMessages(prev => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg])

      // Aviso push al coach (best-effort, no bloquea el envío).
      void fetch('/api/push/notify-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_id: newMsg.id, client_token: token }),
      }).catch(() => { /* el push es best-effort */ })
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void handleSend()
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const font: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

  if (!authReady || loading) {
    return (
      <div className="flex h-full items-center justify-center" style={font}>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  // No autenticado → redirigir al home (donde está la pantalla de login)
  if (!isAuthed) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center" style={font}>
        <MessageCircle className="size-10 text-(color:--app-text-faint)" strokeWidth={1.5} />
        <div>
          <p className="text-[15px] font-bold text-(color:--app-text)">Necesitás iniciar sesión</p>
          <p className="mt-1 text-[13px] text-(color:--app-text-muted)">Para acceder al chat tenés que estar identificado.</p>
        </div>
        <button
          type="button"
          onClick={() => router.push(`/c/${token}`)}
          className="rounded-xl px-6 py-2.5 text-[14px] font-bold text-(color:--app-btn-fg) transition-opacity active:opacity-90"
          style={{ background: 'var(--app-btn)' }}
        >
          Ir al inicio →
        </button>
      </div>
    )
  }

  if (!chatData) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center" style={font}>
        <MessageCircle className="size-10 text-(color:--app-text-faint)" strokeWidth={1.5} />
        <p className="mt-3 text-[15px] font-bold text-(color:--app-text)">No podemos cargar el chat</p>
        <p className="mt-1 text-[13px] text-(color:--app-text-muted)">Revisá tu conexión e intentá de nuevo.</p>
      </div>
    )
  }

  const grouped = groupByDate(messages)

  return (
    <div className="flex h-full flex-col" style={font}>

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ background: '#1a3829' }}
      >
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
          style={{ background: 'rgba(114,224,160,0.2)', color: '#72e0a0' }}
        >
          {coachInitials(chatData.coachName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-white">{chatData.coachName}</p>
          <div className="flex items-center gap-1">
            <span className="inline-block size-1.5 rounded-full bg-[#72e0a0]" />
            <p className="text-[11px] text-white/60">Tu entrenador personal</p>
          </div>
        </div>
        <Dumbbell className="size-5 text-white/30" strokeWidth={1.5} />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-(--app-bg) p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <div
              className="flex size-16 items-center justify-center rounded-lg shadow-sm"
              style={{ background: 'var(--app-accent-soft)' }}
            >
              <MessageCircle className="size-8 text-(color:--app-accent-fg)" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[16px] font-bold text-(color:--app-text)">
                Empezá a chatear con {chatData.coachName}
              </p>
              <p className="mt-1 text-[13px] text-(color:--app-text-muted)">
                Preguntá sobre tu rutina, contá cómo te sentiste, o lo que necesites.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {grouped.map((group) => (
              <div key={group.date}>
                {/* Date separator */}
                <div className="flex items-center gap-3 py-3">
                  <div className="h-px flex-1 bg-(--app-border)" />
                  <span className="text-[11px] font-semibold text-(color:--app-text-faint)">
                    {formatMsgDate(group.items[0]!.sent_at)}
                  </span>
                  <div className="h-px flex-1 bg-(--app-border)" />
                </div>

                {group.items.map((msg, i) => {
                  const isFromCoach = msg.direction === 'outbound'
                  const prevMsg = group.items[i - 1]
                  const showSenderLabel = isFromCoach && (!prevMsg || prevMsg.direction !== 'outbound')

                  return (
                    <div
                      key={msg.id}
                      className={['flex', isFromCoach ? 'justify-start' : 'justify-end'].join(' ')}
                    >
                      <div className={['max-w-[80%]', i > 0 ? 'mt-0.5' : 'mt-2'].join(' ')}>
                        {showSenderLabel && (
                          <p className="mb-0.5 ml-1 text-[11px] font-semibold text-(color:--app-text-muted)">
                            {chatData.coachName}
                          </p>
                        )}
                        <div
                          className={[
                            'rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed',
                            isFromCoach
                              ? 'rounded-tl-md bg-(--app-surface) text-(color:--app-text) shadow-sm'
                              : 'rounded-br-md text-white',
                          ].join(' ')}
                          style={!isFromCoach ? { background: '#1a3829' } : {}}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          <p className={[
                            'mt-1 text-right text-[10px]',
                            isFromCoach ? 'text-(color:--app-text-faint)' : 'text-white/60'
                          ].join(' ')}>
                            {formatMsgTime(msg.sent_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Compose */}
      <div className="border-t border-(color:--app-border-2) bg-(--app-surface) px-4 pb-safe pt-3">
        <div className="flex items-end gap-2">
          <div className="flex flex-1 items-end gap-2 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 py-2.5 focus-within:border-(color:--app-accent) transition-colors">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribile a tu coach…"
              rows={1}
              className="flex-1 resize-none bg-transparent text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) outline-none"
              style={{ minHeight: '24px', maxHeight: '120px' }}
            />
          </div>
          <button
            type="button"
            onClick={handleSend}
            disabled={!draft.trim() || sending}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-(color:--app-btn-fg) transition-all disabled:opacity-40"
            style={{ background: 'var(--app-btn)' }}
          >
            {sending ? (
              <div className="size-4 animate-spin rounded-full border-2 border-(color:--app-btn-fg) border-t-transparent" />
            ) : (
              <Send className="size-4" />
            )}
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-(color:--app-text-faint)">
          ⌘↵ para enviar · Tu coach lo verá en BLOX
        </p>
      </div>
    </div>
  )
}
