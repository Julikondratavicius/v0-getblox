import '../global.css'
import { useEffect } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useClientStore } from '@/lib/store'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})

function AuthGuard() {
  const token = useClientStore((s) => s.clientToken)
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    const inTabs = segments[0] === '(tabs)'
    // Permitir la ruta de deep link /c/[token] sin redirección
    const inDeepLink = segments[0] === 'c'
    if (!token && inTabs) {
      router.replace('/')
    } else if (token && !inTabs && segments[0] !== 'sesion' && !inDeepLink) {
      router.replace('/(tabs)/home')
    }
  }, [token, segments, router])

  return null
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthGuard />
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="c/[token]" />
          <Stack.Screen
            name="sesion"
            options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
        </Stack>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
