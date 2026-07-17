'use client'

/**
 * Testeos — jornadas de evaluación dentro de Planificaciones (solo superadmin).
 *
 * Se llega desde "Nueva planificación" → carta "Testeo". El alta es un flujo
 * guiado, un paso por pantalla, que acompaña al coach:
 *   1) Tipo de testeo (disciplina) → scopea los ejercicios elegibles.
 *   2) Qué se mide → solo ejercicios de esa disciplina.
 *   3) A quiénes → un grupo de atletas (no todo el plantel).
 *   4) Nombre + fecha → crea la jornada.
 *
 * El dashboard (detalle) carga peso + reps por celda; cada carga cae en el motor
 * de Marcas (test_results con test_session_id) y el PR se deriva solo.
 */

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { toast } from 'sonner'
import {
  IconArrowLeft,
  IconArrowRight,
  IconLoader2,
  IconPlus,
  IconTargetArrow,
  IconCheck,
  IconChevronRight,
  IconCalendarEvent,
  IconDatabaseOff,
  IconBarbell,
  IconFlame,
  IconActivity,
  IconRun,
  IconUsers,
  IconSearch,
} from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { listMovements, type MovementRow } from '@/lib/supabase/marcasRepo'
import {
  listTesteos,
  createTesteo,
  getTesteoDetail,
  saveTesteoResult,
  type TesteoDetail,
  type TesteoListItem,
} from '@/lib/supabase/testeosRepo'
import { parseValue, inputHint } from '@/lib/marks/test-format'
import { localDateKey } from '@/lib/timezone'
import { font, initials } from '@/components/blox-admin/programas/ui'

// ── Disciplinas (tipo de testeo) ─────────────────────────────────────────────
// Cada una scopea el catálogo por athlete_movements.category. Un testeo es de
// UNA disciplina → no se mezcla media maratón con Fran.

type Discipline = {
  key: string // = athlete_movements.category
  label: string
  desc: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

const DISCIPLINES: Discipline[] = [
  { key: 'strength', label: 'Fuerza', desc: '1RM y levantamientos', icon: IconBarbell },
  { key: 'benchmark', label: 'CrossFit', desc: 'WODs y benchmarks', icon: IconFlame },
  { key: 'hyrox', label: 'HYROX', desc: 'Estaciones y tiempos', icon: IconActivity },
  { key: 'endurance', label: 'Resistencia', desc: 'Distancias y tiempos', icon: IconRun },
  { key: 'campo', label: 'Físico', desc: 'Sprints, saltos y tests de campo', icon: IconTargetArrow },
]

function disciplineLabel(key: string | null): string {
  return DISCIPLINES.find((d) => d.key === key)?.label ?? 'Testeo'
}

// ── Grupos (API existente) ───────────────────────────────────────────────────

type Group = { id: string; name: string; color: string; member_count: number }
type GroupMember = { client_id: string; client_name: string }

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6" style={font}>
    {children}
  </div>
)

const BackLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    onClick={onClick}
    className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
  >
    <IconArrowLeft className="size-4" /> {label}
  </button>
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

  const openDetail = React.useCallback(
    async (sessionId: string) => {
      setView('detail')
      setDetailLoading(true)
      setDetail(null)
      try {
        setDetail(await getTesteoDetail(supabase, sessionId))
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se pudo abrir el testeo')
        setView('list')
      } finally {
        setDetailLoading(false)
      }
    },
    [supabase],
  )

  // Abrir directo un testeo puntual (entrada desde la home de Planificaciones).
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
        <BackLink label="Volver a Planificaciones" onClick={onExit} />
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
        onCancel={() => (initialView === 'create' ? onExit() : setView('list'))}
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
        onBack={() => {
          setDetail(null)
          setView('list')
          void refreshList()
        }}
        onSave={async (clientId, movement, valueRaw, repsRaw) => {
          if (!detail) return
          const value = parseValue(valueRaw, movement.measurement)
          if (value === null) {
            toast.error('Valor inválido')
            return
          }
          const reps = repsRaw.trim() ? parseInt(repsRaw, 10) : null
          if (reps !== null && (!Number.isFinite(reps) || reps <= 0)) {
            toast.error('Reps inválidas')
            return
          }
          const saved = await saveTesteoResult(supabase, {
            session_id: detail.session.id,
            client_id: clientId,
            club_id: detail.session.club_id,
            movement_id: movement.id,
            value,
            reps,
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
      <BackLink label="Volver a Planificaciones" onClick={onExit} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">Testeos</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Jornadas de evaluación. El PR de cada atleta se actualiza solo con lo que cargues.
          </p>
        </div>
        <button
          onClick={() => setView('create')}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#173d2b] px-4 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233]"
        >
          <IconPlus className="size-4" strokeWidth={2.5} /> Nuevo testeo
        </button>
      </div>

      {testeos.length === 0 ? (
        <EmptyState onCreate={() => setView('create')} />
      ) : (
        <div className="mt-6 space-y-2.5">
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

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mt-8 rounded-xl border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-6 py-14 text-center">
      <IconTargetArrow className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
      <p className="mt-3 text-[15px] font-bold text-[#0C0E0C]">Todavía no hay testeos</p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#8A928C]">
        Elegís el tipo, qué medir y a qué grupo. Después cargás lo que levantó cada atleta.
      </p>
      <button
        onClick={onCreate}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#173d2b] px-4 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233]"
      >
        <IconPlus className="size-4" strokeWidth={2.5} /> Nuevo testeo
      </button>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// Alta guiada
// ═══════════════════════════════════════════════════════════════════════════

type Step = 'type' | 'movements' | 'athletes' | 'meta'
const STEP_ORDER: Step[] = ['type', 'movements', 'athletes', 'meta']
const STEP_LABEL: Record<Step, string> = {
  type: 'Tipo',
  movements: 'Ejercicios',
  athletes: 'Atletas',
  meta: 'Nombre y fecha',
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

  // Disciplinas que realmente tienen ejercicios en el catálogo.
  const available = React.useMemo(() => {
    const cats = new Set(movements.map((m) => m.category))
    return DISCIPLINES.filter((d) => cats.has(d.key))
  }, [movements])

  const disciplineMovs = React.useMemo(
    () => movements.filter((m) => m.category === discipline),
    [movements, discipline],
  )

  const stepIndex = STEP_ORDER.indexOf(step)

  function pickType(key: string) {
    setDiscipline(key)
    setSelMovs(new Set())
    if (!name.trim()) setName(`Testeo de ${disciplineLabel(key).toLowerCase()}`)
    setStep('movements')
  }

  async function submit() {
    if (!discipline) return
    setSaving(true)
    try {
      await onCreate({
        name: name.trim(),
        scheduled_date: date,
        discipline,
        movementIds: Array.from(selMovs),
        clientIds: Array.from(selClients),
      })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo crear el testeo')
      setSaving(false)
    }
  }

  return (
    <Shell>
      <BackLink
        label={step === 'type' ? 'Cancelar' : 'Atrás'}
        onClick={() => {
          if (step === 'type') onCancel()
          else setStep(STEP_ORDER[stepIndex - 1])
        }}
      />

      {/* Stepper */}
      <div className="mb-6 flex items-center gap-2">
        {STEP_ORDER.map((s, i) => {
          const done = i < stepIndex
          const active = i === stepIndex
          return (
            <React.Fragment key={s}>
              <div className="flex items-center gap-2">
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
              </div>
              {i < STEP_ORDER.length - 1 && <div className="h-px flex-1 bg-[#E7EAE6]" />}
            </React.Fragment>
          )
        })}
      </div>

      {/* Paso 1 — Tipo */}
      {step === 'type' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">¿Qué tipo de testeo?</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Definí la disciplina. Solo vas a ver los ejercicios que corresponden.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {available.map((d) => (
              <button
                key={d.key}
                onClick={() => pickType(d.key)}
                className="flex items-center gap-4 rounded-xl border border-[#E7EAE6] bg-white p-4 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
                  <d.icon className="size-6" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-[#0C0E0C]">{d.label}</p>
                  <p className="truncate text-[13px] text-[#8A928C]">{d.desc}</p>
                </div>
                <IconChevronRight className="size-5 shrink-0 text-[#B4BBB2]" />
              </button>
            ))}
          </div>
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
          onNext={() => setStep('athletes')}
        />
      )}

      {/* Paso 3 — Atletas */}
      {step === 'athletes' && (
        <StepAthletes
          clients={clients}
          supabase={supabase}
          selected={selClients}
          setSelected={setSelClients}
          onNext={() => setStep('meta')}
        />
      )}

      {/* Paso 4 — Nombre + fecha */}
      {step === 'meta' && (
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">Nombre y fecha</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            {disciplineLabel(discipline)} · {selMovs.size} ejercicios · {selClients.size} atletas
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Nombre</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Testeo de fuerza"
                className="w-full rounded-lg border border-[#D8DDD6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-[#D8DDD6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            </div>
          </div>
          <button
            onClick={submit}
            disabled={!name.trim() || saving}
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#173d2b] px-5 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? <IconLoader2 className="size-4 animate-spin" /> : <IconTargetArrow className="size-4" />}
            Crear testeo
          </button>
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
        <div className="relative mt-5">
          <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B4BBB2]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar ejercicio"
            className="w-full rounded-lg border border-[#D8DDD6] bg-white py-2.5 pl-9 pr-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </div>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {filtered.map((m) => {
          const on = selected.has(m.id)
          return (
            <button
              key={m.id}
              onClick={() => onToggle(m.id)}
              className={
                'flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ' +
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

function StepAthletes({
  clients,
  supabase,
  selected,
  setSelected,
  onNext,
}: {
  clients: ClientRow[]
  supabase: SupabaseClient
  selected: Set<string>
  setSelected: React.Dispatch<React.SetStateAction<Set<string>>>
  onNext: () => void
}) {
  const [groups, setGroups] = React.useState<Group[]>([])
  const [groupsLoading, setGroupsLoading] = React.useState(true)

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
      } finally {
        if (alive) setGroupsLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [supabase])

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
      setSelected(new Set(json.members.map((m) => m.client_id)))
      toast.success(`${json.members.length} atletas de "${group.name}"`)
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

  return (
    <div>
      <h1 className="text-[22px] font-bold text-[#0C0E0C]">¿A quiénes?</h1>
      <p className="mt-1 text-[14px] text-[#8A928C]">
        Elegí un grupo para cargar sus atletas de una, o marcá los que quieras.
      </p>

      {!groupsLoading && groups.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#A2A9A0]">Grupos</p>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => applyGroup(g)}
                className="inline-flex items-center gap-2 rounded-full border border-[#D8DDD6] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0C0E0C] transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                {g.name}
                <span className="text-[#8A928C]">{g.member_count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#A2A9A0]">Atletas</p>
          {selected.size > 0 && (
            <button
              onClick={() => setSelected(new Set())}
              className="text-[12px] font-semibold text-[#8A928C] hover:text-[#0C0E0C]"
            >
              Limpiar
            </button>
          )}
        </div>
        {clients.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-4 py-6 text-center text-[13px] text-[#8A928C]">
            Agregá atletas en “Mis atletas” primero.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {clients.map((c) => {
              const on = selected.has(c.id)
              return (
                <button
                  key={c.id}
                  onClick={() => toggle(c.id)}
                  className={
                    'flex items-center gap-3 rounded-lg border px-4 py-2.5 text-left transition-colors ' +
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
          </div>
        )}
      </div>

      <StepFooter
        hint={`${selected.size} ${selected.size === 1 ? 'atleta' : 'atletas'}`}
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
      <button
        onClick={onNext}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-lg bg-[#173d2b] px-5 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233] disabled:cursor-not-allowed disabled:opacity-40"
      >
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
  onBack,
  onSave,
}: {
  loading: boolean
  detail: TesteoDetail | null
  onBack: () => void
  onSave: (clientId: string, movement: MovementRow, valueRaw: string, repsRaw: string) => Promise<void>
}) {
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

  return (
    <Shell>
      <BackLink label="Testeos" onClick={onBack} />
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-[22px] font-bold text-[#0C0E0C]">{session.name}</h1>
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

      {athletes.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-6 py-12 text-center text-[14px] text-[#8A928C]">
          Este testeo no tiene atletas asignados.
        </div>
      ) : movements.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-6 py-12 text-center text-[14px] text-[#8A928C]">
          Este testeo no tiene ejercicios.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-[#E7EAE6] bg-white">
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
              </tr>
            </thead>
            <tbody>
              {athletes.map((a) => (
                <tr key={a.id} className="border-b border-[#F0F2EF] last:border-0">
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
                        onSave={(v, r) => onSave(a.id, m, v, r)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Shell>
  )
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
    <div className="flex items-center gap-1.5">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={inputHint(movement.measurement)}
        inputMode="decimal"
        className="w-[72px] rounded-lg border border-[#D8DDD6] bg-white px-2.5 py-1.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
      />
      {showReps && (
        <>
          <span className="text-[13px] text-[#B4BBB2]">×</span>
          <input
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="reps"
            inputMode="numeric"
            className="w-[58px] rounded-lg border border-[#D8DDD6] bg-white px-2.5 py-1.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
          />
        </>
      )}
      <button
        onClick={save}
        disabled={!canSave}
        title="Guardar"
        className={
          'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ' +
          (canSave
            ? 'bg-[#173d2b] text-white hover:bg-[#1f5233]'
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
