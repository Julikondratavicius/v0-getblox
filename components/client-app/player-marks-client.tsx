'use client'

/**
 * Marcas del plantel — la capa competitiva de la app del jugador.
 *
 *  • Ranking   → leaderboard del club por ejercicio (solo marcas validadas).
 *  • Mis marcas → cargar una marca nueva y ver su estado (pendiente / validada).
 *  • Validar   → confirmar las marcas de los compañeros (≥5 jugadores o el coach).
 *
 * Todo el acceso pasa por RPCs SECURITY DEFINER resueltos por client_token.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconArrowLeft as ArrowLeft, IconPlus as Plus, IconCheck as Check, IconTrash as Trash2, IconShieldCheck as ShieldCheck, IconClock as Clock, IconX as X } from '@tabler/icons-react'
import { IconTrophy, IconMedal, IconFlagCheck, IconBarbell, IconCircleCheck } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'
import { MARK_EXERCISES, markLabel, markExercise } from '@/lib/marks/catalog'
import { markKeyIcon, type AppIcon } from '@/components/client-app/app-icons'

const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

// ─── Tipos (espejo de los RETURNS de los RPCs) ────────────────────────────────

type LeaderRow = {
  player_id: string
  full_name: string
  avatar_url: string | null
  value_kg: number
  reps: number | null
  achieved_at: string
  is_me: boolean
}

type MyMark = {
  id: string
  exercise_key: string
  value_kg: number
  reps: number | null
  achieved_at: string
  status: 'pending' | 'validated'
  player_validations: number
  coach_validated: boolean
  threshold: number
  created_at: string
}

type ToValidate = {
  id: string
  player_id: string
  full_name: string
  avatar_url: string | null
  exercise_key: string
  value_kg: number
  reps: number | null
  achieved_at: string
  player_validations: number
  threshold: number
}

type Tab = 'ranking' | 'mias' | 'validar'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'
}

function fmtKg(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

// Sufijo de repeticiones para marcas que las llevan (ej. dominadas con peso).
function repsSuffix(reps: number | null): string {
  return reps ? ` × ${reps} reps` : ''
}

// Traduce errores de RPC / motivos a un texto claro para el jugador.
function friendlyError(raw: string): string {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('not_a_club_player')) return 'Tu usuario todavía no está vinculado a un jugador del club. Avisale a tu coach.'
  if (s.includes('invalid_value')) return 'El peso ingresado no es válido.'
  if (s.includes('pgrst202') || s.includes('could not find the function') || s.includes('does not exist')) {
    return 'Falta correr la migración de marcas en la base. (Función no encontrada)'
  }
  return raw || 'Ocurrió un error.'
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function PlayerMarksClient({ token }: { token: string }) {
  const router = useRouter()
  const supabase = useRef(createBrowserSupabase()).current

  // 1RM ya cargados en el perfil de Fuerza Base (clients.strength_data) — para
  // no hacer recargar lo que el jugador ya tiene y ofrecer publicarlo al ranking.
  const { state: profileState } = useStudentProfile(token)
  const strengthData = profileState.status === 'ready' ? (profileState.profile.strength_data ?? null) : null

  const [tab, setTab] = useState<Tab>('ranking')
  const [isClubPlayer, setIsClubPlayer] = useState<boolean | null>(null)

  const [exercise, setExercise] = useState(MARK_EXERCISES[0]!.key)
  const [leaders, setLeaders] = useState<LeaderRow[] | null>(null)
  const [myMarks, setMyMarks] = useState<MyMark[] | null>(null)
  const [toValidate, setToValidate] = useState<ToValidate[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)

  // ── Gate: ¿es jugador de club? ──────────────────────────────────────────────
  useEffect(() => {
    void supabase.rpc('player_has_club', { p_token: token }).then(({ data }) => {
      setIsClubPlayer(data === true)
    })
  }, [token, supabase])

  // ── Loaders (con error visible en vez de quedar en blanco) ──────────────────
  const loadLeaders = useCallback(async (key: string) => {
    const { data, error } = await supabase.rpc('get_club_leaderboard', { p_token: token, p_exercise_key: key })
    if (error) { setLoadError(friendlyError(error.message)); setLeaders([]); return }
    setLeaders((data as LeaderRow[] | null) ?? [])
  }, [supabase, token])

  const loadMyMarks = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_my_club_marks', { p_token: token })
    if (error) { setLoadError(friendlyError(error.message)); setMyMarks([]); return }
    setMyMarks((data as MyMark[] | null) ?? [])
  }, [supabase, token])

  const loadToValidate = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_marks_to_validate', { p_token: token })
    if (error) { setLoadError(friendlyError(error.message)); setToValidate([]); return }
    setToValidate((data as ToValidate[] | null) ?? [])
  }, [supabase, token])

  useEffect(() => { if (isClubPlayer) void loadLeaders(exercise) }, [isClubPlayer, exercise, loadLeaders])
  useEffect(() => { if (isClubPlayer) { void loadMyMarks(); void loadToValidate() } }, [isClubPlayer, loadMyMarks, loadToValidate])

  // ── Cargar una marca (robusto: reintenta sin reps si esa migración no está) ──
  const logMark = useCallback(async (
    exerciseKey: string,
    valueKg: number,
    reps: number | null,
  ): Promise<{ ok: boolean; error?: string }> => {
    let res = await supabase.rpc('log_player_mark', {
      p_token: token, p_exercise_key: exerciseKey, p_value_kg: valueKg, p_reps: reps,
    })
    const repsMissing = !!res.error && /p_reps|PGRST202|Could not find the function|does not exist/i.test(res.error.message ?? '')
    if (repsMissing) {
      res = await supabase.rpc('log_player_mark', {
        p_token: token, p_exercise_key: exerciseKey, p_value_kg: valueKg,
      })
    }
    if (res.error) return { ok: false, error: friendlyError(res.error.message) }
    const payload = res.data as { ok?: boolean; reason?: string } | null
    if (!payload?.ok) return { ok: false, error: friendlyError(payload?.reason ?? 'unknown') }

    // Aviso push al coach (best-effort, no bloquea la carga de la marca).
    void fetch('/api/push/notify-mark', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_token: token,
        exercise_label: markLabel(exerciseKey),
        value_kg: valueKg,
        reps,
      }),
    }).catch(() => { /* el push es best-effort */ })

    return { ok: true }
  }, [supabase, token])

  // Publicar al ranking (usado por el sheet y por "importar de Fuerza Base")
  async function publishMark(exerciseKey: string, valueKg: number, reps: number | null) {
    const r = await logMark(exerciseKey, valueKg, reps)
    if (r.ok) {
      setTab('mias')
      void loadMyMarks()
      void loadLeaders(exercise)
    }
    return r
  }

  // ── Mutaciones ────────────────────────────────────────────────────────────────
  async function handleValidate(markId: string) {
    const label = markLabel(toValidate?.find((m) => m.id === markId)?.exercise_key ?? '')
    // Optimista: sacar de la lista al toque.
    setToValidate((prev) => (prev ? prev.filter((m) => m.id !== markId) : prev))
    const { error } = await supabase.rpc('validate_player_mark', { p_token: token, p_mark_id: markId })
    // Refrescar ranking por si la marca cruzó el umbral y entró.
    void loadLeaders(exercise)

    // Aviso push al dueño de la marca (best-effort, no bloquea).
    if (!error) {
      void fetch('/api/push/notify-validation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_token: token, mark_id: markId, exercise_label: label }),
      }).catch(() => { /* el push es best-effort */ })
    }
  }

  async function handleDelete(markId: string) {
    setMyMarks((prev) => (prev ? prev.filter((m) => m.id !== markId) : prev))
    await supabase.rpc('delete_player_mark', { p_token: token, p_mark_id: markId })
    void loadLeaders(exercise)
  }

  const pendingToValidate = toValidate?.length ?? 0

  // ── Estados de borde ──────────────────────────────────────────────────────────
  if (isClubPlayer === null) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" style={FONT}>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  if (!isClubPlayer) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center" style={FONT}>
        <div className="mb-3 flex size-14 items-center justify-center rounded-lg bg-(--app-accent-soft)"><IconTrophy className="size-7 text-(color:--app-accent-fg)" stroke={1.75} /></div>
        <p className="text-[16px] font-bold text-(color:--app-text)">Marcas del plantel</p>
        <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-(color:--app-text-muted)">
          Esta sección es para jugadores de un club. Cuando tu club esté en BLOX vas a poder competir en el ranking.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--app-bg)', ...FONT }}>
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="px-4" style={{ paddingTop: 'max(20px, env(safe-area-inset-top, 20px))' }}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) transition-colors active:bg-(--app-border)"
            aria-label="Volver"
          >
            <ArrowLeft className="size-4 text-(color:--app-text)" />
          </button>
          <div>
            <h1 className="text-[20px] font-black leading-none tracking-tight text-(color:--app-text)">Marcas del plantel</h1>
            <p className="mt-1 text-[12px] text-(color:--app-text-muted)">Cargá tus PR y competí con el club</p>
          </div>
        </div>

        {/* ── Tabs ──────────────────────────────────────────────────────────── */}
        <div className="mt-4 flex gap-1 rounded-xl bg-(--app-surface-4) p-1">
          <TabButton active={tab === 'ranking'} onClick={() => setTab('ranking')} label="Ranking" />
          <TabButton active={tab === 'mias'} onClick={() => setTab('mias')} label="Mis marcas" />
          <TabButton active={tab === 'validar'} onClick={() => setTab('validar')} label="Validar" badge={pendingToValidate} />
        </div>
      </div>

      {/* ── Banner de error (no dejar la pantalla en blanco sin explicación) ── */}
      {loadError && (
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-xl bg-[#fef4e6] px-3.5 py-2.5">
          <p className="text-[12px] leading-relaxed text-[#c07f28]">{loadError}</p>
        </div>
      )}

      {/* ── Contenido ───────────────────────────────────────────────────────── */}
      <div className="px-4 pt-4">
        {tab === 'ranking' && (
          <RankingTab
            exercise={exercise}
            onExercise={setExercise}
            leaders={leaders}
          />
        )}

        {tab === 'mias' && (
          <MyMarksTab
            marks={myMarks}
            strengthData={strengthData}
            onNew={() => setShowForm(true)}
            onDelete={handleDelete}
            onPublish={publishMark}
          />
        )}

        {tab === 'validar' && (
          <ValidateTab items={toValidate} onValidate={handleValidate} />
        )}
      </div>

      {/* ── Form flotante para cargar marca ─────────────────────────────────── */}
      {showForm && (
        <NewMarkSheet
          onClose={() => setShowForm(false)}
          onSubmit={publishMark}
          strengthData={strengthData}
          onDone={() => setShowForm(false)}
        />
      )}
    </div>
  )
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

function TabButton({
  active, onClick, label, badge,
}: { active: boolean; onClick: () => void; label: string; badge?: number }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex-1 rounded-lg py-2 text-[13px] font-bold transition-all ${
        active ? 'bg-(--app-surface) text-(color:--app-accent-fg) shadow-sm' : 'text-(color:--app-text-muted)'
      }`}
    >
      {label}
      {badge != null && badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex size-[16px] items-center justify-center rounded-full bg-[#ef4444] text-[9px] font-black text-white">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  )
}

// ─── Ranking ────────────────────────────────────────────────────────────────

function RankingTab({
  exercise, onExercise, leaders,
}: {
  exercise: string
  onExercise: (k: string) => void
  leaders: LeaderRow[] | null
}) {
  return (
    <div>
      {/* Selector de ejercicio (scroll horizontal) */}
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {MARK_EXERCISES.map((ex) => {
          const active = ex.key === exercise
          const ExIcon = markKeyIcon(ex.key)
          return (
            <button
              key={ex.key}
              onClick={() => onExercise(ex.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-bold transition-all ${
                active
                  ? 'border-(color:--app-accent) bg-(--app-accent) text-(--app-on-accent)'
                  : 'border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-soft)'
              }`}
            >
              <ExIcon className="size-4 shrink-0" stroke={1.75} />
              {ex.label}
            </button>
          )
        })}
      </div>

      {leaders === null ? (
        <ListSkeleton />
      ) : leaders.length === 0 ? (
        <EmptyState
          Icon={IconFlagCheck}
          title="Todavía no hay marcas validadas"
          subtitle={`Sé el primero en cargar tu ${markLabel(exercise)} y que el plantel te valide.`}
        />
      ) : (
        <ul className="space-y-2">
          {leaders.map((row, i) => (
            <LeaderCard key={row.player_id} row={row} rank={i + 1} />
          ))}
        </ul>
      )}
    </div>
  )
}

const MEDAL: Record<number, { bg: string; ring: string }> = {
  1: { bg: '#f5d76e', ring: '#e6b422' },
  2: { bg: '#cfcfcf', ring: '#b8b8b8' },
  3: { bg: '#cd7f32', ring: '#cd7f32' },
}

function LeaderCard({ row, rank }: { row: LeaderRow; rank: number }) {
  const medal = MEDAL[rank]
  return (
    <li
      className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 ${
        row.is_me ? 'border-(color:--app-accent) bg-(--app-accent-soft)' : 'border-(color:--app-border) bg-(--app-surface)'
      }`}
    >
      {/* Rank / medalla */}
      <div className="flex w-7 shrink-0 justify-center">
        {medal ? (
          <IconMedal className="size-6" stroke={1.75} style={{ color: medal.ring }} />
        ) : (
          <span className="text-[15px] font-black text-(color:--app-text-faint)">{rank}</span>
        )}
      </div>

      {/* Avatar */}
      <div
        className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[13px] font-black text-(color:--app-accent-fg)"
        style={{ background: 'var(--app-accent-soft-2)', boxShadow: medal ? `0 0 0 2px ${medal.ring}` : undefined }}
      >
        {row.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={row.avatar_url} alt={row.full_name} className="h-full w-full object-cover" />
        ) : (
          initials(row.full_name)
        )}
      </div>

      {/* Nombre */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-(color:--app-text)">
          {row.full_name}
          {row.is_me && <span className="ml-1.5 text-[11px] font-black text-(color:--app-accent-fg)">· Vos</span>}
        </p>
      </div>

      {/* Valor */}
      <div className="shrink-0 text-right">
        <p className="text-[17px] font-black leading-none text-(color:--app-text)">
          {fmtKg(row.value_kg)}<span className="ml-0.5 text-[11px] font-bold text-(color:--app-text-muted)">kg</span>
        </p>
        {row.reps ? (
          <p className="mt-0.5 text-[11px] font-bold text-(color:--app-text-muted)">× {row.reps} reps</p>
        ) : null}
      </div>
    </li>
  )
}

// ─── Mis marcas ─────────────────────────────────────────────────────────────

function MyMarksTab({
  marks, strengthData, onNew, onDelete, onPublish,
}: {
  marks: MyMark[] | null
  strengthData: Record<string, number> | null
  onNew: () => void
  onDelete: (id: string) => void
  onPublish: (exerciseKey: string, valueKg: number, reps: number | null) => Promise<{ ok: boolean; error?: string }>
}) {
  // 1RM del perfil (Fuerza Base) que todavía no publicaste al ranking.
  const publishedKeys = new Set((marks ?? []).map((m) => m.exercise_key))
  const importable = MARK_EXERCISES
    .filter((ex) => strengthData && strengthData[ex.key] && strengthData[ex.key]! > 0 && !publishedKeys.has(ex.key))
    .map((ex) => ({ key: ex.key, value: strengthData![ex.key]! }))

  return (
    <div>
      <button
        onClick={onNew}
        className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-black text-(color:--app-btn-fg) transition-all active:scale-[0.98]"
        style={{ background: 'var(--app-btn)' }}
      >
        <Plus className="size-5" strokeWidth={2.5} />
        Cargar marca
      </button>

      {/* Marcas ya publicadas */}
      {marks === null ? (
        <ListSkeleton />
      ) : marks.length > 0 ? (
        <ul className="space-y-2">
          {marks.map((m) => (
            <MyMarkCard key={m.id} mark={m} onDelete={() => onDelete(m.id)} />
          ))}
        </ul>
      ) : importable.length === 0 ? (
        <EmptyState
          Icon={IconBarbell}
          title="Todavía no cargaste marcas"
          subtitle="Cargá tu primer PR y pedile al plantel (o a tu coach) que te lo valide."
        />
      ) : null}

      {/* Importar desde Fuerza Base (lo que ya cargaste en tu perfil) */}
      {importable.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-2 px-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
              Desde tu Fuerza Base
            </p>
          </div>
          <p className="mb-2.5 px-1 text-[12px] leading-relaxed text-(color:--app-text-muted)">
            Estos 1RM ya los tenés en tu perfil. Publicalos al ranking con un toque para que el plantel te los valide.
          </p>
          <ul className="space-y-2">
            {importable.map((it) => (
              <ImportableRow key={it.key} exerciseKey={it.key} value={it.value} onPublish={onPublish} />
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// Fila de un 1RM del perfil pendiente de publicar al ranking.
function ImportableRow({
  exerciseKey, value, onPublish,
}: {
  exerciseKey: string
  value: number
  onPublish: (exerciseKey: string, valueKg: number, reps: number | null) => Promise<{ ok: boolean; error?: string }>
}) {
  const [publishing, setPublishing] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const RowIcon = markKeyIcon(exerciseKey)

  async function publish() {
    if (publishing) return
    setPublishing(true)
    setErr(null)
    const r = await onPublish(exerciseKey, value, null)
    if (!r.ok) { setErr(r.error ?? 'No se pudo publicar'); setPublishing(false) }
    // Si sale ok, la fila desaparece sola al recargar marks (queda publishedKeys).
  }

  return (
    <li className="flex items-center gap-3 rounded-lg border border-(color:--app-border) border-dashed bg-(--app-surface) px-3.5 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-surface-3)">
        <RowIcon className="size-5 text-(color:--app-text-soft)" stroke={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-(color:--app-text)">{markLabel(exerciseKey)}</p>
        <p className="mt-0.5 text-[12px] text-(color:--app-text-muted)">
          {fmtKg(value)} kg{err ? ` · ${err}` : ''}
        </p>
      </div>
      <button
        onClick={publish}
        disabled={publishing}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-black text-(color:--app-btn-fg) transition-all active:scale-95 disabled:opacity-50"
        style={{ background: 'var(--app-btn)' }}
      >
        {publishing
          ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          : 'Publicar'}
      </button>
    </li>
  )
}

function MyMarkCard({ mark, onDelete }: { mark: MyMark; onDelete: () => void }) {
  const validated = mark.status === 'validated'
  const RowIcon = markKeyIcon(mark.exercise_key)
  return (
    <li className="flex items-center gap-3 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-surface-3)">
        <RowIcon className="size-5 text-(color:--app-text-soft)" stroke={1.75} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-(color:--app-text)">{markLabel(mark.exercise_key)}</p>
        <div className="mt-1">
          {validated ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-(--app-accent-soft-2) px-2 py-0.5 text-[11px] font-black text-(color:--app-accent-fg)">
              {mark.coach_validated ? <ShieldCheck className="size-3" strokeWidth={2.5} /> : <Check className="size-3" strokeWidth={3} />}
              {mark.coach_validated ? 'Validada por el coach' : 'Validada por el plantel'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef4e6] px-2 py-0.5 text-[11px] font-bold text-[#c07f28]">
              <Clock className="size-3" strokeWidth={2.5} />
              Pendiente · {mark.player_validations}/{mark.threshold}
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-[17px] font-black leading-none text-(color:--app-text)">
          {fmtKg(mark.value_kg)}<span className="ml-0.5 text-[11px] font-bold text-(color:--app-text-muted)">kg</span>
        </p>
        {mark.reps ? (
          <p className="mt-0.5 text-[11px] font-bold text-(color:--app-text-muted)">× {mark.reps} reps</p>
        ) : null}
      </div>

      <button
        onClick={onDelete}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-(color:--app-text-faint) transition-colors active:bg-(--app-surface-3) active:text-[#ef4444]"
        aria-label="Borrar marca"
      >
        <Trash2 className="size-4" />
      </button>
    </li>
  )
}

// ─── Validar ────────────────────────────────────────────────────────────────

function ValidateTab({
  items, onValidate,
}: {
  items: ToValidate[] | null
  onValidate: (id: string) => void
}) {
  if (items === null) return <ListSkeleton />
  if (items.length === 0) {
    return (
      <EmptyState
        Icon={IconCircleCheck}
        title="Nada para validar"
        subtitle="Cuando un compañero cargue una marca, vas a poder confirmarla acá."
      />
    )
  }
  return (
    <div>
      <p className="mb-3 rounded-xl bg-(--app-accent-soft) px-3.5 py-2.5 text-[12px] leading-relaxed text-[#4a7c5e]">
        Confirmá solo las marcas que viste de verdad. Con <b>{items[0]!.threshold} validaciones</b> (o la de un coach) la marca entra al ranking.
      </p>
      <ul className="space-y-2">
        {items.map((m) => (
          <ValidateCard key={m.id} mark={m} onValidate={() => onValidate(m.id)} />
        ))}
      </ul>
    </div>
  )
}

function ValidateCard({ mark, onValidate }: { mark: ToValidate; onValidate: () => void }) {
  const MarkIcon = markKeyIcon(mark.exercise_key)
  return (
    <li className="flex items-center gap-3 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
      <div
        className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[12px] font-black text-(color:--app-accent-fg)"
        style={{ background: 'var(--app-accent-soft-2)' }}
      >
        {mark.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mark.avatar_url} alt={mark.full_name} className="h-full w-full object-cover" />
        ) : (
          initials(mark.full_name)
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-(color:--app-text)">{mark.full_name}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-(color:--app-text-muted)">
          <MarkIcon className="size-3.5 shrink-0" stroke={1.75} /> {markLabel(mark.exercise_key)} ·{' '}
          <b className="text-(color:--app-text)">{fmtKg(mark.value_kg)} kg{repsSuffix(mark.reps)}</b>
          <span className="ml-1 text-(color:--app-text-faint)">({mark.player_validations}/{mark.threshold})</span>
        </p>
      </div>

      <button
        onClick={onValidate}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-black text-(color:--app-btn-fg) transition-all active:scale-95"
        style={{ background: 'var(--app-btn)' }}
      >
        <Check className="size-4" strokeWidth={3} />
        Validar
      </button>
    </li>
  )
}

// ─── Sheet: cargar marca ──────────────────────────────────────────────────────

function NewMarkSheet({
  onClose, onSubmit, onDone, strengthData,
}: {
  onClose: () => void
  onSubmit: (exerciseKey: string, valueKg: number, reps: number | null) => Promise<{ ok: boolean; error?: string }>
  onDone: () => void
  strengthData: Record<string, number> | null
}) {
  const [exercise, setExercise] = useState(MARK_EXERCISES[0]!.key)
  const [value, setValue] = useState('')
  const [reps, setReps] = useState('')
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ex = markExercise(exercise)
  const withReps = !!ex?.withReps
  const weightLabel = ex?.weightLabel ?? 'Peso (1RM)'

  // Pre-carga el peso con el 1RM del perfil (Fuerza Base) del ejercicio elegido,
  // mientras el jugador no haya editado el campo manualmente.
  const prefill = strengthData?.[exercise]
  useEffect(() => {
    if (!touched) setValue(prefill && prefill > 0 ? String(prefill) : '')
  }, [exercise, prefill, touched])

  async function save() {
    const kg = parseFloat(value.replace(',', '.'))
    if (isNaN(kg) || kg <= 0 || kg >= 1000) {
      setError('Ingresá un peso válido en kg.')
      return
    }
    let repsVal: number | null = null
    if (withReps) {
      repsVal = parseInt(reps, 10)
      if (isNaN(repsVal) || repsVal <= 0 || repsVal >= 1000) {
        setError('Ingresá las repeticiones.')
        return
      }
    }
    setSaving(true)
    setError(null)
    const r = await onSubmit(exercise, kg, repsVal)
    setSaving(false)
    if (!r.ok) {
      setError(r.error ?? 'No se pudo cargar la marca. Probá de nuevo.')
      return
    }
    onDone()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" style={FONT}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-[430px] rounded-t-3xl bg-(--app-surface) px-5 pb-8 pt-4 shadow-2xl">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-(--app-border-3)" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-black text-(color:--app-text)">Cargar marca</h2>
          <button onClick={onClose} className="flex size-8 items-center justify-center rounded-lg text-(color:--app-text-muted) active:bg-(--app-surface-3)">
            <X className="size-5" />
          </button>
        </div>

        {/* Ejercicio */}
        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Ejercicio</p>
        <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MARK_EXERCISES.map((ex) => {
            const active = ex.key === exercise
            const ExIcon = markKeyIcon(ex.key)
            return (
              <button
                key={ex.key}
                onClick={() => { setExercise(ex.key); setTouched(false); setError(null) }}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-bold transition-all ${
                  active ? 'border-(color:--app-accent) bg-(--app-accent) text-(--app-on-accent)' : 'border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-soft)'
                }`}
              >
                <ExIcon className="size-4 shrink-0" stroke={1.75} />
                {ex.label}
              </button>
            )
          })}
        </div>

        {/* Valor */}
        <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">{weightLabel}</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            autoFocus
            value={value}
            onChange={(e) => { setError(null); setTouched(true); setValue(e.target.value) }}
            placeholder="0"
            className="h-14 flex-1 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 text-center text-[24px] font-black text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
          />
          <span className="text-[16px] font-bold text-(color:--app-text-muted)">kg</span>
        </div>

        {/* Repeticiones — solo para marcas que las llevan (ej. dominadas) */}
        {withReps && (
          <>
            <p className="mb-2 mt-4 text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Repeticiones</p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={reps}
                onChange={(e) => { setError(null); setReps(e.target.value) }}
                placeholder="0"
                className="h-14 flex-1 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 text-center text-[24px] font-black text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
              />
              <span className="text-[16px] font-bold text-(color:--app-text-muted)">reps</span>
            </div>
          </>
        )}

        {error &&<p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>}

        <button
          onClick={save}
          disabled={saving}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-black text-(color:--app-btn-fg) transition-all active:scale-[0.98] disabled:opacity-50"
          style={{ background: 'var(--app-btn)' }}
        >
          {saving ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-(color:--app-btn-fg) border-t-transparent" />
          ) : (
            <>
              <Check className="size-4" strokeWidth={2.5} />
              Cargar marca
            </>
          )}
        </button>
        <p className="mt-2.5 text-center text-[12px] leading-relaxed text-(color:--app-text-muted)">
          Queda <b>pendiente</b> hasta que te validen. La confirma tu coach, o al menos 5 compañeros.
        </p>
      </div>
    </div>
  )
}

// ─── Compartidos ──────────────────────────────────────────────────────────────

function ListSkeleton() {
  return (
    <ul className="space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="h-[64px] animate-pulse rounded-lg border border-(color:--app-border) bg-(--app-surface)" />
      ))}
    </ul>
  )
}

function EmptyState({ Icon, title, subtitle }: { Icon: AppIcon; title: string; subtitle: string }) {
  return (
    <div className="rounded-lg border border-(color:--app-border) bg-(--app-surface) px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-lg bg-(--app-accent-soft)"><Icon className="size-6 text-(color:--app-accent-fg)" stroke={1.75} /></div>
      <p className="text-[15px] font-bold text-(color:--app-text)">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-[13px] leading-relaxed text-(color:--app-text-muted)">{subtitle}</p>
    </div>
  )
}
