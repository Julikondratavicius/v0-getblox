import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { CheckCircle2, ChevronDown, ChevronUp, Clock, X } from 'lucide-react-native'
import { useClientAppData, useSaveSession } from '@/lib/api'
import { useClientStore } from '@/lib/store'
import type { DayWithTree, RoutineExerciseRow } from '@/lib/supabase'

type Phase = 'day-select' | 'workout' | 'rpe' | 'done'

function formatMmSs(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatSetsReps(ex: RoutineExerciseRow): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

function getSectionEmoji(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm')) return '🔥'
  if (l.includes('estiramiento') || l.includes('cool') || l.includes('flex')) return '🧘'
  if (l.includes('cardio')) return '❤️'
  return '💪'
}

// ─── Progress bar animada ─────────────────────────────────────────────────────
function ProgressBar({ pct }: { pct: number }) {
  const width = useSharedValue(0)
  useEffect(() => { width.value = withTiming(pct, { duration: 300 }) }, [pct, width])
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` }))
  return (
    <View className="h-1.5 w-full overflow-hidden rounded-full bg-border">
      <Animated.View className="h-full rounded-full bg-primary" style={style} />
    </View>
  )
}

// ─── Card de ejercicio expandible ─────────────────────────────────────────────
function ExerciseCard({
  ex,
  done,
  expanded,
  weight,
  onToggle,
  onExpand,
  onWeight,
}: {
  ex: RoutineExerciseRow
  done: boolean
  expanded: boolean
  weight: string
  onToggle: () => void
  onExpand: () => void
  onWeight: (v: string) => void
}) {
  return (
    <View
      className={`mb-2 rounded-xl border bg-surface ${done ? 'border-primary' : 'border-border'}`}
    >
      <TouchableOpacity
        className="flex-row items-center gap-3 px-4 py-3"
        onPress={onExpand}
        activeOpacity={0.7}
      >
        <TouchableOpacity onPress={onToggle} hitSlop={8}>
          {done ? (
            <CheckCircle2 size={24} color="#2a6b4a" />
          ) : (
            <View className="size-6 rounded-full border-2 border-border" />
          )}
        </TouchableOpacity>
        <View className="flex-1">
          <Text className={`font-semibold ${done ? 'text-text-muted line-through' : 'text-text-title'}`}>
            {ex.name}
          </Text>
          <Text className="text-xs text-text-muted">{formatSetsReps(ex)}</Text>
        </View>
        {expanded ? (
          <ChevronUp size={16} color="#8f8e8b" />
        ) : (
          <ChevronDown size={16} color="#8f8e8b" />
        )}
      </TouchableOpacity>

      {expanded && (
        <View className="gap-3 border-t border-border px-4 pb-4 pt-3">
          <View>
            <Text className="mb-1 text-xs font-semibold text-text-title">Peso usado (kg)</Text>
            <TextInput
              className="h-10 rounded-xl border border-border bg-bg px-3 text-base text-text-title"
              value={weight}
              onChangeText={onWeight}
              placeholder="—"
              placeholderTextColor="#8f8e8b"
              keyboardType="decimal-pad"
            />
          </View>
          {ex.notes ? (
            <Text className="text-xs leading-snug text-text-body">
              <Text className="font-semibold text-text-title">Nota: </Text>
              {ex.notes}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  )
}

// ─── Pantalla principal ───────────────────────────────────────────────────────
export default function SesionScreen() {
  const router = useRouter()
  const token = useClientStore((s) => s.clientToken)
  const { data, isLoading } = useClientAppData(token)
  const saveSession = useSaveSession(token)

  const [phase, setPhase] = useState<Phase>('day-select')
  const [activeDayIdx, setActiveDayIdx] = useState(0)
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')
  const startRef = useRef(Date.now())

  const routine = data?.routine
  const days: DayWithTree[] = routine?.days ?? []
  const day = days[activeDayIdx]

  const allExercises = useMemo(
    () => (day ? day.sections.flatMap((s) => s.exercises) : []),
    [day],
  )

  const doneCount = useMemo(
    () => allExercises.filter((ex) => checks[ex.id]).length,
    [allExercises, checks],
  )

  const allDone = allExercises.length > 0 && doneCount === allExercises.length
  const pct = allExercises.length > 0 ? (doneCount / allExercises.length) * 100 : 0

  // Timer
  useEffect(() => {
    if (phase !== 'workout') return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000)
    return () => clearInterval(t)
  }, [phase])

  // Auto-pasar a RPE
  useEffect(() => {
    if (allDone && phase === 'workout') setPhase('rpe')
  }, [allDone, phase])

  const toggleCheck = useCallback((id: string) => {
    setChecks((c) => ({ ...c, [id]: !c[id] }))
  }, [])

  async function handleSave() {
    if (!data) return
    await saveSession.mutateAsync({
      clientId: data.client.id,
      routineId: routine?.id ?? null,
      routineDayId: day?.id ?? null,
      rpe,
      durationMinutes: Math.round(elapsed / 60),
      comments: comments.trim() || null,
      exercisesCompleted: allExercises
        .filter((ex) => checks[ex.id])
        .map((ex) => ({
          exercise_name: ex.name,
          sets_done: ex.sets ?? 1,
          reps_done: ex.reps ?? ex.sets_reps_text ?? null,
          weight_used: weights[ex.id] || null,
        })),
    })
    setPhase('done')
  }

  // ── Loading ──
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator size="large" color="#2a6b4a" />
      </SafeAreaView>
    )
  }

  // ── Sin rutina ──
  if (!routine) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg px-6">
        <Text className="text-center text-base font-semibold text-text-title">
          Sin rutina asignada
        </Text>
        <TouchableOpacity className="mt-4" onPress={() => router.back()}>
          <Text className="text-sm font-semibold text-primary">Volver</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  // ── Selección de día ──
  if (phase === 'day-select') {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <View className="flex-row items-center justify-between px-5 pt-6">
          <Text className="text-xl font-bold text-text-title">¿Qué día entrenás?</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <X size={22} color="#8f8e8b" />
          </TouchableOpacity>
        </View>
        <Text className="mt-1 px-5 text-sm text-text-muted">Seleccioná el día de tu rutina</Text>

        <ScrollView className="mt-6 px-5" contentContainerStyle={{ gap: 8 }}>
          {days.map((d, i) => {
            const exCount = d.sections.reduce((n, s) => n + s.exercises.length, 0)
            return (
              <TouchableOpacity
                key={d.id}
                className="flex-row items-center justify-between rounded-xl border border-border bg-surface px-5 py-4"
                onPress={() => { setActiveDayIdx(i); setChecks({}); setPhase('workout') }}
                activeOpacity={0.8}
              >
                <View>
                  <Text className="font-semibold text-text-title">{d.name || `Día ${i + 1}`}</Text>
                  <Text className="text-xs text-text-muted">{exCount} ejercicios</Text>
                </View>
                <Text className="text-primary">→</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </SafeAreaView>
    )
  }

  // ── RPE ──
  if (phase === 'rpe') {
    return (
      <SafeAreaView className="flex-1 bg-bg px-5">
        <Text className="mt-6 text-xl font-bold text-text-title">¿Cómo te sentiste?</Text>
        <Text className="mt-1 text-sm text-text-muted">
          {formatMmSs(elapsed)} · {doneCount}/{allExercises.length} ejercicios
        </Text>

        <Text className="mt-8 mb-3 text-sm font-semibold text-text-title">
          Esfuerzo percibido (RPE 1–10)
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <TouchableOpacity
              key={n}
              onPress={() => setRpe(n)}
              className={`h-12 w-[18%] items-center justify-center rounded-xl border-2 ${
                rpe === n ? 'border-primary bg-primary' : 'border-border bg-surface'
              }`}
            >
              <Text className={`text-lg font-bold ${rpe === n ? 'text-white' : 'text-text-title'}`}>
                {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View className="mt-1 flex-row justify-between">
          <Text className="text-xs text-text-muted">Muy fácil</Text>
          <Text className="text-xs text-text-muted">Máximo esfuerzo</Text>
        </View>

        <Text className="mt-6 mb-2 text-sm font-semibold text-text-title">
          Comentario para tu entrenador (opcional)
        </Text>
        <TextInput
          className="rounded-xl border border-border bg-surface px-4 py-3 text-base text-text-title"
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          placeholder="Ej: Me cansé más de lo habitual..."
          placeholderTextColor="#8f8e8b"
          value={comments}
          onChangeText={setComments}
          style={{ minHeight: 80 }}
        />

        <View className="mt-auto gap-3 pb-4 pt-4">
          <TouchableOpacity
            className="h-14 items-center justify-center rounded-xl bg-primary"
            onPress={handleSave}
            disabled={saveSession.isPending}
            activeOpacity={0.85}
          >
            {saveSession.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-bold text-white">Terminar y guardar →</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setPhase('workout')} className="items-center py-1">
            <Text className="text-sm text-text-muted">← Volver a los ejercicios</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  // ── Done ──
  if (phase === 'done') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg px-6">
        <Text className="text-5xl">🎉</Text>
        <Text className="mt-4 text-2xl font-bold text-text-title">¡Sesión registrada!</Text>
        <Text className="mt-2 text-sm text-text-muted">
          {formatMmSs(elapsed)} · {doneCount} ejercicios{rpe ? ` · RPE ${rpe}/10` : ''}
        </Text>
        <Text className="mt-4 max-w-xs text-center text-sm text-text-muted">
          Tu entrenador ya puede ver tu progreso. ¡Buen trabajo!
        </Text>
        <TouchableOpacity
          className="mt-8 h-12 w-full max-w-xs items-center justify-center rounded-xl bg-primary"
          onPress={() => router.replace('/(tabs)/home')}
          activeOpacity={0.85}
        >
          <Text className="text-sm font-bold text-white">Volver al inicio</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  // ── Workout ──
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3">
        <View>
          <Text className="text-base font-bold text-text-title">
            {day?.name || 'Entrenamiento'}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-1">
            <Clock size={13} color="#8f8e8b" />
            <Text className="text-xs text-text-muted">{formatMmSs(elapsed)}</Text>
          </View>
        </View>
        <Text className="text-sm font-semibold text-primary">
          {doneCount}/{allExercises.length}
        </Text>
      </View>

      {/* Progress */}
      <View className="px-4 pb-2">
        <ProgressBar pct={pct} />
      </View>

      {/* Lista ejercicios */}
      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: allDone ? 20 : 90 }}
        keyboardShouldPersistTaps="handled"
      >
        {day?.sections.map((section) => (
          <View key={section.id} className="mb-5">
            <View className="mb-2 flex-row items-center gap-1.5">
              <Text>{getSectionEmoji(section.name)}</Text>
              <Text className="text-xs font-bold uppercase tracking-wide text-text-body">
                {section.name}
              </Text>
            </View>
            {section.exercises.map((ex) => (
              <ExerciseCard
                key={ex.id}
                ex={ex}
                done={!!checks[ex.id]}
                expanded={expandedId === ex.id}
                weight={weights[ex.id] ?? ''}
                onToggle={() => toggleCheck(ex.id)}
                onExpand={() => setExpandedId((id) => (id === ex.id ? null : ex.id))}
                onWeight={(v) => setWeights((w) => ({ ...w, [ex.id]: v }))}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      {/* CTA sticky */}
      {doneCount > 0 && !allDone && (
        <View className="absolute bottom-0 left-0 right-0 border-t border-border bg-surface px-4 py-3">
          <TouchableOpacity
            className="h-13 items-center justify-center rounded-xl bg-primary-light"
            style={{ height: 52 }}
            onPress={() => setPhase('rpe')}
            activeOpacity={0.85}
          >
            <Text className="text-sm font-bold text-white">
              Terminar sesión ({doneCount}/{allExercises.length}) →
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  )
}
