import { View } from 'react-native'
import { Skeleton } from '@/components/ui/Skeleton'

/** Skeleton del mismo tamaño que el contenido real de HomeScreen. */
export function HomeSkeleton() {
  return (
    <View className="flex-1 bg-bg px-4 pt-6">
      {/* Greeting */}
      <Skeleton width="40%" height={14} radius={6} style={{ marginBottom: 6 }} />
      <Skeleton width="60%" height={28} radius={8} style={{ marginBottom: 28 }} />

      {/* Hero card */}
      <View
        className="mb-5 overflow-hidden rounded-2xl border border-border"
        style={{ minHeight: 200 }}
      >
        {/* Header del card */}
        <View className="bg-[#e5e4e0] px-5 py-4">
          <Skeleton width="30%" height={10} radius={4} style={{ marginBottom: 8 }} />
          <Skeleton width="70%" height={22} radius={6} style={{ marginBottom: 6 }} />
          <Skeleton width="50%" height={12} radius={4} />
        </View>
        {/* Body */}
        <View className="px-5 py-4">
          <Skeleton height={8} radius={4} style={{ marginBottom: 16 }} />
          <Skeleton height={48} radius={12} />
        </View>
      </View>

      {/* Streak */}
      <View className="flex-row items-center gap-2 mb-4">
        <Skeleton width={24} height={24} radius={12} />
        <Skeleton width={80} height={20} radius={6} />
      </View>

      {/* Heatmap */}
      <View className="flex-row gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} width={36} height={36} radius={18} />
        ))}
      </View>
    </View>
  )
}
