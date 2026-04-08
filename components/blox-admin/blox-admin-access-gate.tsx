'use client'

import * as React from 'react'
import { BloxLogoLink } from '@/components/blox-logo-link'

export const BLOX_ADMIN_AUTH_STORAGE_KEY = 'blox_admin_auth'
const ACCESS_CODE = 'blox2026'

export function BloxAdminAccessGate({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = React.useState(false)
  const [unlocked, setUnlocked] = React.useState(false)
  const [code, setCode] = React.useState('')
  const [error, setError] = React.useState(false)

  React.useEffect(() => {
    try {
      setUnlocked(sessionStorage.getItem(BLOX_ADMIN_AUTH_STORAGE_KEY) === 'true')
    } catch {
      setUnlocked(false)
    }
    setHydrated(true)
  }, [])

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(false)
    if (code === ACCESS_CODE) {
      try {
        sessionStorage.setItem(BLOX_ADMIN_AUTH_STORAGE_KEY, 'true')
      } catch {
        /* ignore */
      }
      setUnlocked(true)
      return
    }
    setError(true)
  }

  if (!hydrated) {
    return (
      <div
        className="blox-admin flex min-h-screen items-center justify-center bg-[#fafaf8] font-[family-name:var(--font)]"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      />
    )
  }

  if (!unlocked) {
    return (
      <div
        className="blox-admin flex min-h-screen items-center justify-center bg-[#fafaf8] px-4"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <form
          onSubmit={onSubmit}
          className="w-full max-w-[400px] rounded-xl border border-[#edece7] bg-white p-8"
        >
          <div className="mb-6 flex justify-center">
            <BloxLogoLink href="/" widthPx={120} className="justify-center" />
          </div>
          <p className="mb-4 text-center text-[15px] font-medium text-[#302f2b]">
            Ingresá tu código de acceso
          </p>
          <input
            type="password"
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              setError(false)
            }}
            placeholder="Código de acceso"
            className="blox-input mb-2 w-full rounded-[12px] border border-[#edece7] px-3 py-3 text-[15px] text-[#302f2b] outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/15"
            autoComplete="off"
          />
          {error ? (
            <p className="mb-4 text-sm text-red-600" role="alert">
              Código incorrecto
            </p>
          ) : (
            <div className="mb-4 h-5" aria-hidden />
          )}
          <button
            type="submit"
            className="w-full rounded-[12px] bg-[#2a6b4a] py-3 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Ingresar
          </button>
        </form>
      </div>
    )
  }

  return <>{children}</>
}
