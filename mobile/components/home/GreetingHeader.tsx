import Animated, { FadeIn } from 'react-native-reanimated'
import { Text } from 'react-native'
import { getGreeting } from '@/lib/time'

type Props = { name: string }

export function GreetingHeader({ name }: Props) {
  const firstName = name.split(' ')[0]
  const greeting = getGreeting()

  return (
    <Animated.View entering={FadeIn.duration(300)} className="mb-6">
      <Text className="text-sm text-text-muted">{greeting},</Text>
      <Text className="mt-0.5 text-[26px] font-bold leading-tight text-text-title">
        {firstName} 👋
      </Text>
    </Animated.View>
  )
}
