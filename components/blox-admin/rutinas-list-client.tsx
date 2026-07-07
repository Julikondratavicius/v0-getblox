'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Pencil, Plus, FileSpreadsheet, CopyPlus, Calendar, Loader2,
  LayoutTemplate, BookmarkPlus, BookmarkCheck, ArrowRight, X, Check,
  Archive, MoreVertical, RotateCcw, ChevronDown, ChevronUp, Lock,
} from 'lucide-react'
import { useFeatures } from '@/hooks/useFeatures'
import { toast } from 'sonner'
import {
  listRoutinesByTrainer,
  listRoutinesByClub,
  listTemplatesByTrainer,
  listTemplatesByClub,
  listArchivedByTrainer,
  listArchivedByClub,
  duplicateRoutine,
  saveAsTemplate,
  applyTemplate,
  archiveRoutine,
  unarchiveRoutine,
  type RoutineRow,
} from '@/lib/supabase/routinesRepo'
import { todayLocalDateKey } from '@/lib/timezone'
import { listClientsByClub, listClientsByTrainer } from '@/lib/supabase/clientsRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { ExcelImportModal } from '@/components/blox-admin/excel-import-modal'
import type { RoutineDay } from '@/lib/blox-admin/types'

const FONT = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

const TEMPLATE_CATEGORIES = ['Hipertrofia', 'Fuerza', 'Resistencia', 'Potencia', 'General'] as const

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; rows: RoutineRow[] }
  | { kind: 'error'; msg: string }

type AssignmentMeta = { count: number; names: string[] }

type ClientLite = { id: string; name: string; email: string; currentRoutineName?: string | null }

function statusLabel(status: RoutineRow['status']) {
  if (status === 'active') return { text: 'Activa', bg: '#f0fdf4', color: '#166534' }
  if (status === 'draft')  return { text: 'Borrador', bg: '#fafaf8', color: '#5e5d5c' }
  return                          { text: 'Archivada', bg: '#fef2f2', color: '#991b1b' }
}

function initialsFromName(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : '')).toUpperCase() || '?'
}

// ── Card de rutina ─────────────────────────────────────────────────────────────

function assignmentLabel(meta: AssignmentMeta | undefined): string | null {
  if (!meta || meta.count === 0) return null
  if (meta.count > 10) return `${meta.count} clientes`
  if (meta.count === 1) return meta.names[0] ?? '1 cliente'
  if (meta.count <= 3) return meta.names.join(', ')
  return `${meta.names.slice(0, 2).join(', ')} y ${meta.count - 2} más`
}

function RutinaCard({
  r,
  basePath,
  onDuplicate,
  onSaveAsTemplate,
  onArchive,
  duplicating,
  hasPlantillas,
  showCreator,
  assignment,
}: {
  r: RoutineRow
  basePath: string
  onDuplicate: (id: string) => void
  onSaveAsTemplate: (r: RoutineRow) => void
  onArchive: (r: RoutineRow) => void
  duplicating: boolean
  hasPlantillas: boolean
  showCreator: boolean
  assignment?: AssignmentMeta
}) {
  const s = statusLabel(r.status)
  const assignLabel = assignmentLabel(assignment)

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-[#edece7] bg-white p-4 transition-shadow hover:shadow-sm"
      style={FONT}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 text-[15px] font-bold leading-snug text-[#1a1917]">{r.name}</p>
        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ background: s.bg, color: s.color }}
        >
          {s.text}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 text-[12px] text-[#726f6b]">
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5" strokeWidth={1.75} />
          {r.duration_weeks} sem.
        </span>
        {r.created_at && (
          <span className="flex items-center gap-1">
            {format(new Date(r.created_at), 'd MMM yyyy', { locale: es })}
          </span>
        )}
        {r.has_template && (
          <span className="flex items-center gap-1 text-[#2a6b4a]">
            <BookmarkCheck className="size-3.5" strokeWidth={2} />
            Guardada como plantilla
          </span>
        )}
      </div>

      {assignLabel && (
        <p className="-mt-1 truncate text-[12px] font-medium text-[#2a6b4a]">
          Asignada a {assignLabel}
        </p>
      )}

      {showCreator && r.creator_name && (
        <p className="-mt-1 text-[12px] font-medium text-[#726f6b]">
          Creado por {r.creator_name}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-[#f3f4f2] pt-3">
        <Link
          href={`${basePath}/${r.id}/editar`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          <Pencil className="size-3.5" />
          Editar
        </Link>

        <button
          type="button"
          disabled={duplicating}
          onClick={() => onDuplicate(r.id)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a] disabled:opacity-50"
          title="Duplicar"
        >
          {duplicating ? <Loader2 className="size-3.5 animate-spin" /> : <CopyPlus className="size-3.5" />}
        </button>

        {!r.has_template && (
          hasPlantillas ? (
            <button
              type="button"
              onClick={() => onSaveAsTemplate(r)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
              title="Guardar como plantilla"
            >
              <BookmarkPlus className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => toast.error('Plantillas disponibles en el plan Coach')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-[13px] font-semibold text-[#8a8985]"
              title="Disponible en plan Coach"
            >
              <Lock className="size-3.5" />
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onArchive(r)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#fecaca] hover:bg-[#fff8f8] hover:text-[#dc2626]"
          title="Archivar"
        >
          <Archive className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

// ── Card de plantilla ───────────────────────────────────────────────────────────

function TemplateCard({
  r,
  basePath,
  onUse,
  onArchive,
  showCreator,
}: {
  r: RoutineRow
  basePath: string
  onUse: (r: RoutineRow) => void
  onArchive: (r: RoutineRow) => void
  showCreator: boolean
}) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!menuOpen) return
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-[#e3eee8] bg-white p-4 transition-shadow hover:shadow-sm"
      style={FONT}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-snug text-[#1a1917]">{r.name}</p>
          {r.template_category && (
            <span className="mt-1 inline-block rounded-full bg-[#eaf5ef] px-2.5 py-0.5 text-[11px] font-semibold text-[#2a6b4a]">
              {r.template_category}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <LayoutTemplate className="size-4 text-[#2a6b4a]" />
          {!r.is_global && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex size-8 items-center justify-center rounded-lg text-[#726f6b] transition-colors hover:bg-[#f0efea] hover:text-[#302f2b]"
                aria-label="Más opciones"
              >
                <MoreVertical className="size-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-20 mt-1 min-w-[160px] overflow-hidden rounded-xl border border-[#edece7] bg-white shadow-lg">
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); onArchive(r) }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fff8f8]"
                  >
                    <Archive className="size-3.5" />
                    Archivar plantilla
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-[12px] text-[#726f6b]">
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5" strokeWidth={1.75} />
          {r.duration_weeks} sem.
        </span>
        {r.is_global && (
          <span className="rounded-full bg-[#f0efe9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#726f6b]">
            BLOX
          </span>
        )}
        {showCreator && !r.is_global && r.creator_name && (
          <span>Creado por {r.creator_name}</span>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-[#e3eee8] pt-3">
        <button
          type="button"
          onClick={() => onUse(r)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-mint)] py-2 text-[13px] font-bold text-[var(--color-on-mint)] transition-colors hover:bg-[var(--color-mint-hover)]"
        >
          Usar plantilla
          <ArrowRight className="size-3.5" />
        </button>
        {!r.is_global && (
          <Link
            href={`${basePath}/${r.id}/editar`}
            className="flex items-center justify-center rounded-xl border border-[#e3eee8] bg-white px-3 py-2 text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            title="Editar plantilla"
          >
            <Pencil className="size-3.5" />
          </Link>
        )}
      </div>
    </div>
  )
}

// ── Card de archivada ─────────────────────────────────────────────────────────────

function ArchivedCard({
  r,
  onRestore,
  restoring,
}: {
  r: RoutineRow
  onRestore: (id: string) => void
  restoring: boolean
}) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 py-3"
      style={FONT}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#726f6b]">{r.name}</p>
        {r.updated_at && (
          <p className="text-[11px] text-[#8a8985]">
            {format(new Date(r.updated_at), 'd MMM yyyy', { locale: es })}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={restoring}
        onClick={() => onRestore(r.id)}
        className="shrink-0 flex items-center gap-1.5 rounded-xl border border-[#edece7] bg-white px-3 py-2 text-[12px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a] disabled:opacity-50"
      >
        {restoring ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
        Restaurar
      </button>
    </div>
  )
}

// ── Modal: confirmar archivado ───────────────────────────────────────────────────

function ArchiveConfirmModal({
  routine,
  onClose,
  onArchived,
}: {
  routine: RoutineRow
  onClose: () => void
  onArchived: () => void
}) {
  const { supabase } = useCoach()
  const [affectedCount, setAffectedCount] = React.useState<number | null>(null)
  const [confirming, setConfirming] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    void supabase
      .from('routine_assignments')
      .select('*', { count: 'exact', head: true })
      .eq('routine_id', routine.id)
      .is('unassigned_at', null)
      .then(({ count }) => {
        if (!cancelled) setAffectedCount(count ?? 0)
      })
    return () => { cancelled = true }
  }, [supabase, routine.id])

  async function handleConfirm() {
    setConfirming(true)
    try {
      await archiveRoutine(supabase, routine.id)
      toast.success(`"${routine.name}" archivada`)
      onArchived()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo archivar')
      setConfirming(false)
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "'Satoshi', system-ui, sans-serif" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-[#fff7ed]">
          <Archive className="size-6 text-[#d97706]" />
        </div>
        <h3 className="text-[17px] font-bold text-[#302f2b]">
          ¿Archivar &ldquo;{routine.name}&rdquo;?
        </h3>
        <div className="mt-2 space-y-1 text-[13px] leading-relaxed text-[#726f6b]">
          <p>
            Esta {routine.is_template ? 'plantilla' : 'rutina'} dejará de estar disponible para todos los alumnos que la tienen asignada.
          </p>
          {affectedCount === null ? (
            <div className="flex items-center gap-1.5 text-[#726f6b]">
              <Loader2 className="size-3 animate-spin" />
              <span>Verificando alumnos afectados…</span>
            </div>
          ) : affectedCount > 0 ? (
            <p className="font-semibold text-[#d97706]">
              Afecta a {affectedCount} alumno{affectedCount !== 1 ? 's' : ''}.
            </p>
          ) : null}
        </div>
        <p className="mt-2 text-[12px] text-[#8a8985]">
          Podés restaurarla como borrador desde la sección de archivadas. Las rutinas archivadas se eliminan automáticamente a los 90 días.
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={confirming}
            className="flex-1 rounded-xl border border-[#edece7] py-2.5 text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#fafaf8] disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={confirming}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d97706] py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#b45309] disabled:opacity-50"
          >
            {confirming ? <Loader2 className="size-4 animate-spin" /> : 'Sí, archivar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Modal: guardar como plantilla ────────────────────────────────────────────────

function SaveAsTemplateModal({
  routine, onClose, onSaved,
}: {
  routine: RoutineRow
  onClose: () => void
  onSaved: () => void
}) {
  const { trainerId, supabase } = useCoach()
  const [name, setName] = React.useState(routine.name)
  const [category, setCategory] = React.useState<string>(routine.template_category ?? 'General')
  const [saving, setSaving] = React.useState(false)

  async function handleSave() {
    if (saving) return
    if (!name.trim()) { toast.error('Poné un nombre para la plantilla'); return }
    setSaving(true)
    try {
      await saveAsTemplate(supabase, routine.id, trainerId, { name, category })
      toast.success(`Plantilla "${name.trim()}" guardada`)
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la plantilla')
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Guardar como plantilla" subtitle="Reutilizá este programa con otros clientes" onClose={onClose}>
      <div className="space-y-4 px-5 py-4">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Nombre</label>
          <input
            className="blox-input"
            style={{ borderRadius: 10 }}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Hipertrofia 6 semanas"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Categoría</label>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  category === c
                    ? 'bg-[var(--color-mint)] text-[var(--color-on-mint)]'
                    : 'border border-[#edece7] bg-white text-[#5e5d5c] hover:border-[#2a6b4a]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-[#edece7] py-2.5 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:bg-[#fafaf8]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-mint)] py-2.5 text-[13px] font-bold text-[var(--color-on-mint)] transition-colors hover:bg-[var(--color-mint-hover)] disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <BookmarkPlus className="size-4" />}
          Guardar plantilla
        </button>
      </ModalFooter>
    </ModalShell>
  )
}

// ── Modal: usar plantilla (aplicar) ───────────────────────────────────────────────

function UseTemplateModal({
  template, onClose, onApplied, clubId,
}: {
  template: RoutineRow
  onClose: () => void
  onApplied: (newRoutineId: string) => void
  clubId?: string | null
}) {
  const { trainerId, supabase } = useCoach()
  const [name, setName] = React.useState(template.name)
  const [startDate, setStartDate] = React.useState(todayLocalDateKey)
  const [durationWeeks, setDurationWeeks] = React.useState<number>(template.duration_weeks ?? 4)
  const [clients, setClients] = React.useState<ClientLite[]>([])
  const [loadingClients, setLoadingClients] = React.useState(true)
  const [sel, setSel] = React.useState<Set<string>>(new Set())
  const [query, setQuery] = React.useState('')
  const [applying, setApplying] = React.useState(false)

  React.useEffect(() => {
    if (clubId === null && template.club_id !== null) return
    let cancelled = false
    ;(async () => {
      try {
        const rows = clubId
          ? await listClientsByClub(supabase, clubId)
          : await listClientsByTrainer(supabase, trainerId)
        if (cancelled) return
        setClients(rows.map((r) => ({
          id: r.id, name: r.name, email: r.email ?? '', currentRoutineName: r.current_routine_name,
        })))
      } catch { /* silencioso */ } finally {
        if (!cancelled) setLoadingClients(false)
      }
    })()
    return () => { cancelled = true }
  }, [supabase, trainerId, clubId])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
  }, [clients, query])

  async function handleApply(assign: boolean) {
    if (applying) return
    setApplying(true)
    try {
      const created = await applyTemplate(supabase, template.id, trainerId, {
        name,
        clientIds: assign ? [...sel] : [],
        startDateIso: new Date(startDate).toISOString(),
        durationWeeks,
        clubId: clubId ?? undefined,
      })
      toast.success(
        assign && sel.size > 0
          ? `Rutina creada y asignada a ${sel.size} cliente${sel.size > 1 ? 's' : ''}`
          : 'Rutina creada desde la plantilla',
      )
      onApplied(created.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo aplicar la plantilla')
      setApplying(false)
    }
  }

  return (
    <ModalShell title="Usar plantilla" subtitle={template.name} onClose={onClose}>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Nombre de la rutina</label>
          <input className="blox-input" style={{ borderRadius: 10 }} value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Fecha de inicio</label>
          <input
            type="date"
            className="blox-input"
            style={{ borderRadius: 10 }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <p className="mt-1 text-[11px] text-[#726f6b]">
            Define en qué semana de la progresión arranca cada cliente.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Duración (semanas)</label>
          <input
            type="number"
            min={1}
            max={52}
            className="blox-input"
            style={{ borderRadius: 10 }}
            value={durationWeeks}
            onChange={(e) => setDurationWeeks(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
          />
          <p className="mt-1 text-[11px] text-[#726f6b]">
            Cuando vence, la rutina sale de la Home del jugador hasta que le asignes otra.
          </p>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#726f6b]">Asignar a clientes</p>
          <input
            className="blox-input mb-2"
            style={{ borderRadius: 10 }}
            placeholder="Buscar cliente…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {loadingClients ? (
            <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-[#726f6b]" /></div>
          ) : (
            <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
              {filtered.map((c) => {
                const on = sel.has(c.id)
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSel((s) => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n })}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        on ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#edece7] bg-[#fafaf8] hover:border-[#2a6b4a]'
                      }`}
                    >
                      <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${on ? 'border-[#2a6b4a] bg-[var(--color-mint)]' : 'border-[#d1d0cb] bg-white'}`}>
                        {on && <Check className="size-3.5 text-[var(--color-on-mint)]" strokeWidth={3} />}
                      </span>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4f9f4] text-[11px] font-bold text-[#2a6b4a]">
                        {initialsFromName(c.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#302f2b]">{c.name}</p>
                        <p className="truncate text-[11px] text-[#726f6b]">
                          {c.currentRoutineName ? `Rutina actual: ${c.currentRoutineName}` : 'Sin rutina'}
                        </p>
                      </div>
                    </button>
                  </li>
                )
              })}
              {filtered.length === 0 && (
                <li className="py-4 text-center text-[13px] text-[#726f6b]">Sin clientes.</li>
              )}
            </ul>
          )}
        </div>
      </div>

      <ModalFooter>
        <button
          type="button"
          onClick={() => handleApply(false)}
          disabled={applying}
          className="flex-1 rounded-xl border border-[#edece7] py-2.5 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:bg-[#fafaf8] disabled:opacity-50"
        >
          Crear sin asignar
        </button>
        <button
          type="button"
          onClick={() => handleApply(true)}
          disabled={applying || sel.size === 0}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-mint)] py-2.5 text-[13px] font-bold text-[var(--color-on-mint)] transition-colors hover:bg-[var(--color-mint-hover)] disabled:opacity-40"
        >
          {applying ? <Loader2 className="size-4 animate-spin" /> : `Crear y asignar (${sel.size})`}
        </button>
      </ModalFooter>
    </ModalShell>
  )
}

// ── Shells de modal reutilizables ─────────────────────────────────────────────────

function ModalShell({
  title, subtitle, onClose, children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "'Satoshi', system-ui, sans-serif" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[88vh] w-full max-w-md flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#edece7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[#302f2b]">{title}</h2>
            {subtitle && <p className="truncate text-[12px] text-[#726f6b]">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="shrink-0 text-[#726f6b] hover:text-[#302f2b]" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function ModalFooter({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-2 border-t border-[#edece7] p-4">{children}</div>
}

// ── Componente principal ──────────────────────────────────────────────────────────

export function RutinasListClient({
  basePath = '/blox/admin/rutinas',
  clubSlug,
}: {
  basePath?: string
  clubSlug?: string
} = {}) {
  const { trainerId, supabase } = useCoach()
  const features = useFeatures()
  const router = useRouter()
  const [tab, setTab] = React.useState<'rutinas' | 'plantillas'>('rutinas')
  const [state, setState] = React.useState<UiState>({ kind: 'loading' })
  const [templates, setTemplates] = React.useState<UiState>({ kind: 'loading' })
  const [importOpen, setImportOpen] = React.useState(false)
  const [duplicatingId, setDuplicatingId] = React.useState<string | null>(null)
  const [saveTemplateFor, setSaveTemplateFor] = React.useState<RoutineRow | null>(null)
  const [useTemplate, setUseTemplate] = React.useState<RoutineRow | null>(null)
  const [archiveTarget, setArchiveTarget] = React.useState<RoutineRow | null>(null)
  const [clubId, setClubId] = React.useState<string | null>(null)
  const [clubIdError, setClubIdError] = React.useState<string | null>(null)
  const isClubMode = !!clubSlug
  const [assignments, setAssignments] = React.useState<Record<string, AssignmentMeta>>({})

  // ── Archivadas ─────────────────────────────────────────────────────────────
  const [archived, setArchived] = React.useState<RoutineRow[] | null>(null)
  const [archivedLoading, setArchivedLoading] = React.useState(false)
  const [showArchived, setShowArchived] = React.useState(false)
  const [restoringId, setRestoringId] = React.useState<string | null>(null)

  const archivedForTab = React.useMemo(() => {
    if (!archived) return []
    return archived.filter((r) => tab === 'plantillas' ? r.is_template : !r.is_template)
  }, [archived, tab])

  React.useEffect(() => {
    if (!clubSlug) {
      setClubId(null)
      setClubIdError(null)
      return
    }

    let cancelled = false
    setClubId(null)
    setClubIdError(null)
    ;(async () => {
      const { data, error } = await supabase.rpc('get_club_id_by_slug', { p_slug: clubSlug })
      if (cancelled) return
      if (error || !data) {
        setClubIdError(error?.message ?? 'No se encontró el club')
        return
      }
      setClubId(data as string)
    })()

    return () => { cancelled = true }
  }, [clubSlug, supabase])

  function handleImport(days: RoutineDay[]) {
    try {
      sessionStorage.setItem('blox_import_days', JSON.stringify(days))
      router.push(`${basePath}/nueva`)
    } catch {
      toast.error('No se pudo iniciar la importación')
    }
  }

  async function handleDuplicate(id: string) {
    setDuplicatingId(id)
    try {
      const copy = await duplicateRoutine(supabase, id, trainerId, clubId)
      toast.success('Rutina duplicada como borrador')
      router.push(`${basePath}/${copy.id}/editar`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al duplicar')
    } finally {
      setDuplicatingId(null)
    }
  }

  const loadAssignments = React.useCallback(async (routineIds: string[]) => {
    if (routineIds.length === 0) return
    type JoinRow = { routine_id: string; clients: { name: string } | null }
    const { data } = await supabase
      .from('routine_assignments')
      .select('routine_id, clients(name)')
      .in('routine_id', routineIds)
      .is('unassigned_at', null)
    if (!data) return
    const map: Record<string, AssignmentMeta> = {}
    for (const row of data as unknown as JoinRow[]) {
      const name = row.clients?.name ?? ''
      if (!map[row.routine_id]) map[row.routine_id] = { count: 0, names: [] }
      map[row.routine_id]!.count++
      if (name && map[row.routine_id]!.names.length < 3) map[row.routine_id]!.names.push(name)
    }
    setAssignments(map)
  }, [supabase])

  const loadRoutines = React.useCallback(async () => {
    if (isClubMode && !clubId) {
      if (clubIdError) setState({ kind: 'error', msg: clubIdError })
      return
    }
    try {
      const rows = clubId
        ? await listRoutinesByClub(supabase, clubId)
        : await listRoutinesByTrainer(supabase, trainerId)
      setState(rows.length === 0 ? { kind: 'empty' } : { kind: 'ready', rows })
      if (rows.length > 0) void loadAssignments(rows.map((r) => r.id))
    } catch (err) {
      setState({ kind: 'error', msg: err instanceof Error ? err.message : 'Error desconocido' })
    }
  }, [supabase, trainerId, clubId, isClubMode, clubIdError, loadAssignments])

  const loadTemplates = React.useCallback(async () => {
    if (isClubMode && !clubId) {
      if (clubIdError) setTemplates({ kind: 'error', msg: clubIdError })
      return
    }
    try {
      const rows = clubId
        ? await listTemplatesByClub(supabase, clubId)
        : await listTemplatesByTrainer(supabase, trainerId)
      setTemplates(rows.length === 0 ? { kind: 'empty' } : { kind: 'ready', rows })
    } catch (err) {
      setTemplates({ kind: 'error', msg: err instanceof Error ? err.message : 'Error desconocido' })
    }
  }, [supabase, trainerId, clubId, isClubMode, clubIdError])

  async function loadArchived() {
    if (archived !== null) return
    setArchivedLoading(true)
    try {
      const rows = clubId
        ? await listArchivedByClub(supabase, clubId)
        : await listArchivedByTrainer(supabase, trainerId)
      setArchived(rows)
    } catch {
      setArchived([])
    } finally {
      setArchivedLoading(false)
    }
  }

  function toggleArchived() {
    if (!showArchived) void loadArchived()
    setShowArchived((s) => !s)
  }

  async function handleRestore(id: string) {
    setRestoringId(id)
    try {
      await unarchiveRoutine(supabase, id)
      toast.success('Restaurada como borrador')
      setArchived(null) // fuerza recarga la próxima vez
      void Promise.all([loadRoutines(), loadTemplates()])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al restaurar')
    } finally {
      setRestoringId(null)
    }
  }

  function handleArchived() {
    setArchiveTarget(null)
    setArchived(null) // fuerza recarga
    void Promise.all([loadRoutines(), loadTemplates()])
  }

  React.useEffect(() => { void loadRoutines() }, [loadRoutines])
  React.useEffect(() => { void loadTemplates() }, [loadTemplates])

  const templateCount = templates.kind === 'ready' ? templates.rows.length : 0

  return (
    <div className="p-5" style={FONT}>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-[#1a1917]">Rutinas</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[#edece7] bg-white px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
          >
            <FileSpreadsheet className="size-4" />
            <span className="hidden sm:inline">Importar Excel</span>
          </button>
          <Link
            href={`${basePath}/nueva`}
            className="flex items-center gap-1.5 rounded-xl bg-[var(--color-mint)] px-4 py-2 text-[13px] font-bold text-[var(--color-on-mint)] transition-colors hover:bg-[var(--color-mint-hover)]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nueva rutina
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex items-center gap-1 rounded-xl bg-[#f0efe9] p-1">
        <button
          type="button"
          onClick={() => setTab('rutinas')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
            tab === 'rutinas' ? 'bg-white text-[#302f2b] shadow-sm' : 'text-[#726f6b]'
          }`}
        >
            {isClubMode ? 'Rutinas' : 'Mis rutinas'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!features.plantillas) {
              toast.error('Plantillas disponibles en el plan Coach')
              return
            }
            setTab('plantillas')
          }}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
            tab === 'plantillas' ? 'bg-white text-[#302f2b] shadow-sm' : 'text-[#726f6b]'
          }`}
        >
          {features.plantillas ? (
            <LayoutTemplate className="size-4" />
          ) : (
            <Lock className="size-3.5" />
          )}
          Plantillas{features.plantillas && templateCount > 0 ? ` (${templateCount})` : ''}
          {!features.plantillas && <span className="ml-0.5 rounded-full bg-[#f59e0b]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#b45309]">Pro</span>}
        </button>
      </div>

      <ExcelImportModal open={importOpen} onClose={() => setImportOpen(false)} onImport={handleImport} />

      {/* ─── Tab: Mis rutinas ─── */}
      {tab === 'rutinas' && (
        <>
          {state.kind === 'loading' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-[140px] animate-pulse rounded-2xl border border-[#edece7] bg-[#f7f7f5]" />
              ))}
            </div>
          )}
          {state.kind === 'error' && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[15px] font-semibold text-[#302f2b]">Ocurrió un error</p>
              <p className="mt-1 text-[13px] text-[#726f6b]">{state.msg}</p>
            </div>
          )}
          {state.kind === 'empty' && (
            <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
              <p className="text-[15px] font-semibold text-[#302f2b]">Todavía no creaste ninguna rutina</p>
              <p className="max-w-sm text-[13px] text-[#726f6b]">
                Creá tu primera rutina, o partí de una plantilla para ahorrar tiempo.
              </p>
              <Link
                href={`${basePath}/nueva`}
                className="flex items-center gap-2 rounded-xl bg-[var(--color-mint)] px-8 py-3 text-[14px] font-bold text-[var(--color-on-mint)]"
              >
                <Plus className="size-4" strokeWidth={2.5} />
                Nueva rutina
              </Link>
            </div>
          )}
          {state.kind === 'ready' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {state.rows.map((r) => (
                <RutinaCard
                  key={r.id}
                  r={r}
                  basePath={basePath}
                  onDuplicate={handleDuplicate}
                  onSaveAsTemplate={setSaveTemplateFor}
                  onArchive={setArchiveTarget}
                  duplicating={duplicatingId === r.id}
                  hasPlantillas={features.plantillas}
                  showCreator={isClubMode}
                  assignment={assignments[r.id]}
                />
              ))}
            </div>
          )}

          {/* Archivadas toggle */}
          <div className="mt-6">
            <button
              type="button"
              onClick={toggleArchived}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[#726f6b] transition-colors hover:text-[#302f2b]"
            >
              {showArchived ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              Archivadas{archived && archivedForTab.length > 0 ? ` (${archivedForTab.length})` : ''}
            </button>
            {showArchived && (
              <div className="mt-3 space-y-2">
                {archivedLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="size-5 animate-spin text-[#726f6b]" />
                  </div>
                )}
                {!archivedLoading && archivedForTab.length === 0 && (
                  <p className="py-4 text-center text-[13px] text-[#8a8985]">Sin rutinas archivadas.</p>
                )}
                {!archivedLoading && archivedForTab.map((r) => (
                  <ArchivedCard
                    key={r.id}
                    r={r}
                    onRestore={handleRestore}
                    restoring={restoringId === r.id}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ─── Tab: Plantillas ─── */}
      {tab === 'plantillas' && (
        <>
          {templates.kind === 'loading' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-[140px] animate-pulse rounded-2xl border border-[#edece7] bg-[#f7f7f5]" />
              ))}
            </div>
          )}
          {templates.kind === 'error' && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[15px] font-semibold text-[#302f2b]">Ocurrió un error</p>
              <p className="mt-1 text-[13px] text-[#726f6b]">{templates.msg}</p>
            </div>
          )}
          {templates.kind === 'empty' && (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0faf4]">
                <LayoutTemplate className="size-7 text-[#2a6b4a]" />
              </div>
              <p className="text-[15px] font-semibold text-[#302f2b]">Sin plantillas todavía</p>
              <p className="max-w-sm text-[13px] text-[#726f6b]">
                Guardá cualquier rutina como plantilla (con su progresión incluida) y reutilizala con
                otros clientes en dos taps. Tocá <BookmarkPlus className="inline size-3.5 -mt-0.5" /> en una rutina.
              </p>
            </div>
          )}
          {templates.kind === 'ready' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.rows.map((r) => (
                <TemplateCard
                  key={r.id}
                  r={r}
                  basePath={basePath}
                  onUse={setUseTemplate}
                  onArchive={setArchiveTarget}
                  showCreator={isClubMode}
                />
              ))}
            </div>
          )}

          {/* Archivadas toggle */}
          <div className="mt-6">
            <button
              type="button"
              onClick={toggleArchived}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[#726f6b] transition-colors hover:text-[#302f2b]"
            >
              {showArchived ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              Archivadas{archived && archivedForTab.length > 0 ? ` (${archivedForTab.length})` : ''}
            </button>
            {showArchived && (
              <div className="mt-3 space-y-2">
                {archivedLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="size-5 animate-spin text-[#726f6b]" />
                  </div>
                )}
                {!archivedLoading && archivedForTab.length === 0 && (
                  <p className="py-4 text-center text-[13px] text-[#8a8985]">Sin plantillas archivadas.</p>
                )}
                {!archivedLoading && archivedForTab.map((r) => (
                  <ArchivedCard
                    key={r.id}
                    r={r}
                    onRestore={handleRestore}
                    restoring={restoringId === r.id}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Modales */}
      {archiveTarget && (
        <ArchiveConfirmModal
          routine={archiveTarget}
          onClose={() => setArchiveTarget(null)}
          onArchived={handleArchived}
        />
      )}
      {saveTemplateFor && (
        <SaveAsTemplateModal
          routine={saveTemplateFor}
          onClose={() => setSaveTemplateFor(null)}
          onSaved={() => {
            setSaveTemplateFor(null)
            setTab('plantillas')
            void Promise.all([loadTemplates(), loadRoutines()])
          }}
        />
      )}
      {useTemplate && (
        <UseTemplateModal
          template={useTemplate}
          onClose={() => setUseTemplate(null)}
          onApplied={(id) => { setUseTemplate(null); router.push(`${basePath}/${id}/editar`) }}
          clubId={clubId}
        />
      )}
    </div>
  )
}
