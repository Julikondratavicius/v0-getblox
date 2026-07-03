'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

type Tag = 'div' | 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'ul' | 'li'

const MOTION = {
  div: motion.div,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  p: motion.p,
  span: motion.span,
  ul: motion.ul,
  li: motion.li,
} as const

const PLAIN = {
  div: 'div',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  p: 'p',
  span: 'span',
  ul: 'ul',
  li: 'li',
} as const

/**
 * Scroll-reveal suave (fade + slide-up) reutilizable. Respeta
 * prefers-reduced-motion. `delay` para escalonar hijos.
 */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  as = 'div',
  className,
}: {
  children: ReactNode
  delay?: number
  y?: number
  as?: Tag
  className?: string
}) {
  const reduce = useReducedMotion()

  if (reduce) {
    const Tag = PLAIN[as]
    return <Tag className={className}>{children}</Tag>
  }

  const MotionTag = MOTION[as]
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionTag>
  )
}
