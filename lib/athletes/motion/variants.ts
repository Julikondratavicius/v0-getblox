import { easing, dur } from './easing'

export const fadeUp = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: dur.slow, ease: easing.out } },
}

export const fadeIn = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: dur.base, ease: easing.out } },
}

export const staggerList = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.06 } },
}

export const staggerItem = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: dur.base, ease: easing.out } },
}

export const scaleIn = {
  hidden:  { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: dur.fast, ease: easing.snap } },
}
