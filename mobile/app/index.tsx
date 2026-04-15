import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { supabase } from '@/lib/supabase'
import { useClientStore } from '@/lib/store'

export default function TokenEntryScreen() {
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const setClientToken = useClientStore((s) => s.setClientToken)

  async function handleConnect() {
    const t = token.trim()
    if (!t) { setError('Ingresá tu código de acceso'); return }

    setLoading(true)
    setError(null)

    const { data, error: dbError } = await supabase
      .from('clients')
      .select('id')
      .eq('client_token', t)
      .maybeSingle()

    setLoading(false)

    if (dbError || !data) {
      setError('Código inválido. Pedíle el link o código a tu entrenador.')
      return
    }

    setClientToken(t)
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-bg"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="flex-1 items-center justify-center px-6">
        {/* Logo / marca */}
        <View className="mb-10 items-center">
          <Text className="text-4xl font-bold text-primary">Blox</Text>
          <Text className="mt-1 text-base text-text-muted">Tu entrenamiento personalizado</Text>
        </View>

        {/* Card */}
        <View className="w-full rounded-2xl border border-border bg-surface p-6">
          <Text className="text-xl font-bold text-text-title">Conectá tu cuenta</Text>
          <Text className="mt-1 text-sm text-text-muted">
            Ingresá el código que te mandó tu entrenador
          </Text>

          <TextInput
            className="mt-5 h-12 rounded-xl border border-border bg-bg px-4 text-base text-text-title"
            placeholder="Tu código de acceso"
            placeholderTextColor="#8f8e8b"
            value={token}
            onChangeText={(v) => { setToken(v); setError(null) }}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleConnect}
          />

          {error && (
            <Text className="mt-2 text-sm text-red-500">{error}</Text>
          )}

          <TouchableOpacity
            className="mt-4 h-13 items-center justify-center rounded-xl bg-primary"
            style={{ height: 52 }}
            onPress={handleConnect}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-bold text-white">Entrar →</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text className="mt-8 text-center text-xs text-text-muted">
          ¿No tenés código? Pedíle a tu entrenador que te lo comparta desde Blox.
        </Text>
      </View>
    </KeyboardAvoidingView>
  )
}
