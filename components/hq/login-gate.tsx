'use client'

import { useActionState } from 'react'
import { hqLogin, type LoginState } from '@/app/hq/actions'

const initial: LoginState = { error: null }

export function LoginGate() {
  const [state, action, pending] = useActionState(hqLogin, initial)

  return (
    <div className="hq-login">
      <form action={action}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>HQ</div>
          <p className="hq-sub" style={{ marginTop: 6 }}>
            Sala de control de métricas. Acceso restringido.
          </p>
        </div>
        <input
          className="hq-input"
          type="password"
          name="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          autoFocus
          required
        />
        {state.error && <p className="hq-error">{state.error}</p>}
        <button className="hq-button" type="submit" disabled={pending}>
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
