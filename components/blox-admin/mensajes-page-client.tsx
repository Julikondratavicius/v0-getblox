'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { IconMessageCircle as MessageCircle, IconSearch as Search, IconSend as Send, IconNote as StickyNote, IconChevronLeft as ChevronLeft, IconPhone as Phone, IconExternalLink as ExternalLink, IconBolt as Zap, IconAlertCircle as AlertCircle, IconPlus as Plus, IconX as X } from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import { localDateKey } from '@/lib/timezone'
import { clientAppUrl } from '@/lib/client-app-origin'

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

type ClientEntry = ClientRow & {
  lastMsg?: MessageRow
  unreadCount?: number
}

// ── Templates ─────────────────────────────────────────────────────────────────

const TEMPLATES = [
  { id: 'post_workout',   label: '¿Cómo te fue?',         body: '¡Hola {nombre}! ¿Cómo te fue hoy con el entrenamiento? 💪' },
  { id: 'reminder',       label: 'Recordatorio',           body: 'Hola {nombre}, te recuerdo que mañana entrenamos. ¿Confirmás asistencia?' },
  { id: 'motivation',     label: 'Motivación',             body: '¡Hola {nombre}! Seguís sumando esta semana. Muy buen trabajo 🔥' },
  { id: 'routine_ready',  label: 'Rutina lista',           body: 'Hola {nombre}, ya actualicé tu rutina. La podés ver en la app 💪' },
  { id: 'payment',        label: 'Recordatorio de pago',  body: 'Hola {nombre}! Te recuerdo que el pago del mes está pendiente. ¡Gracias! 🙏' },
  { id: 'check_in',       label: 'Check-in semanal',      body: 'Hola {nombre}, ¿cómo venís esta semana? Contame si sentís algo raro o querés ajustar algo en la rutina.' },
  { id: 'absence',        label: 'Ausencia detectada',    body: 'Hola {nombre}, te extrañamos hoy en el entrenamiento 👀 ¿Estás bien? Avisame si necesitás reprogramar.' },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
  if (diffDays === 0) return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  if (diffDays === 1) return 'Ayer'
  if (diffDays < 7) return d.toLocaleDateString('es-AR', { weekday: 'short' })
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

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

// Agrupa mensajes por fecha para mostrar separadores
function groupByDate(messages: MessageRow[]): { date: string; items: MessageRow[] }[] {
  const groups: { date: string; items: MessageRow[] }[] = []
  for (const msg of messages) {
    const dateKey = localDateKey(msg.sent_at)
    const last = groups[groups.length - 1]
    if (last && last.date === dateKey) {
      last.items.push(msg)
    } else {
      groups.push({ date: dateKey, items: [msg] })
    }
  }
  return groups
}

// ── Avatar ────────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  { bg: '#f0f9f4', text: '#2a6b4a' },
  { bg: '#eff6ff', text: '#2563eb' },
  { bg: '#fdf4ff', text: '#9333ea' },
  { bg: '#fff7ed', text: '#ea580c' },
  { bg: '#fef2f2', text: '#dc2626' },
  { bg: '#fdf2f8', text: '#db2777' },
]

function avatarColor(name: string) {
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx]!
}

// ── Componente principal ───────────────────────────────────────────────────────

export function MensajesPageClient() {
  const { supabase, trainerId } = useCoach()

  const [clients, setClients]           = React.useState<ClientEntry[]>([])
  const [loadingClients, setLoadingClients] = React.useState(true)
  const [selectedId, setSelectedId]     = React.useState<string | null>(null)
  const [messages, setMessages]         = React.useState<MessageRow[]>([])
  const [loadingMsgs, setLoadingMsgs]   = React.useState(false)
  const [draft, setDraft]               = React.useState('')
  const [sending, setSending]           = React.useState(false)
  const [isNote, setIsNote]             = React.useState(false)
  const [historyMode, setHistoryMode]   = React.useState<'all' | 'notes'>('all')
  const [showTemplates, setShowTemplates] = React.useState(false)
  const [search, setSearch]             = React.useState('')
  const [mobileView, setMobileView]     = React.useState<'list' | 'chat'>('list')

  const messagesEndRef  = React.useRef<HTMLDivElement>(null)
  const textareaRef     = React.useRef<HTMLTextAreaElement>(null)
  const realtimeRef     = React.useRef<ReturnType<typeof supabase.channel> | null>(null)
  const globalChanRef   = React.useRef<ReturnType<typeof supabase.channel> | null>(null)
  // Ref para acceder a selectedId dentro del efecto global sin que sea dependencia
  const selectedIdRef   = React.useRef<string | null>(null)

  const selectedClient = clients.find((c) => c.id === selectedId) ?? null

  // ── Carga de clientes ──────────────────────────────────────────────────────

  React.useEffect(() => {
    async function loadClients() {
      setLoadingClients(true)
      const { data: clientsData } = await supabase
        .from('clients')
        .select('*')
        .eq('trainer_id', trainerId)
        .order('name', { ascending: true })

      if (!clientsData) { setLoadingClients(false); return }

      // Último mensaje por cliente
      const clientIds = clientsData.map((c) => (c as ClientRow).id)
      const { data: lastMsgs } = await supabase
        .from('messages')
        .select('*')
        .in('client_id', clientIds)
        .eq('trainer_id', trainerId)
        .order('sent_at', { ascending: false })

      const lastByClient: Record<string, MessageRow> = {}
      for (const msg of (lastMsgs ?? []) as MessageRow[]) {
        if (!lastByClient[msg.client_id]) lastByClient[msg.client_id] = msg
      }

      const entries: ClientEntry[] = (clientsData as ClientRow[]).map((c) => ({
        ...c,
        lastMsg: lastByClient[c.id],
      }))

      // Sort: con mensajes primero (más reciente arriba), sin mensajes al final
      entries.sort((a, b) => {
        if (a.lastMsg && b.lastMsg) {
          return new Date(b.lastMsg.sent_at).getTime() - new Date(a.lastMsg.sent_at).getTime()
        }
        if (a.lastMsg) return -1
        if (b.lastMsg) return 1
        return a.name.localeCompare(b.name, 'es')
      })

      setClients(entries)
      setLoadingClients(false)
    }
    void loadClients()
  }, [trainerId, supabase])

  // ── Suscripción global: mensajes nuevos de CUALQUIER alumno ───────────────
  // Necesario para mostrar el badge de no leídos en el sidebar aunque
  // el coach no tenga ese cliente seleccionado.
  // IMPORTANTE: no incluir selectedId en las deps — se accede via ref para
  // evitar recrear el canal cada vez que el coach cambia de cliente, lo que
  // causaba "cannot add postgres_changes callbacks after subscribe()".
  React.useEffect(() => {
    if (!trainerId) return

    // Combinar timestamp + random para garantizar unicidad incluso si dos efectos
    // corren en el mismo milisegundo (React Strict Mode).
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const chan = supabase
      .channel(`coach_inbox:${trainerId}:${nonce}`)
      .on(
        'postgres_changes',
        {
          event:  'INSERT',
          schema: 'public',
          table:  'messages',
          filter: `trainer_id=eq.${trainerId}`,
        },
        (payload) => {
          const msg = payload.new as MessageRow
          if (msg.channel === 'note') return

          setClients((prev) => {
            const updated = prev.map((c) => {
              if (c.id !== msg.client_id) return c
              // Usar el ref para saber el cliente activo sin que sea dependencia del efecto
              const addUnread = msg.direction === 'inbound' && selectedIdRef.current !== msg.client_id
              return {
                ...c,
                lastMsg:     msg,
                unreadCount: addUnread ? (c.unreadCount ?? 0) + 1 : (c.unreadCount ?? 0),
              }
            })
            // Reordenar: con mensajes más recientes arriba
            return [...updated].sort((a, b) => {
              if (a.lastMsg && b.lastMsg)
                return new Date(b.lastMsg.sent_at).getTime() - new Date(a.lastMsg.sent_at).getTime()
              if (a.lastMsg) return -1
              if (b.lastMsg) return 1
              return a.name.localeCompare(b.name, 'es')
            })
          })
        },
      )
      .subscribe()

    globalChanRef.current = chan
    return () => { void supabase.removeChannel(chan) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainerId, supabase])

  // ── Carga de mensajes al seleccionar cliente ───────────────────────────────

  React.useEffect(() => {
    if (!selectedId) return
    setMessages([])
    setLoadingMsgs(true)

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('client_id', selectedId)
        .eq('trainer_id', trainerId)
        .order('sent_at', { ascending: true })
        .limit(200)

      setMessages((data ?? []) as MessageRow[])
      setLoadingMsgs(false)
    }
    void loadMessages()

    // Realtime: escuchar nuevos mensajes (útil para futura integración de API)
    if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current)
    const channel = supabase
      .channel(`messages:${selectedId}:${Date.now()}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `client_id=eq.${selectedId}` },
        (payload) => {
          setMessages((prev) => {
            const msg = payload.new as MessageRow
            if (prev.some((m) => m.id === msg.id)) return prev
            return [...prev, msg]
          })
          // Actualizar last message en la lista
          setClients((prev) => prev.map((c) =>
            c.id === selectedId ? { ...c, lastMsg: payload.new as MessageRow } : c
          ))
        },
      )
      .subscribe()
    realtimeRef.current = channel

    return () => {
      if (realtimeRef.current) void supabase.removeChannel(realtimeRef.current)
    }
  }, [selectedId, trainerId, supabase])

  // Auto-scroll al fondo cuando llegan mensajes
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [draft])

  // ── Seleccionar cliente ────────────────────────────────────────────────────

  function selectClient(id: string) {
    selectedIdRef.current = id
    setSelectedId(id)
    setDraft('')
    setIsNote(false)
    setHistoryMode('all')
    setShowTemplates(false)
    setMobileView('chat')
    // Limpiar badge de no leídos al abrir la conversación
    setClients((prev) => prev.map((c) => c.id === id ? { ...c, unreadCount: 0 } : c))
  }

  // ── Aplicar template ────────────────────────────────────────────────────────

  function applyTemplate(body: string) {
    const name = selectedClient?.name.split(' ')[0] ?? 'vos'
    // El coach está en coach.getblox.io; el link es de la app del atleta.
    const link = selectedClient?.client_token ? clientAppUrl(selectedClient.client_token) : ''
    const resolved = body
      .replace(/{nombre}/g, name)
      .replace(/{link}/g, link)
    setDraft(resolved)
    setShowTemplates(false)
    textareaRef.current?.focus()
  }

  // ── Enviar / guardar ────────────────────────────────────────────────────────

  async function handleSend() {
    if (!selectedId || !draft.trim() || sending) return

    const body      = draft.trim()
    const direction = 'outbound'
    const channel   = isNote    ? 'note'    : 'app'

    setSending(true)
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({ trainer_id: trainerId, client_id: selectedId, direction, body, channel })
        .select()
        .single()

      if (error || !data) {
        toast.error('No se pudo guardar el mensaje')
        setSending(false)
        return
      }

      const saved = data as MessageRow
      setMessages((prev) => [...prev, saved])

      // Aviso push al atleta (best-effort, no bloquea el envío).
      if (channel === 'app' && direction === 'outbound') {
        void (async () => {
          try {
            const { data: { session } } = await supabase.auth.getSession()
            await fetch('/api/push/notify-message', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
              },
              body: JSON.stringify({ message_id: saved.id }),
            })
          } catch { /* el push es best-effort */ }
        })()
      }

      setClients((prev) => {
        const updated = prev.map((c) => c.id === selectedId ? { ...c, lastMsg: saved } : c)
        return [...updated].sort((a, b) => {
          if (a.lastMsg && b.lastMsg) return new Date(b.lastMsg.sent_at).getTime() - new Date(a.lastMsg.sent_at).getTime()
          if (a.lastMsg) return -1; if (b.lastMsg) return 1
          return a.name.localeCompare(b.name, 'es')
        })
      })

      if (channel === 'note') {
        toast.success('Nota interna guardada')
      } else {
        toast.success('Mensaje enviado')
      }

      setDraft('')
      setIsNote(false)
    } catch {
      toast.error('Error de red al guardar')
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void handleSend()
    }
  }

  // ── Filtro de búsqueda ──────────────────────────────────────────────────────

  const filteredClients = clients.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  )

  // ── Render ─────────────────────────────────────────────────────────────────

  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  const visibleMessages = historyMode === 'notes'
    ? messages.filter((message) => message.channel === 'note')
    : messages
  const grouped = groupByDate(visibleMessages)

  return (
    <div className="flex h-full overflow-hidden" style={font}>

      {/* ── Lista de clientes ──────────────────────────────────────────────── */}
      <div className={[
        'flex w-full flex-col border-r border-[#E5E5E5] bg-[#FAFAFA] sm:w-[300px] sm:flex-shrink-0 md:w-[320px]',
        mobileView === 'chat' ? 'hidden sm:flex' : 'flex',
      ].join(' ')}>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <h1 className="text-[17px] font-black text-[#0A0A0A]">Chats y notas</h1>
          <span className="rounded-full bg-[#f0f9f4] px-2.5 py-0.5 text-[12px] font-bold text-[#2a6b4a]">
            {clients.length}
          </span>
        </div>

        {/* Search */}
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 focus-within:border-[#2a6b4a]">
            <Search className="size-4 shrink-0 text-[#737373]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar atleta…"
              className="flex-1 bg-transparent text-[13px] text-[#0A0A0A] placeholder:text-[#737373] outline-none"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')}>
                <X className="size-3.5 text-[#737373] hover:text-[#0A0A0A]" />
              </button>
            )}
          </div>
        </div>

        {/* Client list */}
        <div className="flex-1 overflow-y-auto">
          {loadingClients ? (
            <div className="flex flex-col gap-1 px-2 py-2">
              {Array(5).fill(null).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-3">
                  <div className="size-10 animate-pulse rounded-full bg-[#E5E5E5]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/3 animate-pulse rounded bg-[#E5E5E5]" />
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#f3f3f0]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <MessageCircle className="size-8 text-[#737373]" strokeWidth={1.5} />
              <p className="mt-2 text-[13px] text-[#525252]">
                {search ? 'Sin resultados' : 'Sin atletas aún'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5 px-2 py-1">
              {filteredClients.map((client) => {
                const color = avatarColor(client.name)
                const isSelected = selectedId === client.id
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => selectClient(client.id)}
                    className={[
                      'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                      isSelected
                        ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                        : 'hover:bg-white',
                    ].join(' ')}
                  >
                    {/* Avatar */}
                    <div
                      className="flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                      style={isSelected ? { background: 'rgba(11,32,22,0.15)', color: '#0b2016' } : { background: color.bg, color: color.text }}
                    >
                      {initials(client.name)}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1">
                        <p className={['truncate text-[14px] font-semibold', isSelected ? 'text-[var(--admin-btn-fg)]' : 'text-[#0A0A0A]'].join(' ')}>
                          {client.name}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          {/* Badge de no leídos */}
                          {!isSelected && (client.unreadCount ?? 0) > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--admin-btn)] px-1.5 text-[10px] font-black text-[var(--admin-btn-fg)]">
                              {client.unreadCount}
                            </span>
                          )}
                          {client.lastMsg && (
                            <span className={['text-[11px]', isSelected ? 'text-[#0b2016]/70' : 'text-[#737373]'].join(' ')}>
                              {formatTime(client.lastMsg.sent_at)}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className={['mt-0.5 truncate text-[12px]', isSelected ? 'text-[#0b2016]/70' : 'text-[#525252]'].join(' ')}>
                        {client.lastMsg
                          ? (client.lastMsg.channel === 'note'
                              ? `Nota · ${client.lastMsg.body}`
                              : (client.lastMsg.direction === 'outbound' ? '↗ ' : '↙ ') + client.lastMsg.body)
                          : client.whatsapp ? client.whatsapp : 'Sin mensajes'}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Conversación ───────────────────────────────────────────────────── */}
      <div className={[
        'flex min-w-0 flex-1 flex-col',
        mobileView === 'list' ? 'hidden sm:flex' : 'flex',
      ].join(' ')}>

        {selectedClient ? (
          <>
            {/* Conversation header */}
            <div className="flex items-center gap-3 border-b border-[#E5E5E5] bg-white px-4 py-3">
              {/* Mobile back */}
              <button
                type="button"
                className="flex size-8 items-center justify-center rounded-lg text-[#525252] hover:bg-[#F5F5F5] sm:hidden"
                onClick={() => setMobileView('list')}
              >
                <ChevronLeft className="size-5" />
              </button>

              {/* Avatar */}
              {(() => {
                const color = avatarColor(selectedClient.name)
                return (
                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
                    style={{ background: color.bg, color: color.text }}
                  >
                    {initials(selectedClient.name)}
                  </div>
                )
              })()}

              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-[#0A0A0A]">{selectedClient.name}</p>
                <p className="text-[12px] text-[#525252]">
                  {selectedClient.whatsapp || selectedClient.email || '—'}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHistoryMode((mode) => mode === 'notes' ? 'all' : 'notes')}
                  aria-pressed={historyMode === 'notes'}
                  className={[
                    'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]',
                    historyMode === 'notes'
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : 'border-[#E5E5E5] bg-white text-[#525252] hover:bg-[#F5F5F5]',
                  ].join(' ')}
                >
                  <StickyNote className="size-3.5" />
                  <span className="hidden sm:inline">Notas</span>
                </button>
                {selectedClient.whatsapp && (
                  <a
                    href={`https://wa.me/${selectedClient.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#F5F5F5]"
                  >
                    <Phone className="size-3.5 text-[#22c55e]" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </a>
                )}
                {selectedClient.client_token && (
                  <a
                    href={`https://getblox.io/c/${selectedClient.client_token}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                  >
                    <ExternalLink className="size-3.5" />
                    <span className="hidden sm:inline">Ver app</span>
                  </a>
                )}
              </div>
            </div>

            {/* Messages area */}
            <div className="relative flex-1 overflow-y-auto bg-[#FAFAFA] p-4">
              {loadingMsgs ? (
                <div className="flex h-full items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-[#E5E5E5] border-t-[#2a6b4a]" />
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex size-16 items-center justify-center rounded-lg bg-white shadow-sm">
                    {historyMode === 'notes'
                      ? <StickyNote className="size-8 text-amber-500" strokeWidth={1.5} />
                      : <MessageCircle className="size-8 text-[#737373]" strokeWidth={1.5} />}
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-[#0A0A0A]">
                      {historyMode === 'notes' ? 'Todavía no guardaste notas' : 'Empezá la conversación'}
                    </p>
                    <p className="mt-1 text-[13px] text-[#525252]">
                      {historyMode === 'notes'
                        ? 'Elegí “Nota interna” abajo para registrar algo sin enviárselo al atleta.'
                        : 'Escribí un mensaje o usá una plantilla rápida'}
                    </p>
                  </div>
                  {historyMode === 'all' && !selectedClient.whatsapp && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-700">
                      <AlertCircle className="size-4 shrink-0" />
                      {selectedClient.name} no tiene número de WhatsApp registrado
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {grouped.map((group) => (
                    <div key={group.date}>
                      {/* Date separator */}
                      <div className="flex items-center gap-3 py-3">
                        <div className="h-px flex-1 bg-[#E5E5E5]" />
                        <span className="text-[11px] font-semibold text-[#737373]">
                          {formatMsgDate(group.items[0]!.sent_at)}
                        </span>
                        <div className="h-px flex-1 bg-[#E5E5E5]" />
                      </div>

                      {group.items.map((msg, i) => {
                        const isOut = msg.direction === 'outbound'
                        const isNoteMsg = msg.channel === 'note'
                        const prevMsg = group.items[i - 1]
                        const showTime = !prevMsg ||
                          new Date(msg.sent_at).getTime() - new Date(prevMsg.sent_at).getTime() > 5 * 60 * 1000

                        // Nota interna — estilo centrado
                        if (isNoteMsg) {
                          return (
                            <div key={msg.id} className="flex justify-center py-1">
                              <div className="flex max-w-[80%] items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                                <StickyNote className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                                <div>
                                  <p className="text-[11px] font-semibold text-amber-600">Nota interna</p>
                                  <p className="text-[13px] text-amber-800">{msg.body}</p>
                                  <p className="mt-0.5 text-[10px] text-amber-500">{formatMsgTime(msg.sent_at)}</p>
                                </div>
                              </div>
                            </div>
                          )
                        }

                        return (
                          <div
                            key={msg.id}
                            className={['flex', isOut ? 'justify-end' : 'justify-start'].join(' ')}
                          >
                            <div className={['max-w-[75%] sm:max-w-[65%]', showTime ? 'mt-2' : 'mt-0.5'].join(' ')}>
                              {/* Inbound label */}
                              {!isOut && showTime && (
                                <p className="mb-0.5 ml-1 flex items-center gap-1 text-[11px] font-semibold text-[#525252]">
                                  {selectedClient.name.split(' ')[0]}
                                  {msg.channel === 'app' && (
                                    <span className="rounded-full bg-blue-100 px-1.5 py-0 text-[10px] font-bold text-blue-500">app</span>
                                  )}
                                </p>
                              )}

                              <div
                                className={[
                                  'relative rounded-lg px-4 py-2.5 text-[14px] leading-relaxed',
                                  isOut
                                    ? 'rounded-br-md bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                                    : msg.channel === 'app'
                                    ? 'rounded-bl-md bg-[#eff6ff] text-[#1e40af] shadow-sm'
                                    : 'rounded-bl-md bg-white text-[#0A0A0A] shadow-sm',
                                ].join(' ')}
                              >
                                <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                                <p className={['mt-1 text-right text-[10px]',
                                  isOut ? 'text-white/60'
                                  : msg.channel === 'app' ? 'text-blue-400'
                                  : 'text-[#737373]'].join(' ')}>
                                  {formatMsgTime(msg.sent_at)}
                                  {!isOut && msg.channel === 'app' && (
                                    <span className="ml-1 text-[10px]">· desde la app</span>
                                  )}
                                  {!isOut && msg.channel === 'whatsapp' && (
                                    <span className="ml-1 text-[10px] text-[#737373]">(registrado)</span>
                                  )}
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

            {/* ── Compose area ─────────────────────────────────────────────── */}
            <div className="border-t border-[#E5E5E5] bg-white">

              {/* Un solo compositor: mensaje al atleta o nota privada. */}
              <div className="flex items-center gap-2 border-b border-[#f8f8f6] px-4 py-2">
                <button
                  type="button"
                  onClick={() => setIsNote(false)}
                  className={[
                    'inline-flex h-7 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.97]',
                    !isNote
                      ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                      : 'text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A]',
                  ].join(' ')}
                >
                  <Send className="size-3.5" />
                  Mensaje
                </button>
                <button
                  type="button"
                  onClick={() => { setIsNote(true); setShowTemplates(false); textareaRef.current?.focus() }}
                  className={[
                    'inline-flex h-7 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-[transform,background-color,color] duration-150 active:scale-[0.97]',
                    isNote
                      ? 'bg-amber-500 text-white'
                      : 'text-[#525252] hover:bg-[#F5F5F5] hover:text-[#0A0A0A]',
                  ].join(' ')}
                >
                  <StickyNote className="size-3.5" />
                  Nota interna
                </button>
              </div>

              {/* Templates panel */}
              {showTemplates && (
                <div className="border-b border-[#E5E5E5] px-4 py-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[12px] font-bold text-[#0A0A0A]">Plantillas rápidas</p>
                    <button type="button" onClick={() => setShowTemplates(false)}>
                      <X className="size-4 text-[#737373] hover:text-[#0A0A0A]" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTemplate(t.body)}
                        className="flex flex-col items-start gap-0.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2.5 text-left transition-colors hover:border-[#2a6b4a]/40 hover:bg-[#f0f9f4]"
                      >
                        <p className="text-[12px] font-semibold text-[#0A0A0A]">{t.label}</p>
                        <p className="line-clamp-2 text-[11px] text-[#525252]">{t.body.replace('{nombre}', '…').replace('{link}', '…')}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input row */}
              <div className="flex items-end gap-2 px-4 py-3">
                {/* Templates toggle */}
                {!isNote && (
                  <button
                    type="button"
                    onClick={() => setShowTemplates((v) => !v)}
                    className={[
                      'flex size-9 shrink-0 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]',
                      showTemplates
                        ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                        : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]/40 hover:text-[#2a6b4a]',
                    ].join(' ')}
                    title="Plantillas"
                    aria-label="Abrir plantillas rápidas"
                  >
                    <Zap className="size-4" />
                  </button>
                )}

                {/* Textarea */}
                <div className={[
                  'flex flex-1 items-end gap-2 rounded-lg border px-4 py-2.5 transition-colors focus-within:border-[#2a6b4a]',
                  isNote ? 'border-amber-300 bg-amber-50' : 'border-[#E5E5E5] bg-[#FAFAFA]',
                ].join(' ')}>
                  <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      isNote
                        ? 'Nota interna (solo vos la ves)…'
                        : 'Escribí un mensaje… (⌘↵ para enviar)'
                    }
                    rows={1}
                    className="flex-1 resize-none bg-transparent text-[14px] text-[#0A0A0A] placeholder:text-[#737373] outline-none"
                    style={{ minHeight: '24px', maxHeight: '140px' }}
                  />
                </div>

                {/* Send button */}
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!draft.trim() || sending}
                  className={[
                    'flex size-9 shrink-0 items-center justify-center rounded-xl transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100',
                    isNote
                      ? 'bg-amber-500 hover:bg-amber-600 text-white'
                      : 'bg-[var(--admin-btn)] hover:bg-[var(--admin-btn-hover)] text-[var(--admin-btn-fg)]',
                  ].join(' ')}
                  title={isNote ? 'Guardar nota' : 'Enviar mensaje'}
                >
                  {sending ? (
                    <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : isNote ? (
                    <Plus className="size-4" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </button>
              </div>

              {/* Footer hint */}
              <div className="px-4 pb-3">
                <p className="text-[11px] text-[#737373]">
                  {isNote
                    ? 'Esta nota es solo visible para vos. No se envía al atleta.'
                    : 'El mensaje llega directo a la app del atleta. ⌘↵ para enviar.'}
                </p>
              </div>
            </div>
          </>
        ) : (

          /* Empty state — ningún cliente seleccionado */
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-[#FAFAFA] p-8 text-center">
            <div
              className="flex size-20 items-center justify-center rounded-3xl shadow-sm"
              style={{ background: '#f0f9f4' }}
            >
              <MessageCircle className="size-9 text-[#2a6b4a]" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[20px] font-black text-[#0A0A0A]">Chats y notas</p>
              <p className="mt-1.5 max-w-[280px] text-[14px] leading-relaxed text-[#525252]">
                Seleccioná un atleta para chatear desde BLOX o guardar una nota que sólo veas vos.
              </p>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-left">
              {[
                { icon: <Send className="size-4" />, label: 'Chat en BLOX', desc: 'Ida y vuelta desde la app' },
                { icon: <MessageCircle className="size-4" />, label: 'Historial único', desc: 'Toda la charla por atleta' },
                { icon: <Zap className="size-4" />, label: 'Plantillas rápidas', desc: '7 mensajes listos para usar' },
                { icon: <StickyNote className="size-4" />, label: 'Notas internas', desc: 'Sólo visibles para vos' },
              ].map(({ icon, label, desc }) => (
                <div key={label} className="flex items-start gap-2.5 rounded-xl border border-[#E5E5E5] bg-white p-3">
                  <div className="mt-0.5 text-[#2a6b4a]">{icon}</div>
                  <div>
                    <p className="text-[12px] font-bold text-[#0A0A0A]">{label}</p>
                    <p className="text-[11px] text-[#525252]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
