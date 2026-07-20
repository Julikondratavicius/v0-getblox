import Animated, { FadeInDown } from 'react-native-reanimated'
import { Text, View } from 'react-native'
import type { StreakInfo } from '@/lib/api'

const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

type Props = { streakInfo: StreakInfo }

export function StreakSection({ streakInfo }: Props) {
  const { streakWeeks, goal, weekSessions, weekDone, weekHeatmap } = streakInfo

  return (
    <Animated.View
      entering={FadeInDown.duration(350).delay(180)}
      className="rounded-2xl border border-border bg-surface px-5 py-4"
    >
      {/* Racha semanal */}
      <View className="mb-1 flex-row items-center gap-2">
        <Text className="text-xl">🔥</Text>
        <View className="flex-1">
          <Text className="text-[22px] font-bold leading-tight text-text-title">
            {streakWeeks} {streakWeeks === 1 ? 'semana' : 'semanas'}
          </Text>
          <Text className="text-xs text-text-muted">
            {streakWeeks > 0 ? 'racha activa' : 'tu racha arranca esta semana'}
          </Text>
        </View>
        {goal !== null && (
          <View className="items-end">
            <Text className="text-lg font-bold text-text-title">
              {weekSessions}/{goal}
            </Text>
            <Text className="text-[10px] text-text-muted">esta semana</Text>
          </View>
        )}
      </View>

      {/* Mensaje de la semana */}
      {goal !== null && (
        <Text className="mb-4 text-xs text-text-muted">
          {weekDone
            ? 'Semana cumplida. Bien ahí.'
            : `Cumplí tus ${goal} días para ${streakWeeks > 0 ? 'extender la racha' : 'encenderla'}.`}
        </Text>
      )}

      {/* Heatmap de la semana actual (lunes a domingo) */}
      <View className="flex-row justify-between">
        {weekHeatmap.map((trained, i) => (
          <View key={i} className="items-center gap-1">
            <View
              className="h-9 w-9 items-center justify-center rounded-full"
              style={{
                backgroundColor: trained ? '#2a6b4a' : '#edece7',
              }}
            >
              {trained && <Text className="text-base">✓</Text>}
            </View>
            <Text
              className="text-[10px] font-semibold"
              style={{ color: trained ? '#2a6b4a' : '#8f8e8b' }}
            >
              {DAY_LABELS[i]}
            </Text>
          </View>
        ))}
      </View>
    </Animated.View>
  )
}
