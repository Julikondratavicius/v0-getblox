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
  IconChevronLeft,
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
  'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-4 text-[14px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FAFBFA] disabled:cursor-not-allowed disabled:opacity-40'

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
        <div className="mx-auto max-w-md rounded-xl border border-[#E5E5E5] bg-white p-6 text-center">
          <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.75} />
          <h1 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Falta correr la migración</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
            Las tablas de Testeos no existen todavía. Corré en Supabase{' '}
            <code className="rounded bg-[#FAFAFA] px-1 py-0.5 text-[12px]">20260717120000</code>,{' '}
            <code className="rounded bg-[#FAFAFA] px-1 py-0.5 text-[12px]">20260717130000</code> y{' '}
            <code className="rounded bg-[#FAFAFA] px-1 py-0.5 text-[12px]">20260717140000</code>.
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
        onSave={async (clientId, movement, valueRaw, repsRaw) => {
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
          const previous = detail.results.find(
            (result) => result.client_id === clientId && result.movement_id === movement.id,
          )
          const saved = await saveTesteoResult(supabase, {
            session_id: detail.session.id,
            client_id: clientId,
            club_id: detail.session.club_id,
            movement_id: movement.id,
            value,
            reps,
            // La carga rápida no edita RPE. Si ya existía, lo preservamos para
            // que una corrección de marca no borre información del detalle.
            rpe: previous?.rpe ?? null,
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
        }}
      />
    )
  }

  // ── Lista ────────────────────────────────────────────────────────────────────
  return (
    <Shell>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold text-[#0A0A0A]">Testeos</h1>
          <p className="mt-1 text-[14px] text-[#737373]">
            Jornadas de evaluación. El PR de cada atleta se actualiza solo con lo que cargues.
          </p>
        </div>
        <button onClick={() => setView('create')} className={BTN_PRIMARY + ' shrink-0'}>
          <IconPlus className="size-5" strokeWidth={2.5} /> Nuevo testeo
        </button>
      </div>

      {testeos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-6 py-14 text-center">
          <IconTargetArrow className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-bold text-[#0A0A0A]">Todavía no hay testeos</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#737373]">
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
              className="flex w-full items-center gap-4 rounded-xl border border-[#E5E5E5] bg-white px-5 py-4 text-left transition-colors hover:border-[#c9d3cc] hover:bg-[#FAFBFA]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
                <IconTargetArrow className="size-5" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-bold text-[#0A0A0A]">{t.name}</p>
                  {t.discipline && (
                    <span className="shrink-0 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                      {disciplineLabel(t.discipline)}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#737373]">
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
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E5E5] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0A0A0A] transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                {g.name}
                <span className="text-[#737373]">{g.member_count}</span>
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
            className="w-full rounded-xl border border-[#E5E5E5] bg-white py-2.5 pl-9 pr-3 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
          />
        </div>
        <button
          onClick={() =>
            setSelected(allSelected ? new Set() : new Set(clients.map((c) => c.id)))
          }
          className="shrink-0 rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[13px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FAFBFA]"
        >
          {allSelected ? 'Limpiar' : 'Todos'}
        </button>
      </div>

      {clients.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-4 py-6 text-center text-[13px] text-[#737373]">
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
                  (on ? 'border-[#2a6b4a] bg-[#eef7f1]' : 'border-[#E5E5E5] bg-white hover:border-[#B4BBB2]')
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
                <span className="truncate text-[14px] font-semibold text-[#0A0A0A]">{c.name}</span>
              </button>
            )
          })}
          {filtered.length === 0 && (
            <p className="col-span-full py-4 text-center text-[13px] text-[#737373]">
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
                      (active ? 'text-[#0A0A0A]' : 'text-[#B4BBB2]')
                    }
                  >
                    {STEP_LABEL[s]}
                  </span>
                </button>
                {i < STEP_ORDER.length - 1 && <div className="h-px flex-1 bg-[#E5E5E5]" />}
              </React.Fragment>
            )
          })}
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancelar"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#737373] transition-colors hover:text-[#0A0A0A]"
        >
          <IconX className="size-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Paso 1 — Tipo */}
      {step === 'type' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0A0A0A]">¿Qué tipo de testeo?</h1>
          <p className="mt-1 text-[14px] text-[#737373]">
            Definí la disciplina. Solo vas a ver los ejercicios que corresponden.
          </p>
          {available.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-6 py-12 text-center">
              <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.5} />
              <p className="mt-3 text-[15px] font-bold text-[#0A0A0A]">
                No hay ejercicios en el catálogo
              </p>
              <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-[#737373]">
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
                  className="flex items-center gap-4 rounded-xl border border-[#E5E5E5] bg-white p-4 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
                    <d.meta.icon className="size-6" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold text-[#0A0A0A]">{d.meta.label}</p>
                    <p className="truncate text-[13px] text-[#737373]">{d.meta.desc}</p>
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
          <h1 className="text-[22px] font-bold text-[#0A0A0A]">Nombre y fecha</h1>
          <p className="mt-1 text-[14px] text-[#737373]">
            {disciplineLabel(discipline)} · {selMovs.size} {selMovs.size === 1 ? 'ejercicio' : 'ejercicios'}
          </p>
          <div className="mt-6 grid max-w-2xl gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0A0A0A]">Nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Testeo de fuerza"
                className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0A0A0A]">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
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
          <h1 className="text-[22px] font-bold text-[#0A0A0A]">¿A quiénes se lo tomás?</h1>
          <p className="mt-1 text-[14px] text-[#737373]">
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
            <span className="text-[13px] font-semibold text-[#737373]">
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
      <h1 className="text-[22px] font-bold text-[#0A0A0A]">¿Qué vas a medir?</h1>
      <p className="mt-1 text-[14px] text-[#737373]">Elegí los ejercicios de esta jornada.</p>

      {movements.length > 8 && (
        <div className="relative mt-5 max-w-md">
          <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B4BBB2]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar ejercicio"
            className="w-full rounded-xl border border-[#E5E5E5] bg-white py-2.5 pl-9 pr-3 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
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
                (on ? 'border-[#2a6b4a] bg-[#eef7f1]' : 'border-[#E5E5E5] bg-white hover:border-[#B4BBB2]')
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
              <span className="text-[14px] font-semibold text-[#0A0A0A]">{m.name}</span>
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
      <span className="text-[13px] font-semibold text-[#737373]">{hint}</span>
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
  const assigned = new Set(athletes.map((a) => a.id))
  const addable = clients.filter((c) => !assigned.has(c.id))

  return (
    <Shell>
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[24px] font-bold text-[#0A0A0A]">{session.name}</h1>
            {session.discipline && (
              <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-bold text-[#2a6b4a]">
                {disciplineLabel(session.discipline)}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] text-[#737373]">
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
              className="flex size-10 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:bg-[#FAFBFA]"
            >
              <IconDotsVertical className="size-5" strokeWidth={2} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white py-1 shadow-lg">
                  <button
                    onClick={() => {
                      setMenuOpen(false)
                      setEditOpen(true)
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0A0A0A] hover:bg-[#FAFBFA]"
                  >
                    <IconPencil className="size-4 text-[#525252]" strokeWidth={2} /> Editar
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

      {/* Carga por estación: un ejercicio a la vez, todos los atletas. */}
      {athletes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-6 py-12 text-center">
          <IconUsers className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-bold text-[#0A0A0A]">Sin atletas asignados</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#737373]">
            Sumá un grupo o atletas sueltos para empezar a cargar resultados.
          </p>
          <button onClick={() => setAddOpen(true)} className={BTN_PRIMARY + ' mt-5'}>
            <IconUserPlus className="size-5" strokeWidth={2.25} /> Agregar atletas
          </button>
        </div>
      ) : movements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-6 py-12 text-center text-[14px] text-[#737373]">
          Este testeo no tiene ejercicios.
        </div>
      ) : (
        <ResultsWorkspace
          movements={movements}
          athletes={athletes}
          results={results}
          onSave={onSave}
          onRemoveAthlete={onRemoveAthlete}
        />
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
          <h2 className="text-[17px] font-bold text-[#0A0A0A]">¿Eliminar este testeo?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#525252]">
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
      <h2 className="text-[17px] font-bold text-[#0A0A0A]">Editar testeo</h2>
      <div className="mt-4 grid gap-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#0A0A0A]">Nombre</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#0A0A0A]">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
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
      <h2 className="text-[17px] font-bold text-[#0A0A0A]">Agregar atletas</h2>
      <p className="mt-1 text-[13px] text-[#737373]">
        Un grupo entero, de a uno con el buscador, o todos juntos.
      </p>
      <div className="mt-4">
        {clients.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFAFA] px-4 py-6 text-center text-[13px] text-[#737373]">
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

// ── Carga de resultados por estación ─────────────────────────────────────────

function ResultsWorkspace({
  movements,
  athletes,
  results,
  onSave,
  onRemoveAthlete,
}: {
  movements: MovementRow[]
  athletes: TesteoDetail['athletes']
  results: TesteoDetail['results']
  onSave: (
    clientId: string,
    movement: MovementRow,
    valueRaw: string,
    repsRaw: string,
  ) => Promise<void>
  onRemoveAthlete: (clientId: string) => Promise<void>
}) {
  const [selectedId, setSelectedId] = React.useState(movements[0]?.id ?? '')

  const selectedIndex = Math.max(
    0,
    movements.findIndex((movement) => movement.id === selectedId),
  )
  const movement = movements[selectedIndex]
  if (!movement) return null

  const resultKey = (clientId: string, movementId: string) => `${clientId}:${movementId}`
  const resultMap = new Map(
    results.map((result) => [resultKey(result.client_id, result.movement_id), result]),
  )
  const completedForMovement = athletes.filter((athlete) =>
    resultMap.has(resultKey(athlete.id, movement.id)),
  ).length
  const assignedIds = new Set(athletes.map((athlete) => athlete.id))
  const movementIds = new Set(movements.map((item) => item.id))
  const completedTotal = results.filter(
    (result) => assignedIds.has(result.client_id) && movementIds.has(result.movement_id),
  ).length
  const totalExpected = athletes.length * movements.length
  const progress = totalExpected > 0 ? Math.min(100, (completedTotal / totalExpected) * 100) : 0

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      <div className="border-b border-[#E5E5E5] bg-[#FAFBFA] px-4 py-4 sm:px-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#7B857E]">
              Carga de resultados
            </p>
            <p className="mt-1 text-[13px] text-[#525252]">
              Completá una estación para todos y después avanzá a la siguiente.
            </p>
          </div>
          <p className="shrink-0 text-[12px] font-bold text-[#2a6b4a]">
            {completedTotal} de {totalExpected}
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E5E5E5]">
          <div className="h-full rounded-full bg-[#3DB870]" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border-b border-[#E5E5E5] bg-[#FBFCFB] p-4 lg:border-b-0 lg:border-r">
          <label className="block lg:hidden">
            <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Ejercicio</span>
            <select
              value={movement.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className="h-11 w-full rounded-xl border border-[#DDE2DC] bg-white px-3 text-[14px] font-semibold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
            >
              {movements.map((item, index) => (
                <option key={item.id} value={item.id}>
                  {index + 1}. {item.name}
                </option>
              ))}
            </select>
          </label>

          <div className="hidden lg:block">
            <p className="px-2 text-[12px] font-bold uppercase tracking-wide text-[#737373]">
              Ejercicios
            </p>
            <nav
              className="mt-2 max-h-[560px] space-y-1 overflow-y-auto pr-1"
              aria-label="Ejercicios del testeo"
            >
              {movements.map((item, index) => {
                const completed = athletes.filter((athlete) =>
                  resultMap.has(resultKey(athlete.id, item.id)),
                ).length
                const active = item.id === movement.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    aria-current={active ? 'step' : undefined}
                    className={
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-[background-color,color,transform] active:scale-[0.99] ' +
                      (active ? 'bg-[#EAF6EE] text-[#174D31]' : 'text-[#4F5A53] hover:bg-white')
                    }
                  >
                    <span
                      className={
                        'flex size-7 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold ' +
                        (completed === athletes.length
                          ? 'bg-[#DDF3E5] text-[#237A4B]'
                          : active
                            ? 'bg-white text-[#2a6b4a]'
                            : 'bg-[#EFF1EE] text-[#7B857E]')
                      }
                    >
                      {completed === athletes.length ? (
                        <IconCheck className="size-4" strokeWidth={2.5} />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{item.name}</span>
                      <span className="mt-0.5 block text-[11px] opacity-70">
                        {completed}/{athletes.length} atletas
                      </span>
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-2 border-b border-[#F0F2EF] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <p className="text-[12px] font-bold text-[#2a6b4a]">
                Ejercicio {selectedIndex + 1} de {movements.length}
              </p>
              <h2 className="mt-0.5 text-[20px] font-bold text-[#0A0A0A]">{movement.name}</h2>
              <p className="mt-1 text-[12px] text-[#737373]">
                {resultFieldLabel(movement.measurement)}
              </p>
            </div>
            <span className="w-fit rounded-full bg-[#F0F7F2] px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a]">
              {completedForMovement}/{athletes.length} cargados
            </span>
          </div>

          <div className="divide-y divide-[#F0F2EF]">
            {athletes.map((athlete) => (
              <div key={athlete.id} className="px-4 py-4 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eef7f1] text-[12px] font-bold text-[#2a6b4a]">
                    {initials(athlete.name)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-[#0A0A0A]">
                    {athlete.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onRemoveAthlete(athlete.id)}
                    aria-label={`Sacar a ${athlete.name} del testeo`}
                    title="Sacar del testeo"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#B4BBB2] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                  >
                    <IconX className="size-4" strokeWidth={2.5} />
                  </button>
                </div>
                <div className="mt-3 sm:ml-[46px]">
                  <ResultCell
                    movement={movement}
                    existing={resultMap.get(resultKey(athlete.id, movement.id)) ?? null}
                    onSave={(value, reps) => onSave(athlete.id, movement, value, reps)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#E5E5E5] bg-[#FBFCFB] px-4 py-3 sm:px-5">
            <button
              type="button"
              disabled={selectedIndex === 0}
              onClick={() => setSelectedId(movements[selectedIndex - 1]?.id ?? movement.id)}
              className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-bold text-[#4F5A53] transition-colors hover:bg-white disabled:opacity-30"
            >
              <IconChevronLeft className="size-4" strokeWidth={2.5} /> Anterior
            </button>
            <button
              type="button"
              disabled={selectedIndex === movements.length - 1}
              onClick={() => setSelectedId(movements[selectedIndex + 1]?.id ?? movement.id)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-30"
            >
              Siguiente <IconChevronRight className="size-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function resultFieldLabel(measurement: string): string {
  const labels: Record<string, string> = {
    weight_kg: 'Carga en kilos y repeticiones',
    time_seconds: 'Tiempo',
    reps: 'Repeticiones',
    cm: 'Altura o distancia en centímetros',
    level: 'Nivel alcanzado',
    distance_m: 'Distancia en metros',
  }
  return labels[measurement] ?? 'Resultado'
}

function ResultCell({
  movement,
  existing,
  onSave,
}: {
  movement: MovementRow
  existing: { value: number; reps: number | null } | null
  onSave: (valueRaw: string, repsRaw: string) => Promise<void>
}) {
  const showReps = movement.measurement === 'weight_kg'
  const [value, setValue] = React.useState(existing ? String(existing.value) : '')
  const [reps, setReps] = React.useState(existing?.reps != null ? String(existing.reps) : '')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    setValue(existing ? String(existing.value) : '')
    setReps(existing?.reps != null ? String(existing.reps) : '')
  }, [existing])

  const savedValue = existing ? String(existing.value) : ''
  const savedReps = existing?.reps != null ? String(existing.reps) : ''
  const dirty = value.trim() !== savedValue || reps.trim() !== savedReps
  const canSave = value.trim().length > 0 && dirty && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      await onSave(value, reps)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <label className="block min-w-0 flex-1 sm:max-w-56">
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#737373]">
          {showReps ? 'Carga' : 'Resultado'}
        </span>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void save()
          }}
          placeholder={inputHint(movement.measurement)}
          inputMode="decimal"
          className="h-11 w-full rounded-xl border border-[#DDE2DC] bg-white px-3 text-[15px] font-semibold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
        />
      </label>
      {showReps && (
        <label className="block min-w-0 flex-1 sm:max-w-36">
          <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#737373]">
            Repeticiones
          </span>
          <input
            value={reps}
            onChange={(event) => setReps(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void save()
            }}
            placeholder="Ej. 3"
            inputMode="numeric"
            className="h-11 w-full rounded-xl border border-[#DDE2DC] bg-white px-3 text-[15px] font-semibold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
          />
        </label>
      )}
      <button
        type="button"
        onClick={() => void save()}
        disabled={!canSave}
        aria-label={`Guardar resultado de ${movement.name}`}
        className={
          'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-[13px] font-bold transition-[background-color,transform] active:scale-[0.98] ' +
          (canSave
            ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]'
            : existing && !dirty
              ? 'bg-[#eef7f1] text-[#2a6b4a]'
              : 'bg-[#F0F2EF] text-[#B4BBB2]')
        }
      >
        {saving ? (
          <IconLoader2 className="size-4 animate-spin" />
        ) : (
          <IconCheck className="size-4" strokeWidth={2.5} />
        )}
        {existing && !dirty ? 'Guardado' : 'Guardar'}
      </button>
    </div>
  )
}
