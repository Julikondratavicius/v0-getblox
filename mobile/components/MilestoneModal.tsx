import { useEffect, useRef } from 'react'
import { Modal, Text, TouchableOpacity, View } from 'react-native'
import LottieView from 'lottie-react-native'
import { hapticSuccess } from '@/lib/haptics'
import type { Milestone } from '@/lib/milestones'

type Props = {
  milestone: Milestone | null
  onClose: () => void
}

export function MilestoneModal({ milestone, onClose }: Props) {
  const lottieRef = useRef<LottieView>(null)

  useEffect(() => {
    if (milestone) {
      void hapticSuccess()
      setTimeout(() => lottieRef.current?.play(), 100)
    }
  }, [milestone])

  return (
    <Modal
      visible={!!milestone}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
      >
        <View className="mx-6 items-center rounded-3xl bg-surface p-8">
          {/* Lottie */}
          <LottieView
            ref={lottieRef}
            source={require('../assets/lottie/celebration.json')}
            style={{ width: 160, height: 160 }}
            loop={false}
            autoPlay={false}
          />

          {/* Emoji + texto */}
          <Text className="mt-2 text-5xl">{milestone?.emoji}</Text>
          <Text className="mt-3 text-center text-xl font-bold text-text-title">
            {milestone?.title}
          </Text>
          <Text className="mt-2 text-center text-sm leading-5 text-text-muted">
            {milestone?.subtitle}
          </Text>

          {/* CTA */}
          <TouchableOpacity
            className="mt-6 h-12 w-full items-center justify-center rounded-xl bg-primary"
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text className="text-sm font-bold text-white">¡Gracias! 💪</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
