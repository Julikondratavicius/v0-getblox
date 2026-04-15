/**
 * Deep link handler: blox://c/TOKEN
 * Cuando el PT comparte el link y el alumno lo abre con la app instalada,
 * este screen toma el token, lo guarda en el store y redirige al Home.
 */
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useClientStore } from '@/lib/store'

export default function DeepLinkScreen() {
  const { token } = useLocalSearchParams<{ token: string }>()
  const setClientToken = useClientStore((s) => s.setClientToken)
  const router = useRouter()

  useEffect(() => {
    if (!token) {
      router.replace('/')
      return
    }
    setClientToken(token)
    // Pequeño delay para que el store persista antes de navegar
    const t = setTimeout(() => {
      router.replace('/(tabs)/home')
    }, 80)
    return () => clearTimeout(t)
  }, [token, setClientToken, router])

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafaf8' }}>
      <ActivityIndicator size="large" color="#2a6b4a" />
    </View>
  )
}
