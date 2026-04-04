'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Area = 'admin' | 'entrenar'

type Props = {
  area: Area
  title: string
  description: string
}

export function BloxLoginForm({ area, title, description }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      const res = await fetch('/api/blox-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area: area === 'admin' ? 'admin' : 'entrenar',
          password,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'No se pudo iniciar sesión')
        return
      }
      const next = searchParams.get('next')
      const fallback = area === 'admin' ? '/admin' : '/entrenar'
      const safeNext =
        next &&
        next.startsWith('/') &&
        !next.startsWith('//') &&
        (area === 'admin' ? next.startsWith('/admin') : next.startsWith('/entrenar'))
          ? next
          : null
      router.push(safeNext ?? fallback)
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="blox-password">Contraseña de acceso</Label>
        <Input
          id="blox-password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="h-11"
        />
      </div>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
