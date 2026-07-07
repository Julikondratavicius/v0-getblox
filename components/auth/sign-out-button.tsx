'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IconLogout as LogOut } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

type Props = {
  redirectTo: '/admin/login' | '/entrenar/login' | '/admin' | '/'
  className?: string
  variant?: 'sidebar' | 'inline'
}

export function SignOutButton({ redirectTo, className, variant = 'inline' }: Props) {
  const router = useRouter()
  const [pending, setPending] = React.useState(false)

  async function onClick() {
    setPending(true)
    try {
      await fetch('/api/blox-auth/logout', { method: 'POST' })
      router.push(redirectTo)
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={cn(
          'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50',
          className,
        )}
      >
        <LogOut className="size-4 shrink-0 opacity-80" aria-hidden />
        {pending ? 'Saliendo…' : 'Cerrar sesión'}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className={cn('text-sm font-medium text-stone-600 underline-offset-4 hover:underline', className)}
    >
      {pending ? 'Saliendo…' : 'Cerrar sesión'}
    </button>
  )
}
