'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { HQ_COOKIE, HQ_COOKIE_OPTIONS, issueToken, passwordMatches } from '@/lib/hq/auth'

export type LoginState = { error: string | null }

export async function hqLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get('password') ?? '')
  if (!passwordMatches(password)) {
    // Sin pistas sobre por qué falló.
    return { error: 'Contraseña incorrecta.' }
  }

  const store = await cookies()
  store.set(HQ_COOKIE, await issueToken(), HQ_COOKIE_OPTIONS)
  redirect('/hq')
}

export async function hqLogout(): Promise<void> {
  const store = await cookies()
  store.delete({ name: HQ_COOKIE, path: HQ_COOKIE_OPTIONS.path })
  redirect('/hq')
}
