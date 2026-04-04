'use client'

import { useReducedMotion } from 'framer-motion'
import { useSyncExternalStore } from 'react'

function subscribeMobile(cb: () => void) {
  const mq = window.matchMedia('(max-width: 767px)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

function getMobileSnapshot() {
  return window.matchMedia('(max-width: 767px)').matches
}

function getServerMobileSnapshot() {
  return false
}

/**
 * Respects prefers-reduced-motion and slightly softens motion on small viewports.
 */
export function useSafeAnimation() {
  const shouldReduce = useReducedMotion() ?? false
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerMobileSnapshot
  )

  const yIn = (n: number) => (shouldReduce ? 0 : isMobile ? Math.min(n, Math.round(n / 2)) : n)
  const duration = (base: number) =>
    shouldReduce ? 0 : isMobile ? Math.max(0.2, base - 0.1) : base

  return {
    shouldReduce,
    isMobile,
    yIn,
    duration,
  }
}
