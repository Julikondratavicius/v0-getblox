import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useClientAppData, computeStreakInfo } from '@/lib/api'
import { useClientStore } from '@/lib/store'
import { checkMilestones } from '@/lib/milestones'
import { GreetingHeader } from '@/components/home/GreetingHeader'
import { HeroCard } from '@/components/home/HeroCard'
import { StreakSection } from '@/components/home/StreakSection'
import { HomeSkeleton } from '@/components/home/HomeSkeleton'
import { MilestoneModal } from '@/components/MilestoneModal'
import type { Milestone } from '@/lib/milestones'

export default function HomeScreen() {
  const router = useRouter()
  const token = useClientStore((s) => s.clientToken)
  const clearToken = useClientStore((s) => s.clearClientToken)
  const { data, isLoading, isError, refetch, isRefetching } = useClientAppData(token)
  const [milestone, setMilestone] = useState<Milestone | null>(null)
  const milestoneChecked = useRef(false)

  const sessions = data?.sessions ?? []
  const streakInfo = computeStreakInfo(sessions, data?.client.training_days_per_week ?? null)

  // Chequear milestones una vez por carga exitosa de datos
  useEffect(() => {
    if (!data || milestoneChecked.current) return
    milestoneChecked.current = true
    void checkMilestones({
      totalSessions: sessions.length,
      streakWeeks: streakInfo.streakWeeks,
    }).then((m) => {
      if (m) setMilestone(m)
    })
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleRefresh = useCallback(() => {
    milestoneChecked.current = false
    void refetch()
  }, [refetch])

  const handleStart = useCallback(() => {
    router.push('/sesion')
  }, [router])

  // Skeleton mientras carga
  if (isLoading) {
    return <HomeSkeleton />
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

  const { client, routine } = data

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            tintColor="#2a6b4a"
          />
        }
      >
        {/* Saludo */}
        <GreetingHeader name={client.name} />

        {/* Hero card — lo más importante, visible sin scroll */}
        {routine ? (
          <HeroCard routine={routine} onStart={handleStart} />
        ) : (
          <View className="mb-5 items-center rounded-2xl border border-border bg-surface px-5 py-10">
            <Text className="text-base font-semibold text-text-title">Sin rutina asignada</Text>
            <Text className="mt-1 text-center text-sm text-text-muted">
              Tu entrenador todavía no te asignó una rutina.
            </Text>
          </View>
        )}

        {/* Racha + heatmap semanal */}
        <StreakSection streakInfo={streakInfo} />
      </ScrollView>

      {/* Modal de milestone */}
      <MilestoneModal milestone={milestone} onClose={() => setMilestone(null)} />
    </SafeAreaView>
  )
}
