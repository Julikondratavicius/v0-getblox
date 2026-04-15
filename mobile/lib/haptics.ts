import * as Haptics from 'expo-haptics'

/** Toque suave: marcar set, check de ejercicio. */
export async function hapticLight() {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
}

/** Toque medio: completar ejercicio, navegar a sesión. */
export async function hapticMedium() {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
}

/** Notificación de éxito: guardar sesión, milestone. */
export async function hapticSuccess() {
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
}
