import { useEffect } from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated'

type Props = {
  width?: number | string
  height: number
  radius?: number
  style?: ViewStyle
}

export function Skeleton({ width = '100%', height, radius = 8, style }: Props) {
  const opacity = useSharedValue(1)

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.35, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    )
  }, [opacity])

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Animated.View
      style={[
        {
          width: width as number,
          height,
          borderRadius: radius,
          backgroundColor: '#e5e4e0',
        },
        animStyle,
        style,
      ]}
    />
  )
}
