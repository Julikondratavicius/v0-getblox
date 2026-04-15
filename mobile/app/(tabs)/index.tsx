import { useRouter } from 'expo-router'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react-native'
import { useClientAppData } from '@/lib/api'
import { useClientStore } from '@/lib/store'

function formatRelative(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff < 7) return `Hace ${diff} días`
  return `Hace ${Math.floor(diff / 7)} sem.`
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

export default function HomeScreen() {
  const router = useRouter()
  const token = useClientStore((s) => s.clientToken)
  const clearToken = useClientStore((s) => s.clearClientToken)
  const { data, isLoading, isError, refetch, isRefetching } = useClientAppData(token)

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator size="large" color="#2a6b4a" />
      </SafeAreaView>
    )
  }

  if (isError || !data) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg px-6">
        <Text className="text-center text-base font-semibold text-text-title">
          No se pudo cargar tu información
        </Text>
        <TouchableOpacity className="mt-4" onPress={() => void refetch()}>
          <Text className="text-sm font-semibold text-primary">Reintentar</Text>
        </TouchableOpacity>
        <TouchableOpacity className="mt-3" onPress={clearToken}>
          <Text className="text-sm text-text-muted">Cambiar código de acceso</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const { client, routine, sessions } = data
  const firstName = client.name.split(' ')[0]

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor="#2a6b4a"
          />
        }
      >
        {/* Header */}
        <View className="mb-6">
          <Text className="text-sm text-text-muted">Bienvenido/a de vuelta</Text>
          <Text className="mt-0.5 text-2xl font-bold text-text-title">Hola, {firstName} 👋</Text>
        </View>

        {/* Rutina activa */}
        {routine ? (
          <View className="mb-5 overflow-hidden rounded-2xl border border-border bg-surface">
            {/* Header verde */}
            <View className="bg-primary px-5 py-4">
              <Text className="text-xs font-semibold uppercase tracking-widest text-green-200">
                Rutina activa
              </Text>
              <Text className="mt-1 text-lg font-bold text-white">{routine.name}</Text>
              <Text className="mt-0.5 text-xs text-green-200">
                {routine.duration_weeks} semanas · {routine.days.length} días
              </Text>
            </View>

            {/* Días */}
            {routine.days.slice(0, 3).map((day, i) => {
              const exCount = day.sections.reduce((n, s) => n + s.exercises.length, 0)
              return (
                <View
                  key={day.id}
                  className="flex-row items-center justify-between border-b border-border px-5 py-3"
                >
                  <View>
                    <Text className="text-sm font-semibold text-text-title">
                      {day.name || `Día ${i + 1}`}
                    </Text>
                    <Text className="text-xs text-text-muted">{exCount} ejercicios</Text>
                  </View>
                </View>
              )
            })}

            {/* CTA */}
            <TouchableOpacity
              className="mx-5 my-4 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
              onPress={() => router.push('/sesion')}
              activeOpacity={0.85}
            >
              <Text className="text-sm font-bold text-white">Empezar entrenamiento</Text>
              <ArrowRight size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        ) : (
          <View className="mb-5 items-center rounded-2xl border border-border bg-surface px-5 py-8">
            <Text className="text-base font-semibold text-text-title">Sin rutina asignada</Text>
            <Text className="mt-1 text-sm text-text-muted">
              Tu entrenador todavía no te asignó una rutina.
            </Text>
          </View>
        )}

        {/* Últimas sesiones */}
        {sessions.length > 0 && (
          <View>
            <Text className="mb-3 text-sm font-bold text-text-title">Últimas sesiones</Text>
            <View className="gap-2">
              {sessions.slice(0, 3).map((s) => (
                <View
                  key={s.id}
                  className="flex-row items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <CheckCircle2 size={20} color="#2a6b4a" />
                  <View className="flex-1">
                    <Text className="text-sm font-semibold capitalize text-text-title">
                      {formatRelative(s.logged_at)}
                    </Text>
                    <View className="mt-0.5 flex-row items-center gap-2">
                      {s.duration_minutes != null && (
                        <View className="flex-row items-center gap-1">
                          <Clock size={12} color="#8f8e8b" />
                          <Text className="text-xs text-text-muted">
                            {formatDuration(s.duration_minutes)}
                          </Text>
                        </View>
                      )}
                      {s.rpe != null && (
                        <Text
                          className="text-xs font-bold"
                          style={{ color: rpeColor(s.rpe) }}
                        >
                          RPE {s.rpe}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
