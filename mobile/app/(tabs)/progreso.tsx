import {
  RefreshControl,
  ScrollView,
  Text,
  View,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckCircle2, Clock, Flame } from 'lucide-react-native'
import { useClientAppData, computeStreakInfo } from '@/lib/api'
import { useClientStore } from '@/lib/store'
import type { ExerciseCompleted, SessionLogRow } from '@/lib/supabase'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

function rpeColor(rpe: number): string {
  if (rpe <= 4) return '#2a6b4a'
  if (rpe <= 7) return '#d4a024'
  return '#e04a6b'
}

function rpeBg(rpe: number): string {
  if (rpe <= 4) return '#f0f9f4'
  if (rpe <= 7) return '#fdf8ec'
  return '#fdf0f3'
}

function SessionCard({ s }: { s: SessionLogRow }) {
  const exList: ExerciseCompleted[] = Array.isArray(s.exercises_completed)
    ? s.exercises_completed
    : []

  return (
    <View className="mb-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-sm font-bold capitalize text-text-title">
            {formatDate(s.logged_at)}
          </Text>
          <View className="mt-1 flex-row flex-wrap items-center gap-2">
            {s.duration_minutes != null && (
              <View className="flex-row items-center gap-1">
                <Clock size={12} color="#8f8e8b" />
                <Text className="text-xs text-text-muted">
                  {formatDuration(s.duration_minutes)}
                </Text>
              </View>
            )}
            {s.rpe != null && (
              <View
                className="rounded-full px-2 py-0.5"
                style={{ backgroundColor: rpeBg(s.rpe) }}
              >
                <Text className="text-xs font-bold" style={{ color: rpeColor(s.rpe) }}>
                  RPE {s.rpe}
                </Text>
              </View>
            )}
          </View>
        </View>
        <CheckCircle2 size={20} color="#2a6b4a" />
      </View>

      {exList.length > 0 && (
        <View className="mt-3 gap-1 border-t border-border pt-3">
          {exList.map((ex, i) => (
            <View key={i} className="flex-row items-center justify-between">
              <Text className="text-xs text-text-title">{ex.exercise_name}</Text>
              <Text className="text-xs text-text-muted">
                {ex.sets_done} series{ex.weight_used ? ` · ${ex.weight_used} kg` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}

      {s.comments ? (
        <Text className="mt-3 border-t border-border pt-3 text-xs leading-snug text-text-body">
          "{s.comments}"
        </Text>
      ) : null}
    </View>
  )
}

export default function ProgresoScreen() {
  const token = useClientStore((s) => s.clientToken)
  const { data, isLoading, refetch, isRefetching } = useClientAppData(token)

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator size="large" color="#2a6b4a" />
      </SafeAreaView>
    )
  }

  const sessions = data?.sessions ?? []
  const { streakWeeks } = computeStreakInfo(sessions, data?.client.training_days_per_week ?? null)

  const withRpe = sessions.filter((s) => s.rpe != null)
  const avgRpe =
    withRpe.length > 0
      ? Math.round(withRpe.reduce((n, s) => n + (s.rpe ?? 0), 0) / withRpe.length)
      : null

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor="#2a6b4a"
          />
        }
      >
        <Text className="mb-1 text-2xl font-bold text-text-title">Tu progreso</Text>
        <Text className="mb-5 text-sm text-text-muted">
          {sessions.length > 0
            ? `${sessions.length} sesión${sessions.length !== 1 ? 'es' : ''} registrada${sessions.length !== 1 ? 's' : ''}`
            : 'Completá tu primer entrenamiento para ver tu progreso.'}
        </Text>

        {/* Stats */}
        {sessions.length > 0 && (
          <View className="mb-5 flex-row gap-3">
            <View className="flex-1 items-center rounded-xl border border-border bg-surface py-4">
              <Flame size={20} color="#e85d2a" />
              <Text className="mt-1 text-xl font-bold text-text-title">{sessions.length}</Text>
              <Text className="text-xs text-text-muted">sesiones</Text>
            </View>
            <View className="flex-1 items-center rounded-xl border border-border bg-surface py-4">
              <Text className="text-xl">🔥</Text>
              <Text className="mt-1 text-xl font-bold text-text-title">{streakWeeks}</Text>
              <Text className="text-xs text-text-muted">{streakWeeks === 1 ? 'semana' : 'semanas'} racha</Text>
            </View>
            {avgRpe != null && (
              <View className="flex-1 items-center rounded-xl border border-border bg-surface py-4">
                <Text className="text-xl">💪</Text>
                <Text className="mt-1 text-xl font-bold text-text-title">{avgRpe}/10</Text>
                <Text className="text-xs text-text-muted">RPE prom.</Text>
              </View>
            )}
          </View>
        )}

        {sessions.length === 0 ? (
          <View className="items-center rounded-2xl border border-dashed border-border px-5 py-12">
            <Text className="text-base font-semibold text-text-title">
              Todavía no hay sesiones
            </Text>
            <Text className="mt-2 text-center text-sm text-text-muted">
              Completá tu primer entrenamiento y aparecerá acá.
            </Text>
          </View>
        ) : (
          sessions.map((s) => <SessionCard key={s.id} s={s} />)
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
