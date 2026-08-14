'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { IconChevronLeft as ChevronLeft, IconClock as Clock, IconX as X, IconPlayerPlay as Play, IconInfoCircle as Info, IconTrendingUp as TrendingUp, IconCheck as Check, IconRotate as RotateCcw } from '@tabler/icons-react'
import { IconAlertTriangle } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import type { RoutineDayRow, RoutineSectionRow, RoutineExerciseRow } from '@/lib/supabase/routinesRepo'
import { sectionIcon, type AppIcon } from '@/components/client-app/app-icons'
import { validVideoUrl } from '@/lib/utils'
import { blockTypeMeta, blockConfigSummary } from '@/lib/blox-admin/block-types'
import { formatExercisePrescription, formatRestSeconds, prescriptionParts, seriesCount } from '@/lib/blox-admin/prescription'
import { resolveRmLoad, missingMarkFor, type ResolvedRm, type StrengthData } from '@/lib/marks/one-rm'
import { SessionClose } from '@/components/client-app/session-close'
import { sessionVolumeKg, type Discovery, type WeekState } from '@/lib/weekly-streak'

type DayWithSections = RoutineDayRow & {
  sections: Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
}

// ─── Resolución de progresión semanal ───────────────────────────────────────
// El atleta ve la prescripción de SU semana actual. La progresión guarda el
// peso/reps por semana; acá lo aplicamos sobre la fila base (que codifica el
// tipo de carga en weight_kg / notes) sin tocar el resto del display.

function resolveRowForWeek(
  row: RoutineExerciseRow,
  weekIndex: number,
): { row: RoutineExerciseRow; isDeload: boolean } {
  const prog = row.progression
  if (!prog?.weeks?.length) return { row, isDeload: false }
  const idx = Math.min(Math.max(weekIndex, 0), prog.weeks.length - 1)
  const wk = prog.weeks[idx]
  if (!wk) return { row, isDeload: false }

  const next: RoutineExerciseRow = { ...row }
  const w = wk.weight?.trim()
  if (w) {
    // %RM base: el peso de la semana es un porcentaje → va en notes.
    const isPctBase = row.weight_kg == null && /%\s*RM/i.test(row.notes ?? '')
    if (isPctBase) {
      const rest = (row.notes ?? '').replace(/^\s*\d+(?:[.,]\d+)?\s*%\s*RM\s*(?:·\s*)?/i, '')
      next.notes = `${w}% RM${rest ? ` · ${rest}` : ''}`
    } else {
      const n = parseFloat(w.replace(',', '.'))
      next.weight_kg = Number.isFinite(n) ? n : row.weight_kg
    }
  }
  if (wk.reps?.trim()) {
    next.reps = wk.reps.trim()
    next.sets_reps_text = `${row.sets ?? ''}x${wk.reps.trim()}`.replace(/^x|x$/, '')
  }
  return { row: next, isDeload: !!wk.isDeload }
}

function resolveDaysForWeek(days: DayWithSections[], weekIndex: number): DayWithSections[] {
  return days.map((d) => ({
    ...d,
    sections: d.sections.map((s) => ({
      ...s,
      exercises: s.exercises.map((ex) => resolveRowForWeek(ex, weekIndex).row),
    })),
  }))
}

type Phase = 'day-select' | 'workout' | 'rpe' | 'saving' | 'done' | 'error'

type ExerciseCatalog = {
  id: string
  name: string
  description: string | null
  video_url: string | null
  muscle_group: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

// El formateo vive en lib/blox-admin/prescription.ts — compartido con la lista
// de días y con el admin, para que los tres digan exactamente lo mismo.
function formatSetsReps(ex: RoutineExerciseRow): string {
  return formatExercisePrescription(ex)
}

/** El porcentaje que prescribió el coach, venga de donde venga la fila. */
function pctFromRow(ex: RoutineExerciseRow): number | null {
  const m = ex.notes?.match(/(\d+(?:[.,]\d+)?)\s*%\s*RM/i)
  if (!m?.[1]) return null
  const n = parseFloat(m[1].replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

type WeightDisplay = {
  main: string
  sub: string
  /** Línea chica debajo: el "70% RM" cuando arriba ya mostramos los kilos. */
  note?: string
  /** De dónde salieron esos kilos (para el detalle del ejercicio). */
  rm?: ResolvedRm
}

/**
 * Qué carga mostrarle al atleta.
 *
 * Si el coach prescribió un %RM y el atleta tiene su 1RM cargado, lo que manda
 * son los KILOS: es lo único que puede poner en la barra. El porcentaje queda
 * abajo, chico, para que entienda de dónde salen.
 */
function extractWeight(ex: RoutineExerciseRow, strength?: StrengthData): WeightDisplay | null {
  const pct = pctFromRow(ex)

  if (pct != null) {
    const rm = resolveRmLoad(ex.name, pct, strength)
    if (rm) return { main: String(rm.kg), sub: 'kg', note: `${pct}% RM`, rm }
  }

  if (ex.weight_kg) {
    return { main: String(ex.weight_kg), sub: pct != null ? `${pct}% RM` : 'kg' }
  }
  if (pct != null) return { main: `${pct}%`, sub: 'RM' }
  const kgMatch = ex.notes?.match(/^(\d+(?:[.,]\d+)?)\s*kg/i)
  if (kgMatch) return { main: kgMatch[1]!, sub: 'kg' }
  if (/^BW\b/i.test(ex.notes ?? '')) return { main: 'Peso corporal', sub: '' }
  return null
}

/** Descanso de la fila, ya en minutos cuando corresponde. */
function restLabel(ex: RoutineExerciseRow): string | null {
  if (ex.rest_seconds && ex.rest_seconds > 0) return formatRestSeconds(ex.rest_seconds)
  const text = ex.rest_text?.trim()
  if (text && !/^0+\s*s/i.test(text)) return text
  return null
}

function cleanNote(ex: RoutineExerciseRow): string {
  if (!ex.notes) return ''
  return ex.notes
    .replace(/\d+(?:[.,]\d+)?\s*%\s*RM[^·]*/gi, '')
    .replace(/\d+(?:[.,]\d+)?\s*kg\b/gi, '')
    .replace(/^BW\s*(?:·\s*)?/i, '')
    .replace(/^[\s·]+|[\s·]+$/g, '')
    .trim()
}

function getSectionAccent(name: string): { color: string; bg: string; Icon: AppIcon } {
  const Icon = sectionIcon(name)
  const l = name.toLowerCase()
  // Colores con bg translúcido → legibles en claro y oscuro (mismo criterio que routine-day-list).
  if (l.includes('calor') || l.includes('warm') || l.includes('movilidad'))
    return { color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', Icon }
  if (l.includes('estir') || l.includes('cool') || l.includes('flex') || l.includes('recuper'))
    return { color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', Icon }
  if (l.includes('cardio') || l.includes('aerob'))
    return { color: '#f87171', bg: 'rgba(248,113,113,0.12)', Icon }
  if (l.includes('core') || l.includes('abdom') || l.includes('zona'))
    return { color: '#fb923c', bg: 'rgba(251,146,60,0.12)', Icon }
  if (l.includes('conector') || l.includes('activ'))
    return { color: '#c084fc', bg: 'rgba(192,132,252,0.12)', Icon }
  if (l.includes('balist') || l.includes('potencia') || l.includes('pliom'))
    return { color: '#f97316', bg: 'rgba(249,115,22,0.12)', Icon }
  if (l.includes('equilib') || l.includes('complement'))
    return { color: '#22d3ee', bg: 'rgba(34,211,238,0.12)', Icon }
  return { color: '#34d399', bg: 'rgba(52,211,153,0.12)', Icon }
}

// Extrae el ID de video de cualquier formato de YouTube (watch, youtu.be, embed,
// shorts, live, /v/, con o sin www/m/nocookie) y arma un embed sin controles:
// solo tocar el video reproduce/pausa — nada de barra, compartir, CC ni logo.
function getYouTubeEmbed(url: string): string | null {
  const match = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  )
  if (!match) return null
  const params = new URLSearchParams({
    controls: '0',       // sin barra de controles
    modestbranding: '1', // sin logo de YouTube
    rel: '0',            // sin videos relacionados
    playsinline: '1',    // no abre pantalla completa nativa en iOS
    iv_load_policy: '3', // sin anotaciones
    fs: '0',             // sin botón de pantalla completa
    disablekb: '1',      // sin atajos de teclado
  })
  return `https://www.youtube.com/embed/${match[1]}?${params.toString()}`
}

// Archivo de video directo (mp4/webm/mov…) → lo reproducimos embebido también.
function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(url)
}

// ─── Video embed ──────────────────────────────────────────────────────────────

function VideoPlayer({ url }: { url: string }) {
  const embed = getYouTubeEmbed(url)
  if (embed) {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <iframe
          src={embed}
          className="absolute inset-0 h-full w-full"
          allow="autoplay; encrypted-media; picture-in-picture"
          title="Video del ejercicio"
        />
      </div>
    )
  }
  if (isDirectVideoFile(url)) {
    return (
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <video
          src={url}
          controls
          playsInline
          className="absolute inset-0 h-full w-full"
        />
      </div>
    )
  }
  // URL de video no embebible (otro proveedor) → link como último recurso.
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mx-5 flex items-center gap-2 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-4 py-3 text-[14px] font-semibold text-(color:--app-accent-fg)"
    >
      <Play className="size-4 fill-(--app-accent-fg)" strokeWidth={0} />
      Ver video del ejercicio
    </a>
  )
}

// ─── Exercise detail bottom sheet ────────────────────────────────────────────

function ExerciseSheet({
  ex,
  catalog,
  loading,
  onClose,
  strengthData,
  clientToken,
}: {
  ex: RoutineExerciseRow
  catalog: ExerciseCatalog | null
  loading: boolean
  onClose: () => void
  strengthData?: StrengthData
  clientToken: string
}) {
  const setsReps = formatSetsReps(ex)
  const weight = extractWeight(ex, strengthData)
  const rest = restLabel(ex)
  // Reconocemos el movimiento pero todavía no tenemos su 1RM: en vez de dejarlo
  // con el porcentaje pelado, le decimos exactamente qué cargar para resolverlo.
  const missingMark = weight?.rm ? null : pctFromRow(ex) != null ? missingMarkFor(ex.name, strengthData) : null
  const note = cleanNote(ex)
  const videoUrl = validVideoUrl(ex.video_url ?? catalog?.video_url)
  const description = catalog?.description ?? null
  const muscleGroup = catalog?.muscle_group ?? null

  // Bloquear scroll del body mientras el sheet está abierto
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="relative max-h-[94dvh] min-h-[62dvh] overflow-y-auto rounded-t-3xl bg-(--app-surface)"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        {/* Handle */}
        <div className="sticky top-0 z-10 bg-(--app-surface) px-5 pb-2 pt-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-(--app-border)" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[20px] font-black leading-tight text-(color:--app-text)">{ex.name}</h2>
              {muscleGroup && (
                <p className="mt-0.5 text-[12px] font-medium text-(color:--app-text-muted)">{muscleGroup}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--app-surface-3) text-(color:--app-text-muted)"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-10">
          {/* Sets / reps / peso */}
          {(setsReps !== '—' || weight) && (
            <div
              className="mb-4 flex flex-wrap items-center gap-2 rounded-lg px-4 py-3"
              style={{ background: 'var(--app-accent-soft)' }}
            >
              <div>
                <p className="text-[16px] font-black text-(color:--app-accent-fg)">{setsReps}</p>
                {weight && (
                  <p className="text-[13px] font-semibold text-(color:--app-accent-fg)/70">
                    {weight.main} {weight.sub}
                    {weight.note && <span className="ml-1.5 font-medium">· {weight.note}</span>}
                  </p>
                )}
              </div>
              {rest && (
                <span className="ml-auto rounded-full bg-(--app-surface) px-2.5 py-1 text-[11px] font-semibold text-(color:--app-text-soft)">
                  {rest} de descanso
                </span>
              )}
            </div>
          )}

          {/* De dónde salen esos kilos: el %RM aplicado sobre SU marca. */}
          {weight?.rm && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-3">
              <TrendingUp className="mt-0.5 size-4 shrink-0 text-(color:--app-accent-fg)" strokeWidth={2} />
              <p className="text-[12px] leading-relaxed text-(color:--app-text-soft)">
                <span className="font-bold text-(color:--app-text)">{weight.rm.pct}% de tu 1RM</span> de{' '}
                {weight.rm.markLabel} ({weight.rm.oneRm} kg) ={' '}
                <span className="font-bold text-(color:--app-text)">{weight.rm.kg} kg</span>.
                <span className="text-(color:--app-text-faint)"> Redondeado al disco más cercano.</span>
              </p>
            </div>
          )}

          {/* Sabemos qué movimiento es, pero no su máximo: lo invitamos a cargarlo. */}
          {missingMark && (
            <Link
              href={`/c/${clientToken}/perfil/fuerza-base`}
              className="mb-4 flex items-start gap-2 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-3"
            >
              <Info className="mt-0.5 size-4 shrink-0 text-(color:--app-text-muted)" strokeWidth={2} />
              <p className="text-[12px] leading-relaxed text-(color:--app-text-soft)">
                Cargá tu 1RM de <span className="font-bold text-(color:--app-text)">{missingMark.label}</span> en
                Fuerza Base y te calculamos los kilos exactos de cada porcentaje.
              </p>
            </Link>
          )}

          {/* Video — a todo el ancho para darle el mayor tamaño posible */}
          {loading ? (
            <div className="-mx-5 mb-4 flex aspect-video items-center justify-center bg-(--app-surface-3)">
              <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
            </div>
          ) : videoUrl ? (
            <div className="-mx-5 mb-4">
              <VideoPlayer url={videoUrl} />
            </div>
          ) : null}

          {/* Nota del coach */}
          {note && (
            <div className="mb-4 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-3">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Nota del coach</p>
              <p className="text-[13px] leading-relaxed text-(color:--app-text-soft)">{note}</p>
            </div>
          )}

          {/* Descripción del ejercicio */}
          {description && (
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Descripción</p>
              <p className="text-[14px] leading-relaxed text-(color:--app-text-soft)">{description}</p>
            </div>
          )}

          {!videoUrl && !description && !note && !loading && (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Info className="size-8 text-(color:--app-border)" strokeWidth={1.5} />
              <p className="text-[13px] text-(color:--app-text-faint)">Sin información adicional para este ejercicio.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Exercise card (sin checkbox) ────────────────────────────────────────────

function ExerciseCard({
  ex,
  index,
  onTap,
  strengthData,
}: {
  ex: RoutineExerciseRow
  index: number
  onTap: () => void
  strengthData?: StrengthData
}) {
  const parts    = prescriptionParts(ex)
  const weight   = extractWeight(ex, strengthData)
  const note     = cleanNote(ex)
  const hasDetail = !!(ex.exercise_id || ex.video_url || note || weight?.rm)

  return (
    <button
      type="button"
      onClick={onTap}
      className="flex w-full items-center gap-3 rounded-lg border border-(color:--app-border-3) bg-(--app-surface) px-4 py-4 text-left transition-colors active:bg-(--app-surface-2)"
    >
      {/* Badge numérico */}
      <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-(--app-surface-3) text-[14px] font-bold text-(color:--app-text-muted)">
        {index}
      </div>

      {/* Nombre + prescripción + nota.
          La prescripción va con el número fuerte y la unidad atenuada: de un
          vistazo se distingue qué son series y qué reps. La nota baja a su
          propia línea para que no compita con lo que hay que hacer. */}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-snug text-(color:--app-text)">{ex.name}</p>

        {parts.length > 0 && (
          <p className="mt-1 text-[13px] leading-snug">
            {parts.map((p, i) => (
              <span key={i}>
                {i > 0 && <span className="mx-1.5 text-(color:--app-text-faint)">·</span>}
                <span className="font-bold text-(color:--app-text)">{p.value}</span>
                {p.unit && (
                  <span className="ml-1 text-[11px] font-semibold text-(color:--app-text-muted)">{p.unit}</span>
                )}
              </span>
            ))}
          </p>
        )}

        {note && (
          <p className="mt-1 text-[11px] leading-snug text-(color:--app-text-faint)">{note}</p>
        )}
      </div>

      {/* Carga. Con %RM resuelto mandan los kilos y el porcentaje baja chiquito:
          en la barra se cargan kilos, no porcentajes. */}
      {weight && (
        <div className="shrink-0 text-right">
          <p className={`${weight.sub ? 'text-[17px] leading-none' : 'max-w-16 text-[11px] leading-tight'} font-extrabold text-(color:--app-accent-fg)`}>
            {weight.main}
            <span className="ml-0.5 text-[11px] font-semibold text-(color:--app-text-muted)">
              {weight.sub === 'kg' || weight.sub === 'RM' ? weight.sub : ''}
            </span>
          </p>
          {weight.note ? (
            <p className="text-[10px] font-semibold text-(color:--app-text-muted)">{weight.note}</p>
          ) : weight.sub && weight.sub !== 'kg' && weight.sub !== 'RM' ? (
            <p className="text-[10px] font-semibold text-(color:--app-text-muted)">{weight.sub}</p>
          ) : null}
        </div>
      )}

      {/* Indicador de detalle */}
      {hasDetail && (
        <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-(--app-accent-soft)">
          <Info className="size-3.5 text-(color:--app-accent-fg)" strokeWidth={2} />
        </div>
      )}
    </button>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function ClientSessionView({
  clientId,
  clientToken,
  routineId,
  days,
  currentWeekIndex = 0,
  totalWeeks = 1,
  initialDayIndex,
  strengthData,
}: {
  clientId: string
  clientToken: string
  routineId: string
  /** 1RM del atleta (Fuerza Base) para resolver los "% RM" a kilos. */
  strengthData?: StrengthData
  days: DayWithSections[]
  currentWeekIndex?: number
  totalWeeks?: number
  initialDayIndex?: number
}) {
  const [phase, setPhase] = useState<Phase>(() => {
    if (initialDayIndex !== undefined) return 'workout'
    return days.length > 1 ? 'day-select' : 'workout'
  })
  const [activeDayIndex, setActiveDayIndex] = useState(initialDayIndex ?? 0)
  const [elapsed, setElapsed] = useState(0)
  const [sessionStart] = useState(() => Date.now())
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [weekState, setWeekState] = useState<WeekState | null>(null)
  const [discovery, setDiscovery] = useState<Discovery | null>(null)

  // Exercise detail sheet
  const [selectedEx, setSelectedEx] = useState<RoutineExerciseRow | null>(null)
  const [catalogDetail, setCatalogDetail] = useState<ExerciseCatalog | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const supabase = useRef(createBrowserSupabase()).current

  // Resolver la prescripción de la semana actual del atleta.
  const resolvedDays = useMemo(
    () => resolveDaysForWeek(days, currentWeekIndex),
    [days, currentWeekIndex],
  )
  const day = resolvedDays[activeDayIndex]

  // ¿La semana actual es un deload para algún ejercicio del día?
  const weekIsDeload = useMemo(() => {
    const src = days[activeDayIndex]
    if (!src) return false
    return src.sections.some((s) =>
      s.exercises.some((ex) => {
        const wk = ex.progression?.weeks
        if (!wk?.length) return false
        const idx = Math.min(Math.max(currentWeekIndex, 0), wk.length - 1)
        return !!wk[idx]?.isDeload
      }),
    )
  }, [days, activeDayIndex, currentWeekIndex])

  const showWeekBadge = totalWeeks > 1

  const allExercises = day ? day.sections.flatMap((s) => s.exercises) : []
  // seriesCount entiende la notación del coach ("3-3-3" = 3 series); sumar
  // ex.sets dejaba en cero a todo ejercicio de texto libre.
  const totalSeries  = allExercises.reduce((n, ex) => n + seriesCount(ex), 0)

  // Timer
  useEffect(() => {
    if (phase !== 'workout') return
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStart) / 1000)),
      1000,
    )
    return () => clearInterval(t)
  }, [phase, sessionStart])

  // Abrir detalle del ejercicio
  async function openExercise(ex: RoutineExerciseRow) {
    setSelectedEx(ex)
    setCatalogDetail(null)
    if (!ex.exercise_id) return
    setLoadingDetail(true)
    const { data } = await supabase
      .from('exercises')
      .select('id, name, description, video_url, muscle_group')
      .eq('id', ex.exercise_id)
      .maybeSingle()
    setCatalogDetail(data as ExerciseCatalog | null)
    setLoadingDetail(false)
  }

  async function saveSession() {
    setPhase('saving')

    setSaveError(null)
    const payload = {
      client_id: clientId,
      client_token: clientToken,
      routine_id: routineId,
      routine_day_id: day?.id ?? null,
      rpe,
      duration_minutes: Math.round(elapsed / 60),
      comments: comments.trim() || null,
      exercises_completed: allExercises.map((ex) => ({
        exercise_name: ex.name,
        sets_done: ex.sets ?? 1,
        reps_done: ex.reps ?? ex.sets_reps_text ?? null,
        weight_used: ex.weight_kg ?? null,
      })),
    }

    try {
      let res = await fetch('/api/blox-app/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      // Reintentar una vez si falló (ej. red inestable)
      if (!res.ok) {
        console.warn('[session] primer intento falló, reintentando…')
        res = await fetch('/api/blox-app/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({})) as { error?: string; detail?: string }
        const msg = errBody.detail ?? errBody.error ?? `HTTP ${res.status}`
        console.error('[session] error al guardar:', msg)
        setSaveError(msg)
        setPhase('error')
        return
      }
      // Racha semanal + descubrimiento para el cierre (si el server los mandó).
      const okBody = await res.json().catch(() => null) as
        { week_state?: WeekState | null; discovery?: Discovery | null } | null
      setWeekState(okBody?.week_state ?? null)
      setDiscovery(okBody?.discovery ?? null)
    } catch (err) {
      console.error('[session] error de red al guardar sesión:', err)
      setSaveError('Sin conexión. Revisá tu internet e intentá de nuevo.')
      setPhase('error')
      return
    }
    setPhase('done')
  }

  // ─── Selección de día ──────────────────────────────────────────────────────
  if (phase === 'day-select') {
    return (
      <div
        className="flex min-h-screen flex-col px-5 pb-10 pt-12"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        {showWeekBadge && (
          <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-(--app-accent-soft) px-3 py-1 text-[12px] font-bold text-(color:--app-accent-fg)">
            <TrendingUp className="size-3.5" aria-hidden="true" />
            Semana {currentWeekIndex + 1} de {totalWeeks}
            {weekIsDeload && (
              <span className="ml-1 rounded-full bg-(--status-recovery-bg) px-1.5 py-0.5 text-[10px] font-bold text-(--status-recovery-text)">
                deload
              </span>
            )}
          </span>
        )}
        <h2 className="text-[22px] font-black text-(color:--app-text)">¿Qué día entrenás hoy?</h2>
        <p className="mt-1 text-[13px] text-(color:--app-text-muted)">Seleccioná el bloque de tu rutina</p>
        <ul className="mt-6 space-y-2">
          {resolvedDays.map((d, i) => {
            const exCount = d.sections.reduce((n, s) => n + s.exercises.length, 0)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => { setActiveDayIndex(i); setPhase('workout') }}
                  className="flex w-full items-center justify-between rounded-lg border border-(color:--app-border-3) bg-(--app-surface) px-5 py-4 text-left transition-[border-color,transform] hover:border-(color:--app-accent) active:scale-[0.98]"
                >
                  <div>
                    <p className="font-bold text-(color:--app-text)">{d.name || `Día ${i + 1}`}</p>
                    <p className="text-[13px] text-(color:--app-text-muted)">{exCount} ejercicios</p>
                  </div>
                  <span
                    className="flex size-8 items-center justify-center rounded-xl text-(color:--app-btn-fg)"
                    style={{ background: 'var(--app-btn)' }}
                  >
                    →
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <Link href={`/c/${clientToken}`} className="mt-auto pt-6 text-center text-sm text-(color:--app-text-muted)">
          ← Volver al inicio
        </Link>
      </div>
    )
  }

  // ─── RPE ───────────────────────────────────────────────────────────────────
  if (phase === 'rpe' || phase === 'saving') {
    return (
      <div
        className="flex min-h-screen flex-col px-5 pb-10 pt-12"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        <h2 className="text-[22px] font-black text-(color:--app-text)">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-[13px] text-(color:--app-text-muted)">
          {formatMmSs(elapsed)} · {allExercises.length} ejercicios
        </p>

        <div className="mt-8">
          <p className="mb-3 text-[13px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
            Esfuerzo percibido (RPE 1–10)
          </p>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRpe(n)}
                className="flex h-12 w-full items-center justify-center rounded-xl border-2 text-[17px] font-black transition-[border-color,background-color,color,transform] active:scale-95"
                style={rpe === n
                  ? { borderColor: 'var(--app-btn)', background: 'var(--app-btn)', color: 'var(--app-btn-fg)' }
                  : { borderColor: 'var(--app-border-3)', background: 'var(--app-surface)', color: 'var(--app-text)' }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-(color:--app-text-muted)">
            <span>Muy fácil</span>
            <span>Máximo esfuerzo</span>
          </div>
        </div>

        <div className="mt-6">
          <label className="text-[13px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
            Comentario para tu entrenador
          </label>
          <textarea
            className="mt-2 w-full rounded-lg border border-(color:--app-border-3) bg-(--app-surface) px-4 py-3 text-[16px] text-(color:--app-text) outline-none focus:border-(color:--app-accent)"
            rows={3}
            placeholder="Ej: Me cansé más de lo habitual en las sentadillas…"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>

        <div className="mt-auto pt-6 space-y-2">
          <button
            type="button"
            onClick={saveSession}
            disabled={phase === 'saving'}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[16px] font-black text-(color:--app-btn-fg) transition-transform disabled:opacity-60 active:scale-[0.98]"
            style={{ background: 'var(--app-btn)' }}
          >
            {phase === 'saving' ? 'Guardando…' : (<><Check className="size-5" strokeWidth={2.5} /> Guardar sesión</>)}
          </button>
          <button
            type="button"
            onClick={() => setPhase('workout')}
            className="w-full py-3 text-[13px] font-semibold text-(color:--app-text-muted)"
          >
            ← Volver a los ejercicios
          </button>
        </div>
      </div>
    )
  }

  // ─── Error ─────────────────────────────────────────────────────────────────
  if (phase === 'error') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        <div className="mb-4 flex size-20 items-center justify-center rounded-3xl bg-(--status-injured-bg)"><IconAlertTriangle className="size-9 text-(--status-injured-text)" stroke={1.75} /></div>
        <p className="text-[22px] font-black text-(color:--app-text)">No se pudo guardar</p>
        <p className="mt-2 max-w-xs text-[14px] text-(color:--app-text-muted)">
          {saveError ?? 'Error desconocido. Avisale a tu entrenador.'}
        </p>
        <button
          type="button"
          onClick={() => { setSaveError(null); saveSession() }}
          className="mt-8 flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-black text-(color:--app-btn-fg)"
          style={{ background: 'var(--app-btn)' }}
        >
          <RotateCcw className="size-4" strokeWidth={2.25} />
          Reintentar
        </button>
        <Link
          href={`/c/${clientToken}`}
          className="mt-3 text-[13px] font-semibold text-(color:--app-text-muted)"
        >
          Volver al inicio sin guardar
        </Link>
      </div>
    )
  }

  // ─── Done ──────────────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <SessionClose
        clientToken={clientToken}
        elapsed={elapsed}
        exerciseCount={allExercises.length}
        rpe={rpe}
        volumeKg={sessionVolumeKg(allExercises.map((ex) => ({
          exercise_name: ex.name,
          sets_done: ex.sets ?? 1,
          reps_done: ex.reps ?? ex.sets_reps_text ?? undefined,
          weight_used: ex.weight_kg != null ? String(ex.weight_kg) : undefined,
        })))}
        dayName={day?.name ?? null}
        weekIsDeload={weekIsDeload}
        weekState={weekState}
        discovery={discovery}
      />
    )
  }

  // ─── Workout ───────────────────────────────────────────────────────────────
  let globalIndex = 0

  return (
    <div
      className="min-h-screen bg-(--app-surface-2) pb-20"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* ── Header sticky ──────────────────────────────────────────────────── */}
      <div
        className="sticky top-0 z-20 bg-(--app-surface-2) px-4 pb-4"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))' }}
      >
        {/* 3-column: back | timer (centered) | terminar */}
        <div className="relative flex items-center justify-between">
          {/* ← Atrás */}
          <Link
            href={`/c/${clientToken}/rutina`}
            className="flex size-9 items-center justify-center rounded-xl bg-(--app-surface) text-(color:--app-text) shadow-sm"
          >
            <ChevronLeft className="size-5" />
          </Link>

          {/* Timer — absolutamente centrado */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-1.5 text-white">
            <Clock className="size-3.5 opacity-60" />
            <span className="text-[14px] font-black tabular-nums">{formatMmSs(elapsed)}</span>
          </div>

          {/* Terminar — botón terciario (solo texto) */}
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            className="text-[14px] font-bold text-(color:--app-accent-fg) transition-opacity active:opacity-60"
          >
            Terminar →
          </button>
        </div>

        {/* Subtítulo del día */}
        <div className="mt-4">
          <h1 className="text-[20px] font-black leading-tight text-(color:--app-text)">
            {day?.name || 'Entrenamiento'}
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-(color:--app-text-muted)">
            <span>{allExercises.length} ejercicios · {totalSeries} series</span>
            {showWeekBadge && (
              <span className="inline-flex items-center gap-1 font-bold text-(color:--app-accent-fg)">
                · <TrendingUp className="size-3" aria-hidden="true" />
                Sem {currentWeekIndex + 1}/{totalWeeks}
                {weekIsDeload && <span className="text-(--status-recovery-text)">· deload</span>}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* ── Secciones + ejercicios ─────────────────────────────────────────── */}
      <div className="space-y-6 px-4 pt-1 pb-4">
        {day?.sections.map((section) => {
          const typed = section.type ? blockTypeMeta(section.type) : null
          const color = typed ? typed.color : getSectionAccent(section.name).color
          const bg = typed ? `${typed.color}1f` : getSectionAccent(section.name).bg
          const Icon = typed ? typed.Icon : getSectionAccent(section.name).Icon
          const cfgSummary = blockConfigSummary(section.type, section.config)
          return (
            <div key={section.id}>
              {/* Header de sección */}
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{ background: bg, color }}
                >
                  <Icon className="size-3.5 shrink-0" stroke={2} />
                  {section.name}
                </span>
                {cfgSummary && (
                  <span className="text-[11px] font-semibold" style={{ color }}>
                    {cfgSummary}
                  </span>
                )}
              </div>

              {/* Cards */}
              <div className="space-y-2">
                {section.exercises.map((ex) => {
                  globalIndex++
                  const idx = globalIndex
                  return (
                    <ExerciseCard
                      key={ex.id}
                      ex={ex}
                      index={idx}
                      onTap={() => openExercise(ex)}
                      strengthData={strengthData}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Exercise detail bottom sheet ──────────────────────────────────── */}
      {selectedEx && (
        <ExerciseSheet
          ex={selectedEx}
          catalog={catalogDetail}
          loading={loadingDetail}
          onClose={() => { setSelectedEx(null); setCatalogDetail(null) }}
          strengthData={strengthData}
          clientToken={clientToken}
        />
      )}
    </div>
  )
}
