import { useState } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import { useClientAppData } from '@/lib/api'
import { useClientStore } from '@/lib/store'
import { hapticMedium } from '@/lib/haptics'
import type { RoutineExerciseRow } from '@/lib/supabase'

function getSectionEmoji(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm')) return '🔥'
  if (l.includes('estiramiento') || l.includes('cool') || l.includes('flex')) return '🧘'
  if (l.includes('cardio')) return '❤️'
  if (l.includes('core') || l.includes('abdom')) return '🎯'
  return '💪'
}

function formatSetsReps(ex: RoutineExerciseRow): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

export default function WorkoutScreen() {
  const router = useRouter()
  const token = useClientStore((s) => s.clientToken)
  const { data, isLoading } = useClientAppData(token)
  const [activeDayIdx, setActiveDayIdx] = useState(0)

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg">
        <ActivityIndicator size="large" color="#2a6b4a" />
      </SafeAreaView>
    )
  }

  const routine = data?.routine

  if (!routine) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-bg px-6">
        <Text className="text-center text-base font-semibold text-text-title">
          Sin rutina asignada
        </Text>
        <Text className="mt-2 text-center text-sm text-text-muted">
          Tu entrenador todavía no te asignó una rutina.
        </Text>
      </SafeAreaView>
    )
  }

  const day = routine.days[activeDayIdx]

  async function handleStart() {
    await hapticMedium()
    router.push('/sesion')
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      {/* Header */}
      <View className="bg-primary px-5 pb-5 pt-6">
        <Text className="text-xs font-semibold uppercase tracking-widest text-green-200">
          Tu rutina
        </Text>
        <Text className="mt-1 text-xl font-bold text-white">{routine.name}</Text>
        <Text className="mt-0.5 text-xs text-green-200">
          {routine.duration_weeks} sem. · {routine.days.length} días
        </Text>
      </View>

      {/* Tab días */}
      {routine.days.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="border-b border-border bg-surface"
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6 }}
        >
          {routine.days.map((d, i) => (
            <TouchableOpacity
              key={d.id}
              onPress={() => setActiveDayIdx(i)}
              className={`mr-1 rounded-lg px-4 py-2 ${i === activeDayIdx ? 'bg-primary-lighter' : ''}`}
            >
              <Text
                className={`text-sm font-semibold ${
                  i === activeDayIdx ? 'text-primary' : 'text-text-muted'
                }`}
              >
                {d.name || `Día ${i + 1}`}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Contenido */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {day?.sections.map((section) => (
          <View key={section.id} className="mb-6">
            <View className="mb-2 flex-row items-center gap-1.5">
              <Text className="text-base">{getSectionEmoji(section.name)}</Text>
              <Text className="text-xs font-bold uppercase tracking-wide text-text-body">
                {section.name}
              </Text>
            </View>

            <View className="gap-2">
              {section.exercises.map((ex) => (
                <View key={ex.id} className="rounded-xl border border-border bg-surface p-4">
                  <Text className="font-semibold text-text-title">{ex.name}</Text>
                  <Text className="mt-0.5 text-xs text-text-muted">
                    {formatSetsReps(ex)}
                    {ex.rest_seconds ? ` · ${ex.rest_seconds}s descanso` : ''}
                    {ex.rest_text && !ex.rest_seconds ? ` · ${ex.rest_text} descanso` : ''}
                  </Text>
                  {ex.notes ? (
                    <Text className="mt-1.5 text-xs leading-snug text-text-body">{ex.notes}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* CTA sticky */}
      <View className="absolute bottom-20 left-0 right-0 border-t border-border bg-surface px-4 py-3">
        <TouchableOpacity
          className="flex-row items-center justify-center gap-2 rounded-xl bg-primary"
          style={{ height: 52 }}
          onPress={() => void handleStart()}
          activeOpacity={0.85}
        >
          <Text className="text-sm font-bold text-white">Empezar entrenamiento</Text>
          <ArrowRight size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}
