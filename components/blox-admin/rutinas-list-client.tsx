'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconPencil as Pencil, IconPlus as Plus, IconFileSpreadsheet as FileSpreadsheet, IconCopyPlus as CopyPlus, IconCalendar as Calendar, IconLoader2 as Loader2, IconTemplate as LayoutTemplate, IconBookmarkPlus as BookmarkPlus, IconBookmark as BookmarkCheck, IconArrowRight as ArrowRight, IconX as X, IconCheck as Check, IconArchive as Archive, IconDotsVertical as MoreVertical, IconRotate as RotateCcw, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconLock as Lock, IconInfoCircle as Info, IconListCheck as ListChecks, IconBarbell as Dumbbell, IconTrendingUp as TrendingUp, IconStopwatch as Timer, IconSearch as Search, IconChecks as CheckCheck, IconStack2 as Layers, IconAlertTriangle as AlertTriangle, IconShare2 as Share, IconSparkles as Sparkles } from '@tabler/icons-react'
import { formatExercisePrescription } from '@/lib/blox-admin/prescription'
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
  getFullRoutine,
  type RoutineRow,
  type FullRoutine,
  type RoutineExerciseRow,
} from '@/lib/supabase/routinesRepo'
import { todayLocalDateKey } from '@/lib/timezone'
import { listClientsByClub, listClientsByTrainer } from '@/lib/supabase/clientsRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import { ExcelImportModal } from '@/components/blox-admin/excel-import-modal'
import { PastePlanModal } from '@/components/blox-admin/paste-plan-modal'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { BloxDatePicker } from '@/components/blox-admin/blox-date-picker'
import { ShareRoutineModal } from '@/components/blox-admin/share-routine-modal'
import type { RoutineDay } from '@/lib/blox-admin/types'
import { durationLabel, durationShort, routineDurationDays } from '@/lib/blox-admin/duration'

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

const TEMPLATE_CATEGORIES = ['Hipertrofia', 'Fuerza', 'Resistencia', 'Potencia', 'General'] as const

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
}

/**
 * La fecha que le importa al coach es la de la última vez que la tocó.
 *
 * Mostrar siempre "Creada" mentía en el caso más común: el coach reusa una
 * rutina de hace dos semanas, le cambia el nombre a "Caranchos miércoles 26/8"
 * y la lista seguía diciendo la fecha del molde original. Si hubo una edición
 * posterior al alta, mandamos esa. El margen de un minuto se come el ruido del
 * propio alta, que escribe la fila en más de un paso.
 */
const EDIT_NOISE_MS = 60_000

function routineStamp(r: Pick<RoutineRow, 'created_at' | 'updated_at'>): { label: 'Creada' | 'Editada'; text: string } | null {
  const created = r.created_at ? new Date(r.created_at) : null
  const updated = r.updated_at ? new Date(r.updated_at) : null
  const validCreated = created && !Number.isNaN(created.getTime()) ? created : null
  const validUpdated = updated && !Number.isNaN(updated.getTime()) ? updated : null

  const edited = !!(validCreated && validUpdated && validUpdated.getTime() - validCreated.getTime() > EDIT_NOISE_MS)
  const date = edited ? validUpdated : (validCreated ?? validUpdated)
  if (!date) return null

  return { label: edited ? 'Editada' : 'Creada', text: format(date, 'd MMM yyyy', { locale: es }) }
}

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; rows: RoutineRow[] }
  | { kind: 'error'; msg: string }

type AssignmentMeta = { count: number; names: string[] }

type ClientLite = { id: string; name: string; email: string; currentRoutineName?: string | null }

function statusLabel(status: RoutineRow['status']) {
  if (status === 'active') return { text: 'Activa', bg: '#f0fdf4', color: '#166534' }
  if (status === 'draft')  return { text: 'Borrador', bg: '#FAFAFA', color: '#525252' }
  return                          { text: 'Archivada', bg: '#fef2f2', color: '#991b1b' }
}

function initialsFromName(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : '')).toUpperCase() || '?'
}

// ── Card de rutina ─────────────────────────────────────────────────────────────

function assignmentLabel(meta: AssignmentMeta | undefined): string | null {
  if (!meta || meta.count === 0) return null
  if (meta.count > 10) return `${meta.count} atletas`
  if (meta.count === 1) return meta.names[0] ?? '1 atleta'
  if (meta.count <= 3) return meta.names.join(', ')
  return `${meta.names.slice(0, 2).join(', ')} y ${meta.count - 2} más`
}

function RutinaCard({
  r,
  basePath,
  onDuplicate,
  onSaveAsTemplate,
  onArchive,
  onShare,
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
  onShare: (r: RoutineRow) => void
  duplicating: boolean
  hasPlantillas: boolean
  showCreator: boolean
  assignment?: AssignmentMeta
}) {
  const s = statusLabel(r.status)
  const stamp = routineStamp(r)
  const assignLabel = assignmentLabel(assignment)

  return (
    <div
      className="flex flex-col gap-3 rounded-lg border border-[#E5E5E5] bg-white p-4 transition-shadow hover:shadow-sm"
      style={FONT}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 text-[15px] font-bold leading-snug text-[#0A0A0A]">{r.name}</p>
        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ background: s.bg, color: s.color }}
        >
          {s.text}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 text-[12px] text-[#525252]">
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5" strokeWidth={1.75} />
          {durationShort(routineDurationDays(r))}
        </span>
        {stamp && (
          <span className="flex items-center gap-1">
            {stamp.label} {stamp.text}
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
        <p className="-mt-1 text-[12px] font-medium text-[#525252]">
          Creado por {r.creator_name}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-[#f3f4f2] pt-3">
        <Link
          href={`${basePath}/${r.id}/editar`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          <Pencil className="size-3.5" />
          Editar
        </Link>

        <button
          type="button"
          disabled={duplicating}
          onClick={() => onDuplicate(r.id)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a] disabled:opacity-50"
          title="Duplicar"
        >
          {duplicating ? <Loader2 className="size-3.5 animate-spin" /> : <CopyPlus className="size-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => onShare(r)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
          title="Compartir por link"
        >
          <Share className="size-3.5" />
        </button>

        {!r.has_template && (
          hasPlantillas ? (
            <button
              type="button"
              onClick={() => onSaveAsTemplate(r)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
              title="Guardar como plantilla"
            >
              <BookmarkPlus className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => toast.error('Plantillas disponibles en el plan Coach')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px] font-semibold text-[#737373]"
              title="Disponible en plan Coach"
            >
              <Lock className="size-3.5" />
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onArchive(r)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#fecaca] hover:bg-[#fff8f8] hover:text-[#dc2626]"
          title="Archivar"
        >
          <Archive className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

// ── Tabla de rutinas (desktop) ───────────────────────────────────────────────────

function ActionIcon({
  onClick, href, title, children, danger = false,
}: {
  onClick?: () => void
  href?: string
  title: string
  children: React.ReactNode
  danger?: boolean
}) {
  const cls = `flex size-9 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-[#525252] transition-colors ${
    danger ? 'hover:border-[#fecaca] hover:bg-[#fff8f8] hover:text-[#dc2626]' : 'hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
  }`
  if (href) return <Link href={href} title={title} aria-label={title} className={cls}>{children}</Link>
  return <button type="button" onClick={onClick} title={title} aria-label={title} className={cls}>{children}</button>
}

function RutinasTable({
  rows,
  basePath,
  onDuplicate,
  onSaveAsTemplate,
  onArchive,
  onShare,
  duplicatingId,
  hasPlantillas,
  showCreator,
  assignments,
}: {
  rows: RoutineRow[]
  basePath: string
  onDuplicate: (id: string) => void
  onSaveAsTemplate: (r: RoutineRow) => void
  onArchive: (r: RoutineRow) => void
  onShare: (r: RoutineRow) => void
  duplicatingId: string | null
  hasPlantillas: boolean
  showCreator: boolean
  assignments: Record<string, AssignmentMeta>
}) {
  const router = useRouter()

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
      <table className="w-full border-collapse text-left" style={FONT}>
        <thead>
          <tr className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#737373]">Rutina</th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#737373]">Duración</th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#737373]">Asignada a</th>
            <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#737373]">Fecha</th>
            <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-[#737373]">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const s = statusLabel(r.status)
            const stamp = routineStamp(r)
            const assignLabel = assignmentLabel(assignments[r.id])
            return (
              <tr
                key={r.id}
                onClick={(e) => {
                  // Los links y botones de la fila manejan su propio click
                  // (y así ctrl+click / abrir en pestaña nueva siguen andando).
                  if ((e.target as HTMLElement).closest('a, button')) return
                  router.push(`${basePath}/${r.id}/editar`)
                }}
                className="cursor-pointer border-b border-[#f3f4f2] transition-colors last:border-0 hover:bg-[#FAFAFA]"
              >
                {/* Rutina */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`${basePath}/${r.id}/editar`}
                      className="text-[14px] font-bold leading-snug text-[#0A0A0A] transition-colors hover:text-[#2a6b4a]"
                    >
                      {r.name}
                    </Link>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ background: s.bg, color: s.color }}
                    >
                      {s.text}
                    </span>
                  </div>
                  {(r.has_template || (showCreator && r.creator_name)) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#737373]">
                      {r.has_template && (
                        <span className="flex items-center gap-1 text-[#2a6b4a]">
                          <BookmarkCheck className="size-3" strokeWidth={2} /> Plantilla
                        </span>
                      )}
                      {showCreator && r.creator_name && <span>por {r.creator_name}</span>}
                    </div>
                  )}
                </td>

                {/* Duración */}
                <td className="whitespace-nowrap px-4 py-3 text-[13px] text-[#525252]">{durationShort(routineDurationDays(r))}</td>

                {/* Asignada a */}
                <td className="px-4 py-3 text-[13px]">
                  {assignLabel
                    ? <span className="font-medium text-[#2a6b4a]">{assignLabel}</span>
                    : <span className="text-[#a8a7a2]">Sin asignar</span>}
                </td>

                {/* Fecha: la de la última edición, si la hubo */}
                <td className="whitespace-nowrap px-4 py-3 text-[13px] text-[#525252]">
                  {stamp ? <><span className="text-[#a8a7a2]">{stamp.label}</span> {stamp.text}</> : '—'}
                </td>

                {/* Acciones */}
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <ActionIcon href={`${basePath}/${r.id}/editar`} title="Editar"><Pencil className="size-4" /></ActionIcon>
                    <ActionIcon onClick={() => onDuplicate(r.id)} title="Duplicar">
                      {duplicatingId === r.id ? <Loader2 className="size-4 animate-spin" /> : <CopyPlus className="size-4" />}
                    </ActionIcon>
                    <ActionIcon onClick={() => onShare(r)} title="Compartir por link"><Share className="size-4" /></ActionIcon>
                    {!r.has_template && (
                      hasPlantillas
                        ? <ActionIcon onClick={() => onSaveAsTemplate(r)} title="Guardar como plantilla"><BookmarkPlus className="size-4" /></ActionIcon>
                        : <ActionIcon onClick={() => toast.error('Plantillas disponibles en el plan Coach')} title="Disponible en plan Coach"><Lock className="size-4" /></ActionIcon>
                    )}
                    <ActionIcon onClick={() => onArchive(r)} title="Archivar" danger><Archive className="size-4" /></ActionIcon>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Card de plantilla ───────────────────────────────────────────────────────────

function TemplateCard({
  r,
  basePath,
  onUse,
  onPreview,
  onArchive,
  showCreator,
}: {
  r: RoutineRow
  basePath: string
  onUse: (r: RoutineRow) => void
  onPreview: (r: RoutineRow) => void
  onArchive: (r: RoutineRow) => void
  showCreator: boolean
}) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const meta = r.template_meta
  const inside = asStringArray(meta?.inside)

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
      className={`flex flex-col gap-3 rounded-lg border bg-white p-4 transition-shadow hover:shadow-sm ${
        r.is_global ? 'border-[#e3eee8]' : 'border-[#E5E5E5]'
      }`}
      style={FONT}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-snug text-[#0A0A0A]">{r.name}</p>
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
              <IconTooltip label="Más opciones">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#525252] transition-colors hover:bg-[#E5E5E5] hover:text-[#0A0A0A]"
                  aria-label="Más opciones"
                >
                  <MoreVertical className="size-4" />
                </button>
              </IconTooltip>
              {menuOpen && (
                <div className="absolute right-0 top-full z-20 mt-1 min-w-[160px] overflow-hidden rounded-xl border border-[#E5E5E5] bg-white shadow-lg">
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

      {meta?.subtitle && (
        <p className="-mt-1 text-[12px] leading-relaxed text-[#525252]">{meta.subtitle}</p>
      )}

      <div className="flex flex-wrap gap-3 text-[12px] text-[#525252]">
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5" strokeWidth={1.75} />
          {durationShort(routineDurationDays(r))}
        </span>
        {r.is_global && <BloxAIBadge />}
        {showCreator && !r.is_global && r.creator_name && (
          <span>Creado por {r.creator_name}</span>
        )}
      </div>

      {r.is_global && inside.length > 0 && (
        <div className="rounded-xl bg-[#FAFAFA] px-3 py-2">
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#737373]">
            <ListChecks className="size-3" />
            Incluye
          </p>
          <p className="line-clamp-2 text-[12px] leading-relaxed text-[#525252]">
            {inside.slice(0, 3).join(' · ')}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-[#e3eee8] pt-3">
        <button
          type="button"
          onClick={() => onPreview(r)}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e3eee8] bg-white px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          <Info className="size-3.5" />
          Detalle
        </button>
        <button
          type="button"
          onClick={() => onUse(r)}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-bold transition-colors ${
            r.is_global
              ? 'border border-[#e3eee8] bg-[#f0faf4] text-[#2a6b4a] hover:border-[#2a6b4a]'
              : 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]'
          }`}
        >
          Usar plantilla
          <ArrowRight className="size-3.5" />
        </button>
        {!r.is_global && (
          <Link
            href={`${basePath}/${r.id}/editar`}
            className="flex items-center justify-center rounded-xl border border-[#e3eee8] bg-white px-3 py-2 text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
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
      className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3"
      style={FONT}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#525252]">{r.name}</p>
        {r.updated_at && (
          <p className="text-[11px] text-[#737373]">
            {format(new Date(r.updated_at), 'd MMM yyyy', { locale: es })}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={restoring}
        onClick={() => onRestore(r.id)}
        className="shrink-0 flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-[12px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a] disabled:opacity-50"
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
      style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-[#fff7ed]">
          <Archive className="size-6 text-[#d97706]" />
        </div>
        <h3 className="text-[17px] font-bold text-[#0A0A0A]">
          ¿Archivar &ldquo;{routine.name}&rdquo;?
        </h3>
        <div className="mt-2 space-y-1 text-[13px] leading-relaxed text-[#525252]">
          <p>
            Esta {routine.is_template ? 'plantilla' : 'rutina'} dejará de estar disponible para todos los alumnos que la tienen asignada.
          </p>
          {affectedCount === null ? (
            <div className="flex items-center gap-1.5 text-[#525252]">
              <Loader2 className="size-3 animate-spin" />
              <span>Verificando alumnos afectados…</span>
            </div>
          ) : affectedCount > 0 ? (
            <p className="font-semibold text-[#d97706]">
              Afecta a {affectedCount} alumno{affectedCount !== 1 ? 's' : ''}.
            </p>
          ) : null}
        </div>
        <p className="mt-2 text-[12px] text-[#737373]">
          Podés restaurarla como borrador desde la sección de archivadas. Las rutinas archivadas se eliminan automáticamente a los 90 días.
        </p>
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={confirming}
            className="flex-1 rounded-xl border border-[#E5E5E5] py-2.5 text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA] disabled:opacity-50"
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
    <ModalShell title="Guardar como plantilla" subtitle="Reutilizá este programa con otros atletas" onClose={onClose}>
      <div className="space-y-4 px-5 py-4">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Nombre</label>
          <input
            className="blox-input"
            style={{ borderRadius: 10 }}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Hipertrofia 6 semanas"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Categoría</label>
          <div className="flex flex-wrap gap-2">
            {TEMPLATE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  category === c
                    ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                    : 'border border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]'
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
          className="flex-1 rounded-xl border border-[#E5E5E5] py-2.5 text-[13px] font-semibold text-[#525252] transition-colors hover:bg-[#FAFAFA]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <BookmarkPlus className="size-4" />}
          Guardar plantilla
        </button>
      </ModalFooter>
    </ModalShell>
  )
}

// ── Modal: usar plantilla (aplicar) ───────────────────────────────────────────────

function TemplateDetailModal({
  template,
  onClose,
  onUse,
}: {
  template: RoutineRow
  onClose: () => void
  onUse: (template: RoutineRow) => void
}) {
  const { supabase } = useCoach()
  const meta = template.template_meta
  const bestFor = asStringArray(meta?.bestFor)
  const notFor = asStringArray(meta?.notFor)
  const inside = asStringArray(meta?.inside)
  const checks = asStringArray(meta?.coachChecks)

  const [full, setFull] = React.useState<FullRoutine | null>(null)
  const [loadingTree, setLoadingTree] = React.useState(true)
  const [treeError, setTreeError] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    setLoadingTree(true)
    setTreeError(false)
    ;(async () => {
      try {
        const data = await getFullRoutine(supabase, template.id)
        if (!cancelled) setFull(data)
      } catch {
        if (!cancelled) setTreeError(true)
      } finally {
        if (!cancelled) setLoadingTree(false)
      }
    })()
    return () => { cancelled = true }
  }, [supabase, template.id])

  const totals = React.useMemo(() => {
    if (!full) return { days: 0, exercises: 0 }
    let exercises = 0
    for (const d of full.days) for (const s of d.sections) exercises += s.exercises.length
    return { days: full.days.length, exercises }
  }, [full])

  const title = template.is_global ? 'Plantilla BLOX' : 'Plantilla'

  return (
    <ModalShell title={title} subtitle={template.name} onClose={onClose} size="xl">
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {/* Cabecera de objetivo */}
        <div className="rounded-lg border border-[#e3eee8] bg-[#f8fcfa] px-4 py-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {template.template_category && (
              <span className="rounded-full bg-[#eaf5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                {template.template_category}
              </span>
            )}
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#525252]">
              {durationLabel(routineDurationDays(template))}
            </span>
            {totals.days > 0 && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#525252]">
                {totals.days} {totals.days === 1 ? 'día' : 'días'} · {totals.exercises} ejercicios
              </span>
            )}
          </div>
          <p className="text-[15px] font-bold leading-snug text-[#0A0A0A]">
            {meta?.objective ?? template.description ?? template.name}
          </p>
          {meta?.subtitle && (
            <p className="mt-2 text-[12px] leading-relaxed text-[#525252]">{meta.subtitle}</p>
          )}
        </div>

        {(meta?.level || meta?.frequency || meta?.sessionDuration || meta?.equipment) && (
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {meta?.level && <MetaPill label="Nivel" value={meta.level} />}
            {meta?.frequency && <MetaPill label="Frecuencia" value={meta.frequency} />}
            {meta?.sessionDuration && <MetaPill label="Sesión" value={meta.sessionDuration} />}
            {meta?.equipment && <MetaPill label="Equipo" value={meta.equipment} />}
          </div>
        )}

        {/* Mapa de la rutina — los ejercicios reales */}
        <section className="mt-5">
          <div className="mb-2 flex items-center gap-2">
            <Dumbbell className="size-4 text-[#2a6b4a]" strokeWidth={2} />
            <p className="text-[13px] font-bold text-[#0A0A0A]">La rutina por dentro</p>
          </div>

          {loadingTree && (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-lg border border-[#E5E5E5] bg-[#f7f7f5]" />
              ))}
            </div>
          )}

          {!loadingTree && treeError && (
            <div className="flex items-center gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-[12px] font-medium text-[#92400e]">
              <AlertTriangle className="size-4 shrink-0" />
              No pudimos cargar los ejercicios. Igual podés usar la plantilla y verlos en el editor.
            </div>
          )}

          {!loadingTree && !treeError && full && full.days.length === 0 && (
            <p className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3 text-[12px] text-[#525252]">
              Esta plantilla todavía no tiene ejercicios cargados.
            </p>
          )}

          {!loadingTree && !treeError && full && full.days.length > 0 && (
            <div className="space-y-3">
              {full.days.map((day, i) => (
                <RoutineDayMap key={day.id} day={day} index={i} weeks={template.duration_weeks} />
              ))}
            </div>
          )}
        </section>

        {/* Guía del coach (metadata curada, sobre todo en plantillas BLOX) */}
        {meta?.progression && <DetailSection title="Cómo progresa" items={[meta.progression]} />}
        {inside.length > 0 && <DetailSection title="Qué trae adentro" items={inside} />}
        {bestFor.length > 0 && <DetailSection title="Para quién sirve" items={bestFor} />}
        {notFor.length > 0 && <DetailSection title="No usar sin adaptar si" items={notFor} tone="warn" />}
        {checks.length > 0 && <DetailSection title="Antes de asignar, revisá" items={checks} />}

      </div>

      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl border border-[#E5E5E5] py-2.5 text-[13px] font-semibold text-[#525252] transition-colors hover:bg-[#FAFAFA]"
        >
          Volver
        </button>
        <button
          type="button"
          onClick={() => onUse(template)}
          className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
        >
          Usar y editar
          <ArrowRight className="size-3.5" />
        </button>
      </ModalFooter>
    </ModalShell>
  )
}

// ── Mapa de la rutina: día → bloques → ejercicios ────────────────────────────────

// Fuente única en lib/blox-admin/prescription.ts: el coach ve en el mapa de la
// rutina exactamente lo mismo que el atleta ve en su app.
function exSetsReps(ex: RoutineExerciseRow): string {
  return formatExercisePrescription(ex)
}

function exRest(ex: RoutineExerciseRow): string | null {
  if (ex.rest_seconds != null) return `${ex.rest_seconds}s`
  return ex.rest_text || null
}

const DAY_ACCENTS = ['#2a6b4a', '#3577b5', '#a15bb5', '#b5803a', '#b5525b', '#4a9d8e'] as const

function RoutineDayMap({
  day,
  index,
  weeks,
}: {
  day: FullRoutine['days'][number]
  index: number
  weeks: number
}) {
  const accent = DAY_ACCENTS[index % DAY_ACCENTS.length] as string
  const exerciseCount = day.sections.reduce((n, s) => n + s.exercises.length, 0)

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
      <div className="flex items-center gap-2.5 border-b border-[#f3f4f2] px-4 py-2.5">
        <span
          className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
          style={{ background: accent }}
        >
          {index + 1}
        </span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#0A0A0A]">{day.name}</p>
        <span className="shrink-0 text-[11px] font-medium text-[#737373]">{exerciseCount} ej.</span>
      </div>

      <div className="divide-y divide-[#f6f6f4]">
        {day.sections.map((section) => (
          <div key={section.id} className="px-4 py-2.5">
            <div className="mb-2 flex items-center gap-1.5">
              <Layers className="size-3 text-[#a8a7a2]" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#737373]">{section.name}</p>
            </div>
            <div className="space-y-1.5">
              {section.exercises.map((ex) => (
                <ExerciseMapRow key={ex.id} ex={ex} weeks={weeks} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ExerciseMapRow({ ex, weeks }: { ex: RoutineExerciseRow; weeks: number }) {
  const rest = exRest(ex)
  const progWeeks = ex.progression?.weeks ?? []
  const hasProg = progWeeks.length > 0
  const baseReps = ex.reps ?? ''

  return (
    <div className="rounded-xl bg-[#FAFAFA] px-3 py-2">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-[#0A0A0A]">{ex.name}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a] ring-1 ring-[#e3eee8]">
            {exSetsReps(ex)}
          </span>
          {rest && (
            <span className="flex items-center gap-0.5 text-[10px] font-medium text-[#a8a7a2]">
              <Timer className="size-3" />
              {rest}
            </span>
          )}
        </div>
      </div>

      {/* Microciclo: cómo cambia semana a semana */}
      {hasProg && (
        <div className="mt-1.5 flex items-center gap-1">
          <TrendingUp className="size-3 shrink-0 text-[#2a6b4a]" />
          <div className="flex flex-1 gap-1 overflow-x-auto pb-0.5">
            {progWeeks.slice(0, weeks || progWeeks.length).map((wk, i) => {
              const reps = wk.reps ?? wk.weight ?? baseReps
              return (
                <span
                  key={i}
                  className={`flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                    wk.isDeload
                      ? 'bg-[#fff7ed] text-[#c2410c] ring-1 ring-[#fed7aa]'
                      : 'bg-white text-[#525252] ring-1 ring-[#E5E5E5]'
                  }`}
                  title={wk.isDeload ? `Semana ${i + 1} · descarga` : `Semana ${i + 1}`}
                >
                  <span className="text-[9px] font-bold text-[#a8a7a2]">S{i + 1}</span>
                  {reps || '·'}
                </span>
              )
            })}
          </div>
        </div>
      )}

      {ex.notes && (
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#737373]">{ex.notes}</p>
      )}
    </div>
  )
}

function MetaPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-white px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#737373]">{label}</p>
      <p className="mt-0.5 text-[12px] font-semibold leading-snug text-[#0A0A0A]">{value}</p>
    </div>
  )
}

function DetailSection({
  title,
  items,
  tone = 'default',
}: {
  title: string
  items: string[]
  tone?: 'default' | 'warn'
}) {
  return (
    <section className="mt-4">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#525252]">{title}</p>
      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div
            key={`${title}-${idx}`}
            className={`rounded-xl border px-3 py-2 text-[12px] leading-relaxed ${
              tone === 'warn'
                ? 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]'
                : 'border-[#E5E5E5] bg-white text-[#525252]'
            }`}
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  )
}

function UseTemplateModal({
  template, onClose, onApplied, clubId,
}: {
  template: RoutineRow
  onClose: () => void
  onApplied: (newRoutineId: string) => void
  clubId?: string | null
}) {
  const { trainerId, supabase } = useCoach()
  const [name, setName] = React.useState(template.is_global ? template.name.replace(/^BLOX -\s*/, '') : template.name)
  const [startDate, setStartDate] = React.useState(todayLocalDateKey)
  const [durationWeeks, setDurationWeeks] = React.useState<number>(template.duration_weeks ?? 4)
  const [clients, setClients] = React.useState<ClientLite[]>([])
  const [loadingClients, setLoadingClients] = React.useState(true)
  const [sel, setSel] = React.useState<Set<string>>(new Set())
  const [query, setQuery] = React.useState('')
  const [clientFilter, setClientFilter] = React.useState<'all' | 'sin' | 'con'>('all')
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

  const counts = React.useMemo(() => {
    let sinRutina = 0
    for (const c of clients) if (!c.currentRoutineName) sinRutina++
    return { total: clients.length, sin: sinRutina, con: clients.length - sinRutina }
  }, [clients])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return clients.filter((c) => {
      if (clientFilter === 'sin' && c.currentRoutineName) return false
      if (clientFilter === 'con' && !c.currentRoutineName) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    })
  }, [clients, query, clientFilter])

  const allFilteredSelected = filtered.length > 0 && filtered.every((c) => sel.has(c.id))

  function toggleAllFiltered() {
    setSel((s) => {
      const n = new Set(s)
      if (allFilteredSelected) {
        for (const c of filtered) n.delete(c.id)
      } else {
        for (const c of filtered) n.add(c.id)
      }
      return n
    })
  }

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
          ? `Rutina creada y asignada a ${sel.size} atleta${sel.size > 1 ? 's' : ''}`
          : 'Rutina creada desde la plantilla',
      )
      onApplied(created.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo aplicar la plantilla')
      setApplying(false)
    }
  }

  return (
    <ModalShell title="Usar plantilla" subtitle={template.name} onClose={onClose} size="lg">
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {template.is_global && (
          <div className="rounded-lg border border-[#e3eee8] bg-[#f8fcfa] px-4 py-3">
            <p className="text-[13px] font-bold text-[#0A0A0A]">Base editable BLOX</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#525252]">
              Se va a crear una copia en tu biblioteca. Despues podés editar ejercicios, bloques y progresion antes de asignarla.
            </p>
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Nombre de la rutina</label>
          <input className="blox-input" style={{ borderRadius: 10 }} value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Fecha de inicio</label>
          <BloxDatePicker value={startDate} min={todayLocalDateKey()} onChange={setStartDate} label="Fecha de inicio" />
          <p className="mt-1 text-[11px] text-[#525252]">
            Define en qué semana de la progresión arranca cada atleta.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Duración (semanas)</label>
          <input
            type="number"
            min={1}
            max={52}
            className="blox-input"
            style={{ borderRadius: 10 }}
            value={durationWeeks}
            onChange={(e) => setDurationWeeks(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
          />
          <p className="mt-1 text-[11px] text-[#525252]">
            Cuando vence, la rutina sale de la Home del jugador hasta que le asignes otra.
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">Asignar a atletas</p>
            {sel.size > 0 && (
              <span className="rounded-full bg-[#eaf5ef] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                {sel.size} seleccionado{sel.size > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Buscador */}
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#a8a7a2]" />
            <input
              className="blox-input pl-9"
              style={{ borderRadius: 10 }}
              placeholder="Buscar por nombre o email…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {/* Filtros rápidos */}
          {!loadingClients && counts.total > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {([
                ['all', `Todos (${counts.total})`],
                ['sin', `Sin rutina (${counts.sin})`],
                ['con', `Con rutina (${counts.con})`],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setClientFilter(key)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    clientFilter === key
                      ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                      : 'border border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={toggleAllFiltered}
                disabled={filtered.length === 0}
                className="ml-auto flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0faf4] disabled:opacity-40"
              >
                <CheckCheck className="size-3.5" />
                {allFilteredSelected ? 'Quitar todos' : 'Seleccionar todos'}
              </button>
            </div>
          )}

          {loadingClients ? (
            <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-[#525252]" /></div>
          ) : (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-0.5">
              {filtered.map((c) => {
                const on = sel.has(c.id)
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSel((s) => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n })}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        on ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#E5E5E5] bg-[#FAFAFA] hover:border-[#2a6b4a]'
                      }`}
                    >
                      <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${on ? 'border-[#2a6b4a] bg-[var(--admin-btn)]' : 'border-[#d1d0cb] bg-white'}`}>
                        {on && <Check className="size-3.5 text-[var(--admin-btn-fg)]" strokeWidth={3} />}
                      </span>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f4f9f4] text-[11px] font-bold text-[#2a6b4a]">
                        {initialsFromName(c.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#0A0A0A]">{c.name}</p>
                        <p className={`truncate text-[11px] ${c.currentRoutineName ? 'text-[#b45309]' : 'text-[#737373]'}`}>
                          {c.currentRoutineName ? `Ya tiene: ${c.currentRoutineName}` : 'Sin rutina'}
                        </p>
                      </div>
                    </button>
                  </li>
                )
              })}
              {filtered.length === 0 && (
                <li className="py-6 text-center text-[13px] text-[#525252]">
                  {query || clientFilter !== 'all' ? 'Ningún atleta coincide con el filtro.' : 'Todavía no tenés atletas.'}
                </li>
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
          className="flex-1 rounded-xl border border-[#E5E5E5] py-2.5 text-[13px] font-semibold text-[#525252] transition-colors hover:bg-[#FAFAFA] disabled:opacity-50"
        >
          Crear sin asignar
        </button>
        <button
          type="button"
          onClick={() => handleApply(true)}
          disabled={applying || sel.size === 0}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-40"
        >
          {applying ? <Loader2 className="size-4 animate-spin" /> : `Crear y asignar (${sel.size})`}
        </button>
      </ModalFooter>
    </ModalShell>
  )
}

// ── Shells de modal reutilizables ─────────────────────────────────────────────────

const MODAL_SIZE = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-3xl',
} as const

function ModalShell({
  title, subtitle, onClose, children, size = 'md',
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
  size?: keyof typeof MODAL_SIZE
}) {
  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl ${MODAL_SIZE[size]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[#0A0A0A]">{title}</h2>
            {subtitle && <p className="truncate text-[12px] text-[#525252]">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="shrink-0 text-[#525252] hover:text-[#0A0A0A]" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function ModalFooter({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-2 border-t border-[#E5E5E5] p-4">{children}</div>
}

// ── Componente principal ──────────────────────────────────────────────────────────

export function RutinasListClient({
  basePath = '/blox/admin/rutinas',
  clubSlug,
  mode = 'both',
}: {
  basePath?: string
  clubSlug?: string
  /** 'both' = tabs Rutinas/Plantillas (legacy). 'rutinas'/'plantillas' = una sola sección (sidebar propio). */
  mode?: 'both' | 'rutinas' | 'plantillas'
} = {}) {
  const { trainerId, supabase, is_superadmin } = useCoach()
  const features = useFeatures()
  const router = useRouter()
  const [tab, setTab] = React.useState<'rutinas' | 'plantillas'>(mode === 'plantillas' ? 'plantillas' : 'rutinas')
  const [state, setState] = React.useState<UiState>({ kind: 'loading' })
  const [templates, setTemplates] = React.useState<UiState>({ kind: 'loading' })
  const [importOpen, setImportOpen] = React.useState(false)
  // Pegar plan: en testing, solo superadmin. Cuesta por llamada al modelo.
  const [pastePlanOpen, setPastePlanOpen] = React.useState(false)
  const [duplicatingId, setDuplicatingId] = React.useState<string | null>(null)
  const [saveTemplateFor, setSaveTemplateFor] = React.useState<RoutineRow | null>(null)
  const [useTemplate, setUseTemplate] = React.useState<RoutineRow | null>(null)
  const [previewTemplate, setPreviewTemplate] = React.useState<RoutineRow | null>(null)
  const [archiveTarget, setArchiveTarget] = React.useState<RoutineRow | null>(null)
  const [shareTarget, setShareTarget] = React.useState<RoutineRow | null>(null)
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
    if (!features.plantillas) {
      setTemplates({ kind: 'empty' })
      return
    }
    if (isClubMode && !clubId) {
      if (clubIdError) setTemplates({ kind: 'error', msg: clubIdError })
      return
    }
    try {
      const rows = clubId
        ? await listTemplatesByClub(supabase, clubId)
        : await listTemplatesByTrainer(supabase, trainerId, { includeGlobal: features.plantillas })
      setTemplates(rows.length === 0 ? { kind: 'empty' } : { kind: 'ready', rows })
    } catch (err) {
      setTemplates({ kind: 'error', msg: err instanceof Error ? err.message : 'Error desconocido' })
    }
  }, [supabase, trainerId, clubId, isClubMode, clubIdError, features.plantillas])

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

  const ownTemplates = templates.kind === 'ready' ? templates.rows.filter((r) => !r.is_global) : []
  // Las plantillas BLOX (globales, ej. Hyrox) son solo para coach/box. En el
  // panel de club no se muestran; el club sigue viendo/usando sus propias plantillas.
  const bloxTemplates = templates.kind === 'ready' && features.plantillas && !isClubMode ? templates.rows.filter((r) => r.is_global) : []
  const templateCount = ownTemplates.length

  return (
    <div className="p-5" style={FONT}>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#0A0A0A]">
            {mode === 'plantillas' ? 'Plantillas' : 'Rutinas'}
          </h1>
          {mode === 'plantillas' && (
            <p className="mt-0.5 text-[13px] text-[#525252]">
              Bases reutilizables. Miralas, adaptalas y asignalas en dos taps.
            </p>
          )}
        </div>
        {mode !== 'plantillas' && (
          <div className="flex items-center gap-2">
            {/* Pegar plan — en testing, solo superadmin */}
            {is_superadmin && (
              <button
                type="button"
                onClick={() => setPastePlanOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
              >
                <Sparkles className="size-4" />
                <span className="hidden sm:inline">Pegar plan</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] font-semibold text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            >
              <FileSpreadsheet className="size-4" />
              <span className="hidden sm:inline">Importar Excel</span>
            </button>
            <Link
              href={`${basePath}/nueva`}
              className="flex items-center gap-1.5 rounded-xl bg-[var(--admin-btn)] px-4 py-2 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              <Plus className="size-4" strokeWidth={2.5} />
              Nueva rutina
            </Link>
          </div>
        )}
      </div>

      {/* Tabs (solo en modo legacy 'both') */}
      {mode === 'both' && (
      <div className="mb-6 flex items-center gap-1 rounded-xl bg-[#f0efe9] p-1">
        <button
          type="button"
          onClick={() => setTab('rutinas')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold transition-colors ${
            tab === 'rutinas' ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#525252]'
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
            tab === 'plantillas' ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#525252]'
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
      )}

      <ExcelImportModal open={importOpen} onClose={() => setImportOpen(false)} onImport={handleImport} />
      {is_superadmin && (
        <PastePlanModal open={pastePlanOpen} onClose={() => setPastePlanOpen(false)} onImport={handleImport} />
      )}

      {/* ─── Tab: Mis rutinas ─── */}
      {tab === 'rutinas' && (
        <>
          {state.kind === 'loading' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-[140px] animate-pulse rounded-lg border border-[#E5E5E5] bg-[#f7f7f5]" />
              ))}
            </div>
          )}
          {state.kind === 'error' && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[15px] font-semibold text-[#0A0A0A]">Ocurrió un error</p>
              <p className="mt-1 text-[13px] text-[#525252]">{state.msg}</p>
            </div>
          )}
          {state.kind === 'empty' && (
            <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
              <p className="text-[15px] font-semibold text-[#0A0A0A]">Todavía no creaste ninguna rutina</p>
              <p className="max-w-sm text-[13px] text-[#525252]">
                Creá tu primera rutina, o partí de una plantilla para ahorrar tiempo.
              </p>
              <Link
                href={`${basePath}/nueva`}
                className="flex items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-8 py-3 text-[14px] font-bold text-[var(--admin-btn-fg)]"
              >
                <Plus className="size-4" strokeWidth={2.5} />
                Nueva rutina
              </Link>
            </div>
          )}
          {state.kind === 'ready' && (
            <>
              {/* Desktop: tabla */}
              <div className="hidden md:block">
                <RutinasTable
                  rows={state.rows}
                  basePath={basePath}
                  onDuplicate={handleDuplicate}
                  onSaveAsTemplate={setSaveTemplateFor}
                  onArchive={setArchiveTarget}
                  onShare={setShareTarget}
                  duplicatingId={duplicatingId}
                  hasPlantillas={features.plantillas}
                  showCreator={isClubMode}
                  assignments={assignments}
                />
              </div>
              {/* Mobile: cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:hidden">
                {state.rows.map((r) => (
                  <RutinaCard
                    key={r.id}
                    r={r}
                    basePath={basePath}
                    onDuplicate={handleDuplicate}
                    onSaveAsTemplate={setSaveTemplateFor}
                    onArchive={setArchiveTarget}
                    onShare={setShareTarget}
                    duplicating={duplicatingId === r.id}
                    hasPlantillas={features.plantillas}
                    showCreator={isClubMode}
                    assignment={assignments[r.id]}
                  />
                ))}
              </div>
            </>
          )}

          {/* Archivadas toggle */}
          <div className="mt-6">
            <button
              type="button"
              onClick={toggleArchived}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[#525252] transition-colors hover:text-[#0A0A0A]"
            >
              {showArchived ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              Archivadas{archived && archivedForTab.length > 0 ? ` (${archivedForTab.length})` : ''}
            </button>
            {showArchived && (
              <div className="mt-3 space-y-2">
                {archivedLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="size-5 animate-spin text-[#525252]" />
                  </div>
                )}
                {!archivedLoading && archivedForTab.length === 0 && (
                  <p className="py-4 text-center text-[13px] text-[#737373]">Sin rutinas archivadas.</p>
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
                <div key={i} className="h-[140px] animate-pulse rounded-lg border border-[#E5E5E5] bg-[#f7f7f5]" />
              ))}
            </div>
          )}
          {templates.kind === 'error' && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[15px] font-semibold text-[#0A0A0A]">Ocurrió un error</p>
              <p className="mt-1 text-[13px] text-[#525252]">{templates.msg}</p>
            </div>
          )}
          {templates.kind === 'empty' && (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <div className="flex size-14 items-center justify-center rounded-lg bg-[#f0faf4]">
                <LayoutTemplate className="size-7 text-[#2a6b4a]" />
              </div>
              <p className="text-[15px] font-semibold text-[#0A0A0A]">Sin plantillas todavía</p>
              <p className="max-w-sm text-[13px] text-[#525252]">
                Guardá cualquier rutina como plantilla (con su progresión incluida) y reutilizala con
                otros atletas en dos taps. Tocá <BookmarkPlus className="inline size-3.5 -mt-0.5" /> en una rutina.
              </p>
            </div>
          )}
          {templates.kind === 'ready' && (
            <div className="space-y-7">
              {ownTemplates.length > 0 && (
                <section>
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-bold text-[#0A0A0A]">Tus plantillas</p>
                      <p className="mt-0.5 text-[12px] text-[#525252]">Tu biblioteca reutilizable queda primero.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ownTemplates.map((r) => (
                      <TemplateCard
                        key={r.id}
                        r={r}
                        basePath={basePath}
                        onUse={setUseTemplate}
                        onPreview={setPreviewTemplate}
                        onArchive={setArchiveTarget}
                        showCreator={isClubMode}
                      />
                    ))}
                  </div>
                </section>
              )}

              {bloxTemplates.length > 0 && (
                <section>
                  <div className="mb-3 rounded-lg border border-[#e3eee8] bg-[#f8fcfa] px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ef]">
                        <LayoutTemplate className="size-4 text-[#2a6b4a]" />
                      </div>
                      <div>
                        <p className="text-[15px] font-bold text-[#0A0A0A]">Plantillas BLOX</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[#525252]">
                          Bases editables para ahorrar tiempo. Miralas, adaptalas y asignalas solo si encajan con el alumno.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {bloxTemplates.map((r) => (
                      <TemplateCard
                        key={r.id}
                        r={r}
                        basePath={basePath}
                        onUse={setUseTemplate}
                        onPreview={setPreviewTemplate}
                        onArchive={setArchiveTarget}
                        showCreator={isClubMode}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Archivadas toggle */}
          <div className="mt-6">
            <button
              type="button"
              onClick={toggleArchived}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-[#525252] transition-colors hover:text-[#0A0A0A]"
            >
              {showArchived ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              Archivadas{archived && archivedForTab.length > 0 ? ` (${archivedForTab.length})` : ''}
            </button>
            {showArchived && (
              <div className="mt-3 space-y-2">
                {archivedLoading && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="size-5 animate-spin text-[#525252]" />
                  </div>
                )}
                {!archivedLoading && archivedForTab.length === 0 && (
                  <p className="py-4 text-center text-[13px] text-[#737373]">Sin plantillas archivadas.</p>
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
      {previewTemplate && (
        <TemplateDetailModal
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
          onUse={(template) => {
            setPreviewTemplate(null)
            setUseTemplate(template)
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
      {shareTarget && (
        <ShareRoutineModal
          routineId={shareTarget.id}
          routineName={shareTarget.name}
          onClose={() => setShareTarget(null)}
        />
      )}
    </div>
  )
}
