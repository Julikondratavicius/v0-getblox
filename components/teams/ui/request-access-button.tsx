'use client'

import type { ReactNode } from 'react'
import { BloxButton } from './blox-button'
import { useRequestAccess } from '../request-access'

/** CTA "Pedir acceso" reutilizable: abre el modal compartido del provider. */
export function RequestAccessButton({
  children = 'Pedir acceso',
  variant = 'primary',
  size = 'md',
  className,
}: {
  children?: ReactNode
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'lg'
  className?: string
}) {
  const { open } = useRequestAccess()
  return (
    <BloxButton variant={variant} size={size} className={className} onClick={open}>
      {children}
    </BloxButton>
  )
}
