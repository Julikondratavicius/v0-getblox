'use client'

import * as React from 'react'
import { Send, MessageCircle, ArrowLeft, Dumbbell } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type MessageRow = {
  id: string
  client_id: string
  direction: 'outbound' | 'inbound'
  body: string
  channel: 'whatsapp' | 'note' | 'app'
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
    const dateKey = new Date(msg.sent_at).toISOString().slice(0, 10)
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

  const [chatData, setChatData]     = React.useState<ChatData | null>(null)
  const [loading, setLoading]       = React.useState(true)
  const [messages, setMessages]     = React.useState<MessageRow[]>([])
  const [draft, setDraft]           = React.useState('')
  const [sending, setSending]       = React.useState(false)

  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const textareaRef    = React.useRef<HTMLTextAreaElement>(null)
  const realtimeRef    = React.useRef<ReturnType<typeof supabase.channel> | null>(null)

  // ── Inicializar: auth → client → datos del coach ──────────────────────────

  React.useEffect(() => {
    async function init() {
      setLoading(true)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }

      // Buscar cliente por user_id primero, luego por token
      let clientRow: { id: string; name: string; trainer_id: string } | null = null
      const { data: byUser } = await supabase
        .from('clients')
        .select('id, name, trainer_id')
        .eq('user_id', user.id)
        .maybeSingle()

      if (byUser) {
        clientRow = byUser as { id: string; name: string; trainer_id: string }
      } else {
        // get_client_by_token ahora devuelve trainer_id (migration 20260515200000)
        const { data: rows } = await supabase.rpc('get_client_by_token', { p_token: token })
        const row = Array.isArray(rows) ? (rows[0] ?? null) : rows
        if (row && row.trainer_id) {
          clientRow = { id: row.id as string, name: row.name as string, trainer_id: row.trainer_id as string }
        } else if (row) {
          // Fallback: obtener trainer_id con una query directa si el RPC lo omitió
          const { data: fullRow } = await supabase
            .from('clients')
            .select('id, name, trainer_id')
            .eq('id', row.id as string)
            .maybeSingle()
          if (fullRow) clientRow = fullRow as { id: string; name: string; trainer_id: string }
        }
      }

      if (!clientRow) { setLoading(false); return }

      // Vincular user_id si todavía es null (necesario para RLS de INSERT en messages)
      if (!byUser) {
        await supabase.rpc('claim_client_by_token', { p_token: token })
      }

      // Nombre del coach
      let coachName = 'Tu entrenador'
      const { data: trainerRow } = await supabase
        .from('trainers')
        .select('name')
        .eq('id', clientRow.trainer_id)
        .maybeSingle()
      if (trainerRow?.name) coachName = (trainerRow as { name: string }).name.split(' ')[0] ?? coachName

      setChatData({
        clientId:  clientRow.id,
        trainerId: clientRow.trainer_id,
        clientName: clientRow.name,
        coachName,
      })

      // Mensajes (excluir notas internas)
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('client_id', clientRow.id)
        .neq('channel', 'note')
        .order('sent_at', { ascending: true })
        .limit(200)

      setMessages((msgs ?? []) as MessageRow[])

      // Marcar mensajes del coach como leídos
      void supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('client_id', clientRow.id)
        .eq('direction', 'outbound')
        .is('read_at', null)

      setLoading(false)

      // Realtime
      if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current)
      const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const channel = supabase
        .channel(`student_chat:${clientRow.id}:${nonce}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `client_id=eq.${clientRow.id}`,
        }, (payload) => {
          const msg = payload.new as MessageRow
          if (msg.channel === 'note') return
          setMessages((prev) => prev.some(m => m.id === msg.id) ? prev : [...prev, msg])
          // Marcar como leído si es del coach
          if (msg.direction === 'outbound') {
            void supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('id', msg.id)
          }
        })
        .subscribe()
      realtimeRef.current = channel
    }

    void init()
    return () => { if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current) }
  }, [token, supabase])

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
      .from('messages')
      .insert({
        trainer_id: chatData.trainerId,
        client_id:  chatData.clientId,
        direction:  'inbound',
        body,
        channel:    'app',
      })
      .select()
      .single()

    setSending(false)
    if (error || !data) {
      setDraft(body) // restore draft on error
      return
    }
    setMessages(prev => [...prev, data as MessageRow])
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void handleSend()
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const font: React.CSSProperties = { fontFamily: "'Satoshi', system-ui, sans-serif" }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center" style={font}>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (!chatData) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center" style={font}>
        <MessageCircle className="size-10 text-[#c1c0bb]" strokeWidth={1.5} />
        <p className="mt-3 text-[15px] font-bold text-[#302f2b]">No podemos cargar el chat</p>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">Iniciá sesión para ver tus mensajes.</p>
      </div>
    )
  }

  const grouped = groupByDate(messages)

  return (
    <div className="flex h-full flex-col" style={font}>

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ background: 'linear-gradient(135deg, #0f2318 0%, #1a3829 100%)' }}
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
      <div className="flex-1 overflow-y-auto bg-[#fafaf8] p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <div
              className="flex size-16 items-center justify-center rounded-2xl shadow-sm"
              style={{ background: 'linear-gradient(135deg, #f0f9f4, #dcf5e8)' }}
            >
              <MessageCircle className="size-8 text-[#2a6b4a]" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[16px] font-bold text-[#302f2b]">
                Empezá a chatear con {chatData.coachName}
              </p>
              <p className="mt-1 text-[13px] text-[#8f8e8b]">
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
                  <div className="h-px flex-1 bg-[#edece7]" />
                  <span className="text-[11px] font-semibold text-[#c1c0bb]">
                    {formatMsgDate(group.items[0]!.sent_at)}
                  </span>
                  <div className="h-px flex-1 bg-[#edece7]" />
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
                          <p className="mb-0.5 ml-1 text-[11px] font-semibold text-[#8f8e8b]">
                            {chatData.coachName}
                          </p>
                        )}
                        <div
                          className={[
                            'rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed',
                            isFromCoach
                              ? 'rounded-tl-md bg-white text-[#302f2b] shadow-sm'
                              : 'rounded-br-md text-white',
                          ].join(' ')}
                          style={!isFromCoach ? { background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' } : {}}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                          <p className={[
                            'mt-1 text-right text-[10px]',
                            isFromCoach ? 'text-[#c1c0bb]' : 'text-white/60'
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
      <div className="border-t border-[#f0efea] bg-white px-4 pb-safe pt-3">
        <div className="flex items-end gap-2">
          <div className="flex flex-1 items-end gap-2 rounded-2xl border border-[#edece7] bg-[#fafaf8] px-4 py-2.5 focus-within:border-[#2a6b4a] transition-colors">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribile a tu coach…"
              rows={1}
              className="flex-1 resize-none bg-transparent text-[14px] text-[#302f2b] placeholder:text-[#c1c0bb] outline-none"
              style={{ minHeight: '24px', maxHeight: '120px' }}
            />
          </div>
          <button
            type="button"
            onClick={handleSend}
            disabled={!draft.trim() || sending}
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-white transition-all disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
          >
            {sending ? (
              <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Send className="size-4" />
            )}
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-[#c1c0bb]">
          ⌘↵ para enviar · Tu coach lo verá en BLOX
        </p>
      </div>
    </div>
  )
}
