'use client'

/**
 * Testeos — jornadas de evaluación dentro de Planificaciones (solo superadmin).
 *
 * Navegación: SIN back links propios — los breadcrumbs del PanelTopbar son la
 * única navegación (useBreadcrumb). Contenedor full-width p-6, como el resto
 * del admin. Botones con los tokens --admin-btn del design system.
 *
 * Alta guiada en 4 pasos (tipo → ejercicios de esa disciplina → nombre+fecha
 * → atletas por grupo/búsqueda/todos). El dashboard permite editar nombre y
 * fecha, sumar/sacar atletas y eliminar el testeo. Cada resultado cae en el
 * motor de Marcas (test_results con test_session_id) y el PR se deriva solo.
 */

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { toast } from 'sonner'
import {
  IconActivity,
  IconArrowRight,
  IconBarbell,
  IconCalendarEvent,
  IconCheck,
  IconChevronRight,
  IconDatabaseOff,
  IconDotsVertical,
  IconFlame,
  IconLoader2,
  IconPencil,
  IconPlus,
  IconRun,
  IconSearch,
  IconTargetArrow,
  IconTrash,
  IconUserPlus,
  IconUsers,
  IconX,
} from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { listMovements, type MovementRow } from '@/lib/supabase/marcasRepo'
import {
  listTesteos,
  createTesteo,
  getTesteoDetail,
  saveTesteoResult,
  updateTesteo,
  deleteTesteo,
  addTesteoAthletes,
  removeTesteoAthlete,
  type TesteoDetail,
  type TesteoListItem,
} from '@/lib/supabase/testeosRepo'
import { parseValue, inputHint } from '@/lib/marks/test-format'
import { localDateKey } from '@/lib/timezone'
import { font, initials } from '@/components/blox-admin/programas/ui'

// ── Botones del design system ────────────────────────────────────────────────

const BTN_PRIMARY =
  'inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40'
const BTN_SECONDARY =
  'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA] disabled:cursor-not-allowed disabled:opacity-40'

// ── Disciplinas (tipo de testeo) ─────────────────────────────────────────────
// La disciplina = athlete_movements.category. Las conocidas tienen label/ícono
// lindos; cualquier otra categoría del catálogo cae a un genérico para que el
// paso "Tipo" nunca quede sin cards (root cause del "no pasa nada").

type DisciplineMeta = {
  label: string
  desc: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

const KNOWN_DISCIPLINES: Record<string, DisciplineMeta> = {
  strength: { label: 'Fuerza', desc: '1RM y levantamientos', icon: IconBarbell },
  benchmark: { label: 'CrossFit', desc: 'WODs y benchmarks', icon: IconFlame },
  hyrox: { label: 'HYROX', desc: 'Estaciones y tiempos', icon: IconActivity },
  endurance: { label: 'Resistencia', desc: 'Distancias y tiempos', icon: IconRun },
  campo: { label: 'Físico', desc: 'Sprints, saltos y tests de campo', icon: IconTargetArrow },
}
const KNOWN_ORDER = ['strength', 'benchmark', 'hyrox', 'endurance', 'campo']

function prettyCategory(key: string): string {
  if (!key || key === 'otros') return 'Otros'
  return key.charAt(0).toUpperCase() + key.slice(1)
}

function disciplineMeta(key: string): DisciplineMeta {
  return (
    KNOWN_DISCIPLINES[key] ?? {
      label: prettyCategory(key),
      desc: 'Ejercicios del catálogo',
      icon: IconTargetArrow,
    }
  )
}

function disciplineLabel(key: string | null): string {
  if (!key) return 'Testeo'
  return disciplineMeta(key).label
}

/** Categoría de un movimiento, normalizando vacío/null a 'otros'. */
function movementCategory(m: MovementRow): string {
  return m.category || 'otros'
}

/** Disciplinas realmente presentes en el catálogo, conocidas primero. */
function availableDisciplines(movements: MovementRow[]): { key: string; meta: DisciplineMeta }[] {
  const cats = Array.from(new Set(movements.map(movementCategory)))
  cats.sort((a, b) => {
    const ia = KNOWN_ORDER.indexOf(a)
    const ib = KNOWN_ORDER.indexOf(b)
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    return a.localeCompare(b)
  })
  return cats.map((key) => ({ key, meta: disciplineMeta(key) }))
}

// ── Grupos (API existente) ───────────────────────────────────────────────────

type Group = { id: string; name: string; color: string; member_count: number }
type GroupMember = { client_id: string; client_name: string }

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex w-full flex-col gap-5 p-5 pb-12 md:p-6" style={font}>
    {children}
  </div>
)

function fmtDate(iso: string): string {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Contenedor
// ═══════════════════════════════════════════════════════════════════════════

export function TesteosView({
  onExit,
  initialView = 'list',
  initialTesteoId,
}: {
  onExit: () => void
  initialView?: 'list' | 'create'
  initialTesteoId?: string
}) {
  const { trainerId, supabase } = useCoach()
  const { setItems } = useBreadcrumb()

  const [view, setView] = React.useState<'list' | 'create' | 'detail'>(
    initialTesteoId ? 'detail' : initialView,
  )
  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [movements, setMovements] = React.useState<MovementRow[]>([])
  const [testeos, setTesteos] = React.useState<TesteoListItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [schemaMissing, setSchemaMissing] = React.useState(false)
  const [detail, setDetail] = React.useState<TesteoDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)

  const refreshList = React.useCallback(async () => {
    const rows = await listTesteos(supabase, trainerId)
    setTesteos(rows)
  }, [supabase, trainerId])

  const backToList = React.useCallback(() => {
    setDetail(null)
    setView('list')
    void refreshList()
  }, [refreshList])

  // Breadcrumbs del topbar — única navegación (nada de back links inline).
  const detailName = detail?.session.name
  React.useEffect(() => {
    const base = [{ label: 'Planificaciones', onClick: onExit }]
    if (view === 'list') {
      setItems([...base, { label: 'Testeos' }])
    } else if (view === 'create') {
      setItems([...base, { label: 'Testeos', onClick: backToList }, { label: 'Nuevo testeo' }])
    } else {
      setItems([
        ...base,
        { label: 'Testeos', onClick: backToList },
        ...(detailName ? [{ label: detailName }] : []),
      ])
    }
    return () => setItems([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, detailName])

  React.useEffect(() => {
    let alive = true
    ;(async () => {
      setLoading(true)
      try {
        const [cls, movs, tst] = await Promise.all([
          listClientsByTrainer(supabase, trainerId),
          listMovements(supabase),
          listTesteos(supabase, trainerId),
        ])
        if (!alive) return
        setClients(cls)
        setMovements(movs)
        setTesteos(tst)
      } catch (e) {
        if (!alive) return
        const msg = e instanceof Error ? e.message : String(e)
        if (/test_session|test_results|does not exist|schema cache|PGRST205|42P01/i.test(msg)) {
          setSchemaMissing(true)
        } else {
          toast.error(msg || 'No se pudieron cargar los testeos')
        }
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [supabase, trainerId])

  const reloadDetail = React.useCallback(
    async (sessionId: string) => {
      setDetail(await getTesteoDetail(supabase, sessionId))
    },
    [supabase],
  )

  const openDetail = React.useCallback(
    async (sessionId: string) => {
      setView('detail')
      setDetailLoading(true)
      setDetail(null)
      try {
        await reloadDetail(sessionId)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se pudo abrir el testeo')
        setView('list')
      } finally {
        setDetailLoading(false)
      }
    },
    [reloadDetail],
  )

  // Abrir directo un testeo puntual (entrada desde afuera).
  const openedRef = React.useRef(false)
  React.useEffect(() => {
    if (initialTesteoId && !openedRef.current) {
      openedRef.current = true
      void openDetail(initialTesteoId)
    }
  }, [initialTesteoId, openDetail])

  if (loading) {
    return (
      <Shell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <IconLoader2 className="size-6 animate-spin text-[#2a6b4a]" />
        </div>
      </Shell>
    )
  }

  if (schemaMissing) {
    return (
      <Shell>
        <div className="mx-auto max-w-md rounded-xl border border-[#E7EAE6] bg-white p-6 text-center">
          <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.75} />
          <h1 className="mt-3 text-[18px] font-bold text-[#0C0E0C]">Falta correr la migración</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
            Las tablas de Testeos no existen todavía. Corré en Supabase{' '}
            <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px]">20260717120000</code>,{' '}
            <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px]">20260717130000</code> y{' '}
            <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px]">20260717140000</code>.
          </p>
        </div>
      </Shell>
    )
  }

  if (view === 'create') {
    return (
      <TesteoCreate
        movements={movements}
        clients={clients}
        supabase={supabase}
        onCancel={() => (initialView === 'create' ? onExit() : backToList())}
        onCreate={async (payload) => {
          const session = await createTesteo(supabase, {
            trainer_id: trainerId,
            created_by: trainerId,
            ...payload,
          })
          await refreshList()
          await openDetail(session.id)
        }}
      />
    )
  }

  if (view === 'detail') {
    return (
      <TesteoDashboard
        loading={detailLoading}
        detail={detail}
        clients={clients}
        supabase={supabase}
        onEdit={async (patch) => {
          if (!detail) return
          await updateTesteo(supabase, detail.session.id, patch)
          await reloadDetail(detail.session.id)
          toast.success('Testeo actualizado')
        }}
        onDelete={async () => {
          if (!detail) return
          await deleteTesteo(supabase, detail.session.id)
          toast.success('Testeo eliminado')
          backToList()
        }}
        onAddAthletes={async (ids) => {
          if (!detail) return
          await addTesteoAthletes(supabase, detail.session.id, ids)
          await reloadDetail(detail.session.id)
          toast.success(ids.length === 1 ? 'Atleta agregado' : `${ids.length} atletas agregados`)
        }}
        onRemoveAthlete={async (clientId) => {
          if (!detail) return
          await removeTesteoAthlete(supabase, detail.session.id, clientId)
          await reloadDetail(detail.session.id)
        }}
        onSave={async (clientId, movement, valueRaw, repsRaw, rpeRaw) => {
          if (!detail) return
          const value = parseValue(valueRaw, movement.measurement)
          if (value === null) {
            toast.error('Valor inválido')
            return
          }
          const reps = repsRaw.trim() ? Number(repsRaw.trim()) : null
          if (reps !== null && (!Number.isInteger(reps) || reps <= 0)) {
            toast.error('Reps inválidas')
            return
          }
          const rpe = rpeRaw.trim() ? Number(rpeRaw.trim()) : null
          if (rpe !== null && (!Number.isInteger(rpe) || rpe < 1 || rpe > 10)) {
            toast.error('RPE inválido (1 a 10)')
            return
          }
          const saved = await saveTesteoResult(supabase, {
            session_id: detail.session.id,
            client_id: clientId,
            club_id: detail.session.club_id,
            movement_id: movement.id,
            value,
            reps,
            rpe,
            recorded_at: detail.session.scheduled_date,
            entered_by: trainerId,
          })
          setDetail((prev) => {
            if (!prev) return prev
            const others = prev.results.filter(
              (r) => !(r.client_id === clientId && r.movement_id === movement.id),
            )
            return { ...prev, results: [...others, saved] }
          })
          toast.success('Guardado')
        }}
      />
    )
  }

  // ── Lista ────────────────────────────────────────────────────────────────────
  return (
    <Shell>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#0C0E0C]">Testeos</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Jornadas de evaluación. El PR de cada atleta se actualiza solo con lo que cargues.
          </p>
        </div>
        <button onClick={() => setView('create')} className={BTN_PRIMARY + ' shrink-0'}>
          <IconPlus className="size-5" strokeWidth={2.5} /> Nuevo testeo
        </button>
      </div>

      {testeos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-6 py-14 text-center">
          <IconTargetArrow className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-bold text-[#0C0E0C]">Todavía no hay testeos</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#8A928C]">
            Elegís el tipo, qué medir y a qué grupo. Después cargás lo que levantó cada atleta.
          </p>
          <button onClick={() => setView('create')} className={BTN_PRIMARY + ' mt-5'}>
            <IconPlus className="size-5" strokeWidth={2.5} /> Nuevo testeo
          </button>
        </div>
      ) : (
        <div className="grid gap-2.5">
          {testeos.map((t) => (
            <button
              key={t.id}
              onClick={() => openDetail(t.id)}
              className="flex w-full items-center gap-4 rounded-xl border border-[#E7EAE6] bg-white px-5 py-4 text-left transition-colors hover:border-[#c9d3cc] hover:bg-[#FAFBFA]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
                <IconTargetArrow className="size-5" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{t.name}</p>
                  {t.discipline && (
                    <span className="shrink-0 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                      {disciplineLabel(t.discipline)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#8A928C]">
                  <IconCalendarEvent className="size-3.5" /> {fmtDate(t.scheduled_date)}
                  <span className="text-[#C4CBC2]">·</span>
                  {t.movementCount} {t.movementCount === 1 ? 'ejercicio' : 'ejercicios'}
                  <span className="text-[#C4CBC2]">·</span>
                  {t.athleteCount} {t.athleteCount === 1 ? 'atleta' : 'atletas'}
                </p>
              </div>
              <IconChevronRight className="size-5 shrink-0 text-[#B4BBB2]" />
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// Picker de atletas (reusable: alta y "agregar atletas" del dashboard)
// ═══════════════════════════════════════════════════════════════════════════

function AthletePicker({
  clients,
  supabase,
  selected,
  setSelected,
}: {
  clients: ClientRow[]
  supabase: SupabaseClient
  selected: Set<string>
  setSelected: React.Dispatch<React.SetStateAction<Set<string>>>
}) {
  const [groups, setGroups] = React.useState<Group[]>([])
  const [q, setQ] = React.useState('')

  React.useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const { data } = await supabase.auth.getSession()
        const token = data.session?.access_token
        if (!token) return
        const res = await fetch('/api/blox-admin/groups', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const json = (await res.json()) as { groups: Group[] }
        if (alive) setGroups(json.groups ?? [])
      } catch {
        /* sin grupos: cae a selección individual */
      }
    })()
    return () => {
      alive = false
    }
  }, [supabase])

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return clients
    return clients.filter((c) => c.name.toLowerCase().includes(needle))
  }, [clients, q])

  const clientIds = React.useMemo(() => new Set(clients.map((c) => c.id)), [clients])

  async function applyGroup(group: Group) {
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) return
      const res = await fetch(`/api/blox-admin/groups/${group.id}/members`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error()
      const json = (await res.json()) as { members: GroupMember[] }
      // Sumar (no reemplazar): permite combinar grupos y ajustar a mano.
      const incoming = json.members.map((m) => m.client_id).filter((id) => clientIds.has(id))
      setSelected((prev) => new Set([...prev, ...incoming]))
      toast.success(`"${group.name}" agregado (${incoming.length})`)
    } catch {
      toast.error('No se pudieron cargar los atletas del grupo')
    }
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const allSelected = clients.length > 0 && selected.size === clients.length

  return (
    <div>
      {groups.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#A2A9A0]">
            Cargar un grupo
          </p>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => applyGroup(g)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7EAE6] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0C0E0C] transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                {g.name}
                <span className="text-[#8A928C]">{g.member_count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B4BBB2]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar atleta"
            className="w-full rounded-xl border border-[#E7EAE6] bg-white py-2.5 pl-9 pr-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </div>
        <button
          onClick={() =>
            setSelected(allSelected ? new Set() : new Set(clients.map((c) => c.id)))
          }
          className="shrink-0 rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA]"
        >
          {allSelected ? 'Limpiar' : 'Todos'}
        </button>
      </div>

      {clients.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-4 py-6 text-center text-[13px] text-[#8A928C]">
          Agregá atletas en “Mis atletas” primero.
        </p>
      ) : (
        <div className="grid max-h-[320px] gap-2 overflow-y-auto sm:grid-cols-2">
          {filtered.map((c) => {
            const on = selected.has(c.id)
            return (
              <button
                key={c.id}
                onClick={() => toggle(c.id)}
                className={
                  'flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ' +
                  (on ? 'border-[#2a6b4a] bg-[#eef7f1]' : 'border-[#E7EAE6] bg-white hover:border-[#B4BBB2]')
                }
              >
                <span
                  className={
                    'flex size-5 shrink-0 items-center justify-center rounded-md border-2 ' +
                    (on ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D8DDD6] bg-white')
                  }
                >
                  {on && <IconCheck className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#eef7f1] text-[11px] font-bold text-[#2a6b4a]">
                  {initials(c.name)}
                </span>
                <span className="truncate text-[14px] font-semibold text-[#0C0E0C]">{c.name}</span>
              </button>
            )
          })}
          {filtered.length === 0 && (
            <p className="col-span-full py-4 text-center text-[13px] text-[#8A928C]">
              Sin resultados para “{q}”.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// Alta guiada
// ═══════════════════════════════════════════════════════════════════════════

// Orden del alta: primero se define QUÉ (tipo + ejercicios + datos) y recién al
// final SE ASIGNA (como en rutinas: primero armás, después asignás).
type Step = 'type' | 'movements' | 'meta' | 'athletes'
const STEP_ORDER: Step[] = ['type', 'movements', 'meta', 'athletes']
const STEP_LABEL: Record<Step, string> = {
  type: 'Tipo',
  movements: 'Ejercicios',
  meta: 'Datos',
  athletes: 'Asignar',
}

function TesteoCreate({
  movements,
  clients,
  supabase,
  onCancel,
  onCreate,
}: {
  movements: MovementRow[]
  clients: ClientRow[]
  supabase: SupabaseClient
  onCancel: () => void
  onCreate: (payload: {
    name: string
    scheduled_date: string
    discipline: string
    movementIds: string[]
    clientIds: string[]
  }) => Promise<void>
}) {
  const [step, setStep] = React.useState<Step>('type')
  const [discipline, setDiscipline] = React.useState<string | null>(null)
  const [selMovs, setSelMovs] = React.useState<Set<string>>(new Set())
  const [selClients, setSelClients] = React.useState<Set<string>>(new Set())
  const [name, setName] = React.useState('')
  const [date, setDate] = React.useState(localDateKey(new Date()))
  const [saving, setSaving] = React.useState(false)

  const available = React.useMemo(() => availableDisciplines(movements), [movements])

  const disciplineMovs = React.useMemo(
    () => movements.filter((m) => movementCategory(m) === discipline),
    [movements, discipline],
  )

  const stepIndex = STEP_ORDER.indexOf(step)

  function pickType(key: string) {
    setDiscipline(key)
    setSelMovs(new Set())
    if (!name.trim()) setName(`Testeo de ${disciplineLabel(key).toLowerCase()}`)
    setStep('movements')
  }

  // withAthletes=false → "Guardar sin asignar" (crea la jornada vacía; se asignan
  // atletas después desde el dashboard, igual que se asigna una rutina).
  async function submit(withAthletes: boolean) {
    if (
      !discipline ||
      !name.trim() ||
      !date ||
      selMovs.size === 0 ||
      (withAthletes && selClients.size === 0)
    ) {
      return
    }
    setSaving(true)
    try {
      await onCreate({
        name: name.trim(),
        scheduled_date: date,
        discipline,
        movementIds: Array.from(selMovs),
        clientIds: withAthletes ? Array.from(selClients) : [],
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo crear el testeo')
      setSaving(false)
    }
  }

  return (
    <Shell>
      {/* Stepper + salida */}
      <div className="flex items-center gap-3">
        <div className="flex flex-1 items-center gap-2">
          {STEP_ORDER.map((s, i) => {
            const done = i < stepIndex
            const active = i === stepIndex
            return (
              <React.Fragment key={s}>
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => setStep(s)}
                  className="flex items-center gap-2 disabled:cursor-default"
                >
                  <span
                    className={
                      'flex size-6 items-center justify-center rounded-full text-[12px] font-bold ' +
                      (done
                        ? 'bg-[#2a6b4a] text-white'
                        : active
                          ? 'bg-[#eef7f1] text-[#2a6b4a] ring-2 ring-[#2a6b4a]'
                          : 'bg-[#F0F2EF] text-[#B4BBB2]')
                    }
                  >
                    {done ? <IconCheck className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span
                    className={
                      'hidden text-[12px] font-semibold sm:inline ' +
                      (active ? 'text-[#0C0E0C]' : 'text-[#B4BBB2]')
                    }
                  >
                    {STEP_LABEL[s]}
                  </span>
                </button>
                {i < STEP_ORDER.length - 1 && <div className="h-px flex-1 bg-[#E7EAE6]" />}
              </React.Fragment>
            )
          })}
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancelar"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
        >
          <IconX className="size-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Paso 1 — Tipo */}
      {step === 'type' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">¿Qué tipo de testeo?</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Definí la disciplina. Solo vas a ver los ejercicios que corresponden.
          </p>
          {available.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-6 py-12 text-center">
              <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.5} />
              <p className="mt-3 text-[15px] font-bold text-[#0C0E0C]">
                No hay ejercicios en el catálogo
              </p>
              <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-[#8A928C]">
                El catálogo de movimientos está vacío. Corré en Supabase el seed del motor de
                Marcas (<code className="rounded bg-white px-1 py-0.5 text-[12px]">20260713120000</code>)
                para poder armar testeos.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {available.map((d) => (
                <button
                  key={d.key}
                  onClick={() => pickType(d.key)}
                  className="flex items-center gap-4 rounded-xl border border-[#E7EAE6] bg-white p-4 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
                    <d.meta.icon className="size-6" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold text-[#0C0E0C]">{d.meta.label}</p>
                    <p className="truncate text-[13px] text-[#8A928C]">{d.meta.desc}</p>
                  </div>
                  <IconChevronRight className="size-5 shrink-0 text-[#B4BBB2]" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Paso 2 — Ejercicios */}
      {step === 'movements' && (
        <StepMovements
          movements={disciplineMovs}
          selected={selMovs}
          onToggle={(id) =>
            setSelMovs((prev) => {
              const n = new Set(prev)
              if (n.has(id)) n.delete(id)
              else n.add(id)
              return n
            })
          }
          onNext={() => setStep('meta')}
        />
      )}

      {/* Paso 3 — Datos (nombre + fecha) */}
      {step === 'meta' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">Nombre y fecha</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            {disciplineLabel(discipline)} · {selMovs.size} {selMovs.size === 1 ? 'ejercicio' : 'ejercicios'}
          </p>
          <div className="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Testeo de fuerza"
                className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            </div>
          </div>
          <StepFooter
            hint="Después elegís a quiénes se lo tomás"
            disabled={!name.trim() || !date}
            onNext={() => setStep('athletes')}
          />
        </div>
      )}

      {/* Paso 4 — Asignar (última: se puede crear sin asignar) */}
      {step === 'athletes' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">¿A quiénes se lo tomás?</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Todo tu grupo, una segmentación o de a uno. También podés crearlo sin asignar y sumar
            atletas después.
          </p>
          <div className="mt-5">
            <AthletePicker
              clients={clients}
              supabase={supabase}
              selected={selClients}
              setSelected={setSelClients}
            />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F2EF] pt-5">
            <span className="text-[13px] font-semibold text-[#8A928C]">
              {selClients.size} {selClients.size === 1 ? 'atleta seleccionado' : 'atletas seleccionados'}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => void submit(false)} disabled={saving} className={BTN_SECONDARY}>
                Guardar sin asignar
              </button>
              <button
                onClick={() => void submit(true)}
                disabled={saving || selClients.size === 0}
                className={BTN_PRIMARY}
              >
                {saving ? <IconLoader2 className="size-4 animate-spin" /> : <IconTargetArrow className="size-4" />}
                Crear testeo
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}

function StepMovements({
  movements,
  selected,
  onToggle,
  onNext,
}: {
  movements: MovementRow[]
  selected: Set<string>
  onToggle: (id: string) => void
  onNext: () => void
}) {
  const [q, setQ] = React.useState('')
  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return movements
    return movements.filter((m) => m.name.toLowerCase().includes(needle))
  }, [movements, q])

  return (
    <div>
      <h1 className="text-[22px] font-bold text-[#0C0E0C]">¿Qué vas a medir?</h1>
      <p className="mt-1 text-[14px] text-[#8A928C]">Elegí los ejercicios de esta jornada.</p>

      {movements.length > 8 && (
        <div className="relative mt-5 max-w-md">
          <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B4BBB2]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar ejercicio"
            className="w-full rounded-xl border border-[#E7EAE6] bg-white py-2.5 pl-9 pr-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </div>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((m) => {
          const on = selected.has(m.id)
          return (
            <button
              key={m.id}
              onClick={() => onToggle(m.id)}
              className={
                'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ' +
                (on ? 'border-[#2a6b4a] bg-[#eef7f1]' : 'border-[#E7EAE6] bg-white hover:border-[#B4BBB2]')
              }
            >
              <span
                className={
                  'flex size-5 shrink-0 items-center justify-center rounded-md border-2 ' +
                  (on ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D8DDD6] bg-white')
                }
              >
                {on && <IconCheck className="size-3.5" strokeWidth={3} />}
              </span>
              <span className="text-[14px] font-semibold text-[#0C0E0C]">{m.name}</span>
            </button>
          )
        })}
      </div>

      <StepFooter
        hint={`${selected.size} ${selected.size === 1 ? 'ejercicio elegido' : 'ejercicios elegidos'}`}
        disabled={selected.size === 0}
        onNext={onNext}
      />
    </div>
  )
}

function StepFooter({
  hint,
  disabled,
  onNext,
}: {
  hint: string
  disabled: boolean
  onNext: () => void
}) {
  return (
    <div className="mt-8 flex items-center justify-between border-t border-[#F0F2EF] pt-5">
      <span className="text-[13px] font-semibold text-[#8A928C]">{hint}</span>
      <button onClick={onNext} disabled={disabled} className={BTN_PRIMARY}>
        Siguiente <IconArrowRight className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// Dashboard de la jornada
// ═══════════════════════════════════════════════════════════════════════════

function TesteoDashboard({
  loading,
  detail,
  clients,
  supabase,
  onEdit,
  onDelete,
  onAddAthletes,
  onRemoveAthlete,
  onSave,
}: {
  loading: boolean
  detail: TesteoDetail | null
  clients: ClientRow[]
  supabase: SupabaseClient
  onEdit: (patch: { name?: string; scheduled_date?: string }) => Promise<void>
  onDelete: () => Promise<void>
  onAddAthletes: (clientIds: string[]) => Promise<void>
  onRemoveAthlete: (clientId: string) => Promise<void>
  onSave: (
    clientId: string,
    movement: MovementRow,
    valueRaw: string,
    repsRaw: string,
    rpeRaw: string,
  ) => Promise<void>
}) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [editOpen, setEditOpen] = React.useState(false)
  const [addOpen, setAddOpen] = React.useState(false)
  const [confirmDelete, setConfirmDelete] = React.useState(false)

  if (loading || !detail) {
    return (
      <Shell>
        <div className="flex min-h-[40vh] items-center justify-center">
          <IconLoader2 className="size-6 animate-spin text-[#2a6b4a]" />
        </div>
      </Shell>
    )
  }

  const { session, movements, athletes, results } = detail
  const key = (c: string, m: string) => `${c}:${m}`
  const resultMap = new Map(results.map((r) => [key(r.client_id, r.movement_id), r]))
  const assigned = new Set(athletes.map((a) => a.id))
  const addable = clients.filter((c) => !assigned.has(c.id))

  return (
    <Shell>
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[24px] font-bold text-[#0C0E0C]">{session.name}</h1>
            {session.discipline && (
              <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-bold text-[#2a6b4a]">
                {disciplineLabel(session.discipline)}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] text-[#8A928C]">
            <IconCalendarEvent className="size-4" /> {fmtDate(session.scheduled_date)}
            <span className="text-[#C4CBC2]">·</span>
            {movements.length} {movements.length === 1 ? 'ejercicio' : 'ejercicios'}
            <span className="text-[#C4CBC2]">·</span>
            <IconUsers className="size-4" /> {athletes.length}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => setAddOpen(true)} className={BTN_SECONDARY}>
            <IconUserPlus className="size-4" strokeWidth={2.25} /> Agregar atletas
          </button>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Más acciones"
              className="flex size-10 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#667069] transition-colors hover:bg-[#FAFBFA]"
            >
              <IconDotsVertical className="size-5" strokeWidth={2} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-[#E7EAE6] bg-white py-1 shadow-lg">
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      setEditOpen(true)
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBFA]"
                  >
                    <IconPencil className="size-4 text-[#667069]" strokeWidth={2} /> Editar
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      setConfirmDelete(true)
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
                  >
                    <IconTrash className="size-4" strokeWidth={2} /> Eliminar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabla */}
      {athletes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-6 py-12 text-center">
          <IconUsers className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-bold text-[#0C0E0C]">Sin atletas asignados</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#8A928C]">
            Sumá un grupo o atletas sueltos para empezar a cargar resultados.
          </p>
          <button onClick={() => setAddOpen(true)} className={BTN_PRIMARY + ' mt-5'}>
            <IconUserPlus className="size-5" strokeWidth={2.25} /> Agregar atletas
          </button>
        </div>
      ) : movements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-6 py-12 text-center text-[14px] text-[#8A928C]">
          Este testeo no tiene ejercicios.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E7EAE6] bg-white">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E7EAE6] bg-[#FAFBFA]">
                <th className="sticky left-0 z-10 bg-[#FAFBFA] px-4 py-3 text-[12px] font-bold uppercase tracking-wide text-[#8A928C]">
                  Atleta
                </th>
                {movements.map((m) => (
                  <th
                    key={m.id}
                    className="min-w-[190px] px-4 py-3 text-[12px] font-bold uppercase tracking-wide text-[#8A928C]"
                  >
                    {m.name}
                  </th>
                ))}
                <th className="w-12 px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {athletes.map((a) => (
                <tr key={a.id} className="group border-b border-[#F0F2EF] last:border-0">
                  <td className="sticky left-0 z-10 bg-white px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eef7f1] text-[12px] font-bold text-[#2a6b4a]">
                        {initials(a.name)}
                      </span>
                      <span className="truncate text-[14px] font-semibold text-[#0C0E0C]">{a.name}</span>
                    </div>
                  </td>
                  {movements.map((m) => (
                    <td key={m.id} className="px-4 py-2.5">
                      <ResultCell
                        movement={m}
                        existing={resultMap.get(key(a.id, m.id)) ?? null}
                        onSave={(v, r, rpe) => onSave(a.id, m, v, r, rpe)}
                      />
                    </td>
                  ))}
                  <td className="px-2 py-2.5 text-right">
                    <button
                      onClick={() => void onRemoveAthlete(a.id)}
                      aria-label={`Sacar a ${a.name} del testeo`}
                      title="Sacar del testeo"
                      className="flex size-8 items-center justify-center rounded-lg text-[#C4CBC2] opacity-0 transition-[color,opacity] hover:bg-[#fef2f2] hover:text-[#b91c1c] focus:opacity-100 group-hover:opacity-100"
                    >
                      <IconX className="size-4" strokeWidth={2.5} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: editar */}
      {editOpen && (
        <EditTesteoModal
          initialName={session.name}
          initialDate={session.scheduled_date}
          onClose={() => setEditOpen(false)}
          onSave={async (patch) => {
            await onEdit(patch)
            setEditOpen(false)
          }}
        />
      )}

      {/* Modal: agregar atletas */}
      {addOpen && (
        <AddAthletesModal
          clients={addable}
          supabase={supabase}
          onClose={() => setAddOpen(false)}
          onAdd={async (ids) => {
            await onAddAthletes(ids)
            setAddOpen(false)
          }}
        />
      )}

      {/* Modal: confirmar eliminación */}
      {confirmDelete && (
        <ModalShell onClose={() => setConfirmDelete(false)}>
          <h2 className="text-[17px] font-bold text-[#0C0E0C]">¿Eliminar este testeo?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#667069]">
            Se elimina la jornada “{session.name}”. Las marcas ya cargadas de los atletas no se
            pierden.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(false)} className={BTN_SECONDARY}>
              Cancelar
            </button>
            <button
              onClick={() => void onDelete()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#991b1b]"
            >
              <IconTrash className="size-4" strokeWidth={2.25} /> Eliminar
            </button>
          </div>
        </ModalShell>
      )}
    </Shell>
  )
}

// ── Modales ──────────────────────────────────────────────────────────────────

function ModalShell({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={font}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-5 sm:p-6">{children}</div>
    </div>
  )
}

function EditTesteoModal({
  initialName,
  initialDate,
  onClose,
  onSave,
}: {
  initialName: string
  initialDate: string
  onClose: () => void
  onSave: (patch: { name?: string; scheduled_date?: string }) => Promise<void>
}) {
  const [name, setName] = React.useState(initialName)
  const [date, setDate] = React.useState(initialDate)
  const [saving, setSaving] = React.useState(false)

  async function submit() {
    if (!name.trim()) return
    setSaving(true)
    try {
      await onSave({ name: name.trim(), scheduled_date: date })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar')
      setSaving(false)
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-[17px] font-bold text-[#0C0E0C]">Editar testeo</h2>
      <div className="mt-4 grid gap-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Nombre</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className={BTN_SECONDARY}>
          Cancelar
        </button>
        <button onClick={submit} disabled={!name.trim() || saving} className={BTN_PRIMARY}>
          {saving ? <IconLoader2 className="size-4 animate-spin" /> : <IconCheck className="size-4" strokeWidth={2.5} />}
          Guardar
        </button>
      </div>
    </ModalShell>
  )
}

function AddAthletesModal({
  clients,
  supabase,
  onClose,
  onAdd,
}: {
  clients: ClientRow[]
  supabase: SupabaseClient
  onClose: () => void
  onAdd: (clientIds: string[]) => Promise<void>
}) {
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [saving, setSaving] = React.useState(false)

  async function submit() {
    if (selected.size === 0) return
    setSaving(true)
    try {
      await onAdd(Array.from(selected))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron agregar')
      setSaving(false)
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-[17px] font-bold text-[#0C0E0C]">Agregar atletas</h2>
      <p className="mt-1 text-[13px] text-[#8A928C]">
        Un grupo entero, de a uno con el buscador, o todos juntos.
      </p>
      <div className="mt-4">
        {clients.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] px-4 py-6 text-center text-[13px] text-[#8A928C]">
            Todos tus atletas ya están en este testeo.
          </p>
        ) : (
          <AthletePicker
            clients={clients}
            supabase={supabase}
            selected={selected}
            setSelected={setSelected}
          />
        )}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className={BTN_SECONDARY}>
          Cancelar
        </button>
        <button onClick={submit} disabled={selected.size === 0 || saving} className={BTN_PRIMARY}>
          {saving ? (
            <IconLoader2 className="size-4 animate-spin" />
          ) : (
            <IconUserPlus className="size-4" strokeWidth={2.25} />
          )}
          Agregar{selected.size > 0 ? ` (${selected.size})` : ''}
        </button>
      </div>
    </ModalShell>
  )
}

// ── Celda de resultado ───────────────────────────────────────────────────────

function ResultCell({
  movement,
  existing,
  onSave,
}: {
  movement: MovementRow
  existing: { value: number; reps: number | null; rpe: number | null } | null
  onSave: (valueRaw: string, repsRaw: string, rpeRaw: string) => Promise<void>
}) {
  const showReps = movement.measurement === 'weight_kg'
  const [value, setValue] = React.useState(existing ? String(existing.value) : '')
  const [reps, setReps] = React.useState(existing?.reps != null ? String(existing.reps) : '')
  const [rpe, setRpe] = React.useState(existing?.rpe != null ? String(existing.rpe) : '')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    setValue(existing ? String(existing.value) : '')
    setReps(existing?.reps != null ? String(existing.reps) : '')
    setRpe(existing?.rpe != null ? String(existing.rpe) : '')
  }, [existing])

  const savedValue = existing ? String(existing.value) : ''
  const savedReps = existing?.reps != null ? String(existing.reps) : ''
  const savedRpe = existing?.rpe != null ? String(existing.rpe) : ''
  const dirty = value.trim() !== savedValue || reps.trim() !== savedReps || rpe.trim() !== savedRpe
  const canSave = value.trim().length > 0 && dirty && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      await onSave(value, reps, rpe)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={inputHint(movement.measurement)}
        inputMode="decimal"
        className="w-[72px] rounded-lg border border-[#E7EAE6] bg-white px-2.5 py-1.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
      />
      {showReps && (
        <>
          <span className="text-[13px] text-[#B4BBB2]">×</span>
          <input
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="reps"
            inputMode="numeric"
            className="w-[58px] rounded-lg border border-[#E7EAE6] bg-white px-2.5 py-1.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </>
      )}
      <span className="text-[11px] font-semibold text-[#B4BBB2]">RPE</span>
      <input
        value={rpe}
        onChange={(e) => setRpe(e.target.value)}
        placeholder="1-10"
        inputMode="numeric"
        title="Esfuerzo percibido (1-10, opcional)"
        className="w-[52px] rounded-lg border border-[#E7EAE6] bg-white px-2.5 py-1.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
      />
      <button
        onClick={save}
        disabled={!canSave}
        title="Guardar"
        className={
          'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ' +
          (canSave
            ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]'
            : existing && !dirty
              ? 'bg-[#eef7f1] text-[#2a6b4a]'
              : 'bg-[#F0F2EF] text-[#B4BBB2]')
        }
      >
        {saving ? <IconLoader2 className="size-4 animate-spin" /> : <IconCheck className="size-4" strokeWidth={2.5} />}
      </button>
    </div>
  )
}
