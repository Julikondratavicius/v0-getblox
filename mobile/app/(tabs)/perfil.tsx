import { Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, { FadeIn } from 'react-native-reanimated'
import { LogOut, UserRound } from 'lucide-react-native'
import { useClientAppData } from '@/lib/api'
import { useClientStore } from '@/lib/store'
import { hapticMedium } from '@/lib/haptics'

export default function PerfilScreen() {
  const token = useClientStore((s) => s.clientToken)
  const clearToken = useClientStore((s) => s.clearClientToken)
  const { data } = useClientAppData(token)

  const client = data?.client
  const firstName = client?.name.split(' ')[0] ?? ''

  async function handleLogout() {
    await hapticMedium()
    clearToken()
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <Animated.View
        entering={FadeIn.duration(300)}
        className="flex-1 px-4 pt-8"
      >
        {/* Avatar + nombre */}
        <View className="mb-8 items-center">
          <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-primary">
            <UserRound size={36} color="#fff" />
          </View>
          {client && (
            <>
              <Text className="text-xl font-bold text-text-title">{client.name}</Text>
              {client.email && (
                <Text className="mt-1 text-sm text-text-muted">{client.email}</Text>
              )}
            </>
          )}
        </View>

        {/* Info */}
        {client && (
          <View className="mb-6 rounded-2xl border border-border bg-surface">
            {client.whatsapp ? (
              <View className="flex-row items-center justify-between border-b border-border px-5 py-4">
                <Text className="text-sm text-text-muted">WhatsApp</Text>
                <Text className="text-sm font-semibold text-text-title">{client.whatsapp}</Text>
              </View>
            ) : null}
            <View className="flex-row items-center justify-between px-5 py-4">
              <Text className="text-sm text-text-muted">Código de acceso</Text>
              <Text className="text-xs font-semibold text-text-muted" numberOfLines={1}>
                {token?.slice(0, 8)}…
              </Text>
            </View>
          </View>
        )}

        {/* Logout */}
        <TouchableOpacity
          className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface py-4"
          onPress={() => void handleLogout()}
          activeOpacity={0.8}
        >
          <LogOut size={18} color="#e04a6b" />
          <Text className="text-sm font-semibold" style={{ color: '#e04a6b' }}>
            Cerrar sesión
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  )
}
