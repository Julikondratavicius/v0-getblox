import { useEffect } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import { ArrowRight, Clock, Dumbbell } from 'lucide-react-native'
import { hapticMedium } from '@/lib/haptics'
import type { RoutineWithDays } from '@/lib/supabase'

type Props = {
  routine: RoutineWithDays
  /** Progreso actual si ya arrancó la sesión (0–1) */
  progress?: number
  onStart: () => void
}

function ProgressBar({ pct }: { pct: number }) {
  const width = useSharedValue(0)
  useEffect(() => {
    width.value = withTiming(pct * 100, { duration: 500 })
  }, [pct, width])
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` as `${number}%` }))

  return (
    <View className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-white/30">
      <Animated.View className="h-full rounded-full bg-white" style={style} />
    </View>
  )
}

export function HeroCard({ routine, progress = 0, onStart }: Props) {
  // Estimación: ~5 min por ejercicio
  const totalEx = routine.days.reduce(
    (n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0),
    0,
  )
  const estimatedMin = Math.max(15, Math.round(totalEx * 5))

  async function handleStart() {
    await hapticMedium()
    onStart()
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(350).delay(80)}
      className="mb-5 overflow-hidden rounded-2xl"
    >
      {/* Header verde */}
      <View className="bg-primary px-5 pb-4 pt-5">
        <Text className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-green-200">
          Tu sesión de hoy
        </Text>

        {/* Nombre workout */}
        <Text
          className="text-[24px] font-bold text-white"
          style={{ fontFamily: 'System', letterSpacing: -0.3 }}
          numberOfLines={2}
        >
          {routine.name}
        </Text>

        {/* Meta info */}
        <View className="mt-2 flex-row items-center gap-3">
          <View className="flex-row items-center gap-1">
            <Clock size={13} color="rgba(255,255,255,0.7)" />
            <Text className="text-[13px] text-white/70">~{estimatedMin} min</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Dumbbell size={13} color="rgba(255,255,255,0.7)" />
            <Text className="text-[13px] text-white/70">
              {totalEx} ejercicio{totalEx !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        {/* Barra de progreso (solo si ya empezó) */}
        {progress > 0 && (
          <View className="mt-4">
            <ProgressBar pct={progress} />
            <Text className="text-xs text-white/70">
              {Math.round(progress * 100)}% completado
            </Text>
          </View>
        )}
      </View>

      {/* CTA */}
      <View className="bg-[#1f5237] px-5 py-4">
        <TouchableOpacity
          className="h-12 w-full flex-row items-center justify-center gap-2 rounded-xl bg-primary-light"
          onPress={handleStart}
          activeOpacity={0.85}
        >
          <Text className="text-[16px] font-bold text-white">
            {progress > 0 ? 'Continuar sesión' : 'Empezar sesión'}
          </Text>
          <ArrowRight size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  )
}
