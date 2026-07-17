'use client'

/**
 * Testeos — jornadas de evaluación dentro de Programas (solo superadmin por ahora).
 *
 * Tres vistas internas:
 *  - list:   los testeos del coach + "Nuevo testeo".
 *  - create: nombre + fecha + elegir ejercicios del catálogo.
 *  - detail: dashboard plantel × ejercicios; se carga peso (+ reps) por celda.
 *
 * Cada resultado cae en el motor de Marcas (test_results con test_session_id),
 * así el PR del atleta se deriva solo. Reusa marcasRepo.listMovements.
 */

import * as React from 'react'
import { toast } from 'sonner'
import {
  IconArrowLeft,
  IconLoader2,
  IconPlus,
  IconTargetArrow,
  IconCheck,
  IconChevronRight,
  IconCalendarEvent,
  IconDatabaseOff,
} from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { listMovements, type MovementRow } from '@/lib/supabase/marcasRepo'
import {
  listTesteos,
  createTesteo,
  getTesteoDetail,
  saveTesteoResult,
  type TesteoListItem,
  type TesteoDetail,
} from '@/lib/supabase/testeosRepo'
import { parseValue, inputHint, categoryLabel } from '@/lib/marks/test-format'
import { localDateKey } from '@/lib/timezone'
import { font, initials } from '@/components/blox-admin/programas/ui'

type View = 'list' | 'create' | 'detail'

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

function groupByCategory(movements: MovementRow[]): [string, MovementRow[]][] {
  const map = new Map<string, MovementRow[]>()
  for (const m of movements) {
    const arr = map.get(m.category) ?? []
    arr.push(m)
    map.set(m.category, arr)
  }
  return Array.from(map.entries())
}

export function TesteosView({ onExit }: { onExit: () => void }) {
  const { trainerId, supabase } = useCoach()

  const [view, setView] = React.useState<View>('list')
  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [movements, setMovements] = React.useState<MovementRow[]>([])
  const [testeos, setTesteos] = React.useState<TesteoListItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [detail, setDetail] = React.useState<TesteoDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [schemaMissing, setSchemaMissing] = React.useState(false)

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
        // Tablas de Testeos sin crear todavía (migración pendiente de correr).
        if (/test_sessions|test_results|does not exist|schema cache|PGRST205|42P01/i.test(msg)) {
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
        const d = await getTesteoDetail(supabase, sessionId)
        setDetail(d)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se pudo abrir el testeo')
        setView('list')
      } finally {
        setDetailLoading(false)
      }
    },
    [supabase],
  )

  // ── Loading inicial ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" style={font}>
        <IconLoader2 className="size-6 animate-spin text-[#2a6b4a]" />
      </div>
    )
  }

  if (schemaMissing) {
    return (
      <div style={font}>
        <button
          onClick={onExit}
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
        >
          <IconArrowLeft className="size-4" /> Volver a Programas
        </button>
        <div className="mx-auto max-w-md rounded-xl border border-[#E7EAE6] bg-white p-6 text-center">
          <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.75} />
          <h1 className="mt-3 text-[18px] font-bold text-[#0C0E0C]">Falta correr la migración</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
            Las tablas de Testeos no existen todavía en esta base. Corré en Supabase{' '}
            <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px] text-[#0C0E0C]">
              20260717120000_testeos_sessions.sql
            </code>{' '}
            y{' '}
            <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px] text-[#0C0E0C]">
              20260717130000_test_results_reps.sql
            </code>
            .
          </p>
        </div>
      </div>
    )
  }

  if (view === 'create') {
    return (
      <TesteoCreate
        movements={movements}
        onCancel={() => setView('list')}
        onCreate={async (name, date, movementIds) => {
          const session = await createTesteo(supabase, {
            trainer_id: trainerId,
            name,
            scheduled_date: date,
            movementIds,
            created_by: trainerId,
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
    <div style={font}>
      <button
        onClick={onExit}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
      >
        <IconArrowLeft className="size-4" /> Volver a Programas
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0C0E0C]">Testeos</h1>
          <p className="mt-1 text-[14px] text-[#8A928C]">
            Jornadas de evaluación. Cargá el peso y las reps del plantel; el PR de cada atleta se
            actualiza solo.
          </p>
        </div>
        <button
          onClick={() => setView('create')}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#173d2b] px-4 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233]"
        >
          <IconPlus className="size-4" strokeWidth={2.5} /> Nuevo testeo
        </button>
      </div>

      {testeos.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-6 py-14 text-center">
          <IconTargetArrow className="mx-auto size-8 text-[#B4BBB2]" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-bold text-[#0C0E0C]">Todavía no hay testeos</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#8A928C]">
            Creá el primero: elegís los ejercicios a medir y cargás lo que levantó cada atleta.
          </p>
          <button
            onClick={() => setView('create')}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#173d2b] px-4 py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233]"
          >
            <IconPlus className="size-4" strokeWidth={2.5} /> Nuevo testeo
          </button>
        </div>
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
                <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{t.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#8A928C]">
                  <IconCalendarEvent className="size-3.5" /> {fmtDate(t.scheduled_date)}
                  <span className="text-[#C4CBC2]">·</span>
                  {t.movementCount} {t.movementCount === 1 ? 'ejercicio' : 'ejercicios'}
                </p>
              </div>
              <IconChevronRight className="size-5 shrink-0 text-[#B4BBB2]" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Crear testeo ─────────────────────────────────────────────────────────────

function TesteoCreate({
  movements,
  onCancel,
  onCreate,
}: {
  movements: MovementRow[]
  onCancel: () => void
  onCreate: (name: string, date: string, movementIds: string[]) => Promise<void>
}) {
  const today = localDateKey(new Date())
  const [name, setName] = React.useState('')
  const [date, setDate] = React.useState(today)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [saving, setSaving] = React.useState(false)

  const groups = React.useMemo(() => groupByCategory(movements), [movements])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const canCreate = name.trim().length > 0 && selected.size > 0 && !saving

  async function submit() {
    if (!canCreate) return
    setSaving(true)
    try {
      await onCreate(name.trim(), date, Array.from(selected))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo crear el testeo')
      setSaving(false)
    }
  }

  return (
    <div style={font}>
      <button
        onClick={onCancel}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
      >
        <IconArrowLeft className="size-4" /> Cancelar
      </button>

      <h1 className="text-[22px] font-bold text-[#0C0E0C]">Nuevo testeo</h1>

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

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <label className="text-[13px] font-semibold text-[#0C0E0C]">Ejercicios a testear</label>
          <span className="text-[12px] text-[#8A928C]">{selected.size} elegidos</span>
        </div>

        <div className="mt-3 space-y-5">
          {groups.map(([category, movs]) => (
            <div key={category}>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#A2A9A0]">
                {categoryLabel(category)}
              </p>
              <div className="flex flex-wrap gap-2">
                {movs.map((m) => {
                  const on = selected.has(m.id)
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggle(m.id)}
                      className={
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ' +
                        (on
                          ? 'border-[#2a6b4a] bg-[#eef7f1] text-[#1f5233]'
                          : 'border-[#D8DDD6] bg-white text-[#5A625A] hover:border-[#B4BBB2]')
                      }
                    >
                      {on && <IconCheck className="size-3.5" strokeWidth={3} />}
                      {m.name}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={submit}
        disabled={!canCreate}
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#173d2b] px-5 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#1f5233] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving ? <IconLoader2 className="size-4 animate-spin" /> : <IconTargetArrow className="size-4" />}
        Crear testeo
      </button>
    </div>
  )
}

// ── Dashboard de la jornada ──────────────────────────────────────────────────

function TesteoDashboard({
  loading,
  detail,
  clients,
  onBack,
  onSave,
}: {
  loading: boolean
  detail: TesteoDetail | null
  clients: ClientRow[]
  onBack: () => void
  onSave: (
    clientId: string,
    movement: MovementRow,
    valueRaw: string,
    repsRaw: string,
  ) => Promise<void>
}) {
  if (loading || !detail) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" style={font}>
        <IconLoader2 className="size-6 animate-spin text-[#2a6b4a]" />
      </div>
    )
  }

  const { session, movements, results } = detail
  const resultKey = (c: string, m: string) => `${c}:${m}`
  const resultMap = new Map(results.map((r) => [resultKey(r.client_id, r.movement_id), r]))

  return (
    <div style={font}>
      <button
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
      >
        <IconArrowLeft className="size-4" /> Testeos
      </button>

      <h1 className="text-[22px] font-bold text-[#0C0E0C]">{session.name}</h1>
      <p className="mt-1 flex items-center gap-1.5 text-[14px] text-[#8A928C]">
        <IconCalendarEvent className="size-4" /> {fmtDate(session.scheduled_date)}
        <span className="text-[#C4CBC2]">·</span>
        {movements.length} {movements.length === 1 ? 'ejercicio' : 'ejercicios'}
        <span className="text-[#C4CBC2]">·</span>
        {clients.length} {clients.length === 1 ? 'atleta' : 'atletas'}
      </p>

      {clients.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[#D8DDD6] bg-[#FAFBFA] px-6 py-12 text-center text-[14px] text-[#8A928C]">
          Agregá atletas en “Mis atletas” para cargar el testeo.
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
              {clients.map((c) => (
                <tr key={c.id} className="border-b border-[#F0F2EF] last:border-0">
                  <td className="sticky left-0 z-10 bg-white px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eef7f1] text-[12px] font-bold text-[#2a6b4a]">
                        {initials(c.name)}
                      </span>
                      <span className="truncate text-[14px] font-semibold text-[#0C0E0C]">{c.name}</span>
                    </div>
                  </td>
                  {movements.map((m) => (
                    <td key={m.id} className="px-4 py-2.5">
                      <ResultCell
                        movement={m}
                        existing={resultMap.get(resultKey(c.id, m.id)) ?? null}
                        onSave={(v, r) => onSave(c.id, m, v, r)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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
        {saving ? (
          <IconLoader2 className="size-4 animate-spin" />
        ) : (
          <IconCheck className="size-4" strokeWidth={2.5} />
        )}
      </button>
    </div>
  )
}
