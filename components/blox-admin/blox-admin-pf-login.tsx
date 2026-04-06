'use client'

import * as React from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { isFirebaseClientUnavailableError, loginTrainer } from '@/lib/firebase'
import './blox-admin-pf-login.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function safeNextPath(raw: string | null): string | null {
  if (
    !raw ||
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw === '/blox/admin' ||
    raw.startsWith('/blox/admin/login')
  ) {
    return null
  }
  if (!raw.startsWith('/blox/admin')) return null
  return raw
}

export function BloxAdminPfLogin() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready } = useFirebaseAuth()

  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [emailError, setEmailError] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  const emailRef = React.useRef<HTMLInputElement>(null)
  const passwordRef = React.useRef<HTMLInputElement>(null)

  const afterAuth = React.useCallback(() => {
    const next = safeNextPath(searchParams.get('next'))
    router.replace(next ?? '/blox/admin/clientes')
    router.refresh()
  }, [router, searchParams])

  React.useEffect(() => {
    if (!ready || !user) return
    void afterAuth()
  }, [ready, user, afterAuth])

  function clearFieldErrors() {
    setEmailError(false)
    setPasswordError(false)
  }

  function onEmailChange(v: string) {
    setEmail(v)
    setEmailError(false)
    setSubmitError(null)
  }

  function onPasswordChange(v: string) {
    setPassword(v)
    setPasswordError(false)
    setSubmitError(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError(null)

    const em = email.trim()
    const pw = password

    if (!em) {
      setEmailError(true)
      setPasswordError(!pw)
      emailRef.current?.focus()
      return
    }
    if (!pw) {
      setPasswordError(true)
      passwordRef.current?.focus()
      return
    }
    if (!EMAIL_RE.test(em)) {
      setEmailError(true)
      emailRef.current?.focus()
      return
    }

    clearFieldErrors()
    setPending(true)
    try {
      await loginTrainer(em, pw)
    } catch (err) {
      if (isFirebaseClientUnavailableError(err)) {
        console.error(err)
        return
      }
      setSubmitError('Email o contraseña incorrectos')
    } finally {
      setPending(false)
    }
  }

  if (!ready) {
    return (
      <div className="blox-pf-login-loading-shell" aria-busy="true">
        <div className="blox-pf-login-loading-card" />
      </div>
    )
  }

  if (user) {
    return (
      <div className="blox-pf-login-loading-shell">
        <p className="text-[15px] text-[#8f8e8b]" style={{ fontFamily: "'Satoshi', sans-serif" }}>
          Redirigiendo…
        </p>
      </div>
    )
  }

  return (
    <div className="blox-pf-login-page">
      <div className="blox-pf-login-card">
        <div className="blox-pf-login-logo">
          <Image
            src="/logo-blox.svg"
            alt="Blox"
            width={120}
            height={56}
            className="h-auto max-w-full object-contain"
            priority
          />
        </div>
        <h1 className="blox-pf-login-title">¡Te damos la bienvenida! 👋</h1>

        <form className="blox-pf-login-form" onSubmit={(e) => void onSubmit(e)} noValidate>
          <div className="blox-pf-login-input-wrapper">
            <input
              ref={emailRef}
              id="blox-pf-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`blox-pf-login-input${emailError ? ' blox-pf-login-input--error' : ''}`}
              placeholder="Escribí tu email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
            />
          </div>
          <div className="blox-pf-login-input-wrapper">
            <input
              ref={passwordRef}
              id="blox-pf-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`blox-pf-login-input blox-pf-login-input--password${
                passwordError ? ' blox-pf-login-input--error' : ''
              }`}
              placeholder="Escribí tu contraseña"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
            />
            <button
              type="button"
              className="blox-pf-login-eye-toggle"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? <EyeOff size={20} strokeWidth={1.75} /> : <Eye size={20} strokeWidth={1.75} />}
            </button>
          </div>

          <button type="button" className="blox-pf-login-forgot" tabIndex={0}>
            ¿Olvidaste tu contraseña?
          </button>

          <button type="submit" className="blox-pf-login-submit" disabled={pending}>
            {pending ? (
              <>
                <span className="blox-pf-login-spinner" aria-hidden />
                Ingresando…
              </>
            ) : (
              'Ingresar'
            )}
          </button>

          {submitError ? (
            <p className="blox-pf-login-error" role="alert">
              {submitError}
            </p>
          ) : null}
        </form>
      </div>
    </div>
  )
}
