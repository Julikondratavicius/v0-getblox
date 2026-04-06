'use client'

import * as React from 'react'
import Script from 'next/script'

type Props = {
  onCredential: (credential: string) => void
  disabled?: boolean
}

export function BloxAdminGoogleButton({ onCredential, disabled }: Props) {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const [scriptReady, setScriptReady] = React.useState(false)
  const initOnce = React.useRef(false)

  const onCredentialRef = React.useRef(onCredential)
  onCredentialRef.current = onCredential

  React.useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
    const el = hostRef.current
    if (!scriptReady || !clientId || !el || typeof window === 'undefined') return
    const g = window.google
    if (!g) return

    if (!initOnce.current) {
      g.accounts.id.initialize({
        client_id: clientId,
        callback: (res: { credential: string }) => onCredentialRef.current(res.credential),
      })
      initOnce.current = true
    }

    el.innerHTML = ''
    g.accounts.id.renderButton(el, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      width: 340,
    })

    return () => {
      el.innerHTML = ''
    }
  }, [scriptReady])

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
  if (!clientId) return null

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
      />
      <div
        className={`flex min-h-[44px] justify-center ${disabled ? 'pointer-events-none opacity-50' : ''}`}
        ref={hostRef}
      />
    </>
  )
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string
            callback: (res: { credential: string }) => void
          }) => void
          renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void
        }
      }
    }
  }
}
