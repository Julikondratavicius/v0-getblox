'use client'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

type Props = {
  message: string
  className?: string
}

/** Aviso suave para errores de auth (tono “wellness”, sin códigos técnicos). */
export function AuthWellnessAlert({ message, className }: Props) {
  return (
    <Alert
      className={cn(
        'border-amber-200/90 bg-amber-50/85 text-amber-950 shadow-none [&_[data-slot=alert-description]]:text-amber-900/85',
        className,
      )}
    >
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}
