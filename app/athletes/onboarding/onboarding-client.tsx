'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Check, X, Loader2, MapPin, User, LogOut } from 'lucide-react'

const DISCIPLINES = [
  { value: 'crossfit', label: 'CrossFit' },
  { value: 'hyrox', label: 'HYROX' },
  { value: 'weightlifting', label: 'Halterofilia' },
  { value: 'trail', label: 'Trail Running' },
  { value: 'triathlon', label: 'Triatlón' },
  { value: 'ocr', label: 'OCR' },
  { value: 'other', label: 'Otra' },
] as const

type Props = {
  athleteId: string | null
  defaultName: string
  avatarUrl: string | null
}

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/
const USERNAME_RESERVED = new Set([
  'admin', 'login', 'signup', 'dashboard', 'settings', 'onboarding',
  'api', 'auth', 'app', 'blox', 'athletes', 'null', 'undefined',
])

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30)
}

function createSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export function OnboardingClient({ athleteId, defaultName, avatarUrl }: Props) {
  const router = useRouter()
  const supabase = createSupabase()

  const [step, setStep] = useState(0)
  const [fullName, setFullName] = useState(defaultName)
  const [username, setUsername] = useState(() => slugify(defaultName))
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle')
  const [discipline, setDiscipline] = useState<string | null>(null)
  const [location, setLocation] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function handleSignOut() {
    setSigningOut(true)
    await supabase.auth.signOut()
    router.replace('/login')
  }

  const checkUsername = useCallback(async (value: string) => {
    if (!value || value.length < 3) {
      setUsernameStatus('invalid')
      return
    }
    if (!USERNAME_RE.test(value) || USERNAME_RESERVED.has(value)) {
      setUsernameStatus('invalid')
      return
    }

    setUsernameStatus('checking')
    const { data } = await supabase
      .from('athletes')
      .select('id')
      .eq('username', value)
      .maybeSingle()

    setUsernameStatus(data ? 'taken' : 'available')
  }, [supabase])

  function handleUsernameChange(raw: string) {
    const clean = raw.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30)
    setUsername(clean)
    setUsernameStatus('idle')

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => checkUsername(clean), 400)
  }

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [])

  async function handleSubmit() {
    if (usernameStatus !== 'available') return
    setSaving(true)
    setError(null)

    const payload = {
      username,
      full_name: fullName.trim() || null,
      discipline,
      location: location.trim() || null,
    }

    const { error: updateError } = athleteId
      ? await supabase.from('athletes').update(payload).eq('id', athleteId)
      : await supabase.from('athletes').insert(payload)

    if (updateError) {
      if (updateError.code === '23505') {
        setUsernameStatus('taken')
        setError('Ese username ya fue reclamado. Probá otro.')
      } else {
        setError('No se pudo guardar. Intentá de nuevo.')
      }
      setSaving(false)
      return
    }

    router.push('/dashboard')
  }

  const canAdvanceStep0 = fullName.trim().length >= 2
  const canAdvanceStep1 = usernameStatus === 'available'
  const canFinish = canAdvanceStep1

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      {/* Sign out */}
      <div className="fixed right-4 top-4 z-10">
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex items-center gap-1.5 rounded-[var(--radius-ath-sm)] px-3 py-1.5 text-[13px] transition-opacity hover:opacity-70 disabled:opacity-40"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          <LogOut className="size-3.5" />
          {signingOut ? 'Cerrando...' : 'Salir'}
        </button>
      </div>

      {/* Progress */}
      <div className="mb-10 flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-1 rounded-full transition-all duration-300"
            style={{
              width: i <= step ? 32 : 16,
              background: i <= step ? 'var(--color-ath-brand)' : 'var(--color-ath-surface-2)',
            }}
          />
        ))}
      </div>

      {/* Card */}
      <div
        className="w-full max-w-[420px] rounded-[var(--radius-ath-xl)] border p-8"
        style={{
          background: 'var(--color-ath-surface)',
          borderColor: 'var(--color-ath-border)',
        }}
      >
        {/* Step 0: Nombre */}
        {step === 0 && (
          <div>
            <div className="mb-6 flex items-center gap-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="size-14 rounded-full object-cover"
                  style={{ border: '2px solid var(--color-ath-brand)' }}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  className="flex size-14 items-center justify-center rounded-full"
                  style={{ background: 'var(--color-ath-brand-soft)' }}
                >
                  <User className="size-6" style={{ color: 'var(--color-ath-brand-light)' }} />
                </div>
              )}
              <div>
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.10em]"
                  style={{ color: 'var(--color-ath-text-3)' }}
                >
                  Paso 1 de 3
                </p>
                <h1 className="text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
                  ¿Cómo te llamás?
                </h1>
              </div>
            </div>

            <input
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                if (!username || username === slugify(defaultName)) {
                  handleUsernameChange(slugify(e.target.value))
                }
              }}
              placeholder="Tu nombre completo"
              autoFocus
              className="mb-6 h-12 w-full rounded-[var(--radius-ath-md)] border px-4 text-[15px] font-medium outline-none transition-colors placeholder:font-normal"
              style={{
                background: 'var(--color-ath-surface-2)',
                borderColor: 'var(--color-ath-border)',
                color: 'var(--color-ath-text)',
              }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
            />

            <button
              onClick={() => setStep(1)}
              disabled={!canAdvanceStep0}
              className="h-12 w-full rounded-[10px] text-[15px] font-semibold transition-all disabled:opacity-40"
              style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
            >
              Siguiente
            </button>
          </div>
        )}

        {/* Step 1: Username */}
        {step === 1 && (
          <div>
            <button
              onClick={() => setStep(0)}
              className="mb-4 text-[13px] transition-opacity hover:opacity-70"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              ← Volver
            </button>
            <p
              className="mb-1 text-[11px] font-semibold uppercase tracking-[0.10em]"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              Paso 2 de 3
            </p>
            <h1 className="mb-2 text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              Reclamá tu URL
            </h1>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Esta va a ser tu dirección permanente. Elegila bien.
            </p>

            {/* URL preview input */}
            <div
              className="mb-4 flex items-center gap-0 overflow-hidden rounded-[var(--radius-ath-md)] border"
              style={{
                background: 'var(--color-ath-surface-2)',
                borderColor: usernameStatus === 'available'
                  ? 'var(--color-ath-positive)'
                  : usernameStatus === 'taken' || usernameStatus === 'invalid'
                    ? 'var(--color-ath-danger)'
                    : 'var(--color-ath-border)',
              }}
            >
              <span
                className="flex h-12 shrink-0 items-center px-3 text-[13px] font-medium"
                style={{
                  background: 'var(--color-ath-surface-3)',
                  color: 'var(--color-ath-text-3)',
                  borderRight: '1px solid var(--color-ath-border)',
                }}
              >
                athletes.getblox.io/
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="tu-username"
                autoFocus
                className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] font-medium outline-none"
                style={{ color: 'var(--color-ath-text)' }}
              />
              <div className="flex size-12 shrink-0 items-center justify-center">
                {usernameStatus === 'checking' && (
                  <Loader2 className="size-4 animate-spin" style={{ color: 'var(--color-ath-text-3)' }} />
                )}
                {usernameStatus === 'available' && (
                  <Check className="size-4" style={{ color: 'var(--color-ath-positive)' }} />
                )}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                  <X className="size-4" style={{ color: 'var(--color-ath-danger)' }} />
                )}
              </div>
            </div>

            {/* Status text */}
            <p className="mb-6 text-[12px]" style={{
              color: usernameStatus === 'available'
                ? 'var(--color-ath-positive)'
                : usernameStatus === 'taken' || usernameStatus === 'invalid'
                  ? 'var(--color-ath-danger)'
                  : 'var(--color-ath-text-3)',
            }}>
              {usernameStatus === 'available' && '¡Disponible! Es tuya.'}
              {usernameStatus === 'taken' && 'Ya fue reclamada. Probá otra.'}
              {usernameStatus === 'invalid' && 'Mínimo 3 caracteres. Solo letras, números, puntos y guiones.'}
              {usernameStatus === 'checking' && 'Verificando disponibilidad...'}
              {usernameStatus === 'idle' && 'Solo letras minúsculas, números, puntos y guiones.'}
            </p>

            <button
              onClick={() => setStep(2)}
              disabled={!canAdvanceStep1}
              className="h-12 w-full rounded-[10px] text-[15px] font-semibold transition-all disabled:opacity-40"
              style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
            >
              Siguiente
            </button>
          </div>
        )}

        {/* Step 2: Disciplina + Ubicación */}
        {step === 2 && (
          <div>
            <button
              onClick={() => setStep(1)}
              className="mb-4 text-[13px] transition-opacity hover:opacity-70"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              ← Volver
            </button>
            <p
              className="mb-1 text-[11px] font-semibold uppercase tracking-[0.10em]"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              Paso 3 de 3
            </p>
            <h1 className="mb-2 text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              ¿Qué entrenás?
            </h1>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Elegí tu disciplina principal. Después podés agregar más.
            </p>

            {/* Discipline pills */}
            <div className="mb-6 flex flex-wrap gap-2">
              {DISCIPLINES.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setDiscipline(discipline === d.value ? null : d.value)}
                  className="rounded-full border px-4 py-2 text-[13px] font-medium transition-all"
                  style={{
                    background: discipline === d.value ? 'var(--color-ath-brand-soft)' : 'transparent',
                    borderColor: discipline === d.value ? 'var(--color-ath-border-strong)' : 'var(--color-ath-border)',
                    color: discipline === d.value ? 'var(--color-ath-brand-light)' : 'var(--color-ath-text-2)',
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Location */}
            <div className="mb-6">
              <label
                className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.10em]"
                style={{ color: 'var(--color-ath-text-3)' }}
              >
                <MapPin className="size-3" />
                Ciudad (opcional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Buenos Aires, AR"
                className="h-12 w-full rounded-[var(--radius-ath-md)] border px-4 text-[15px] outline-none transition-colors placeholder:font-normal"
                style={{
                  background: 'var(--color-ath-surface-2)',
                  borderColor: 'var(--color-ath-border)',
                  color: 'var(--color-ath-text)',
                }}
                onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
              />
            </div>

            {error && (
              <p
                className="mb-4 rounded-[var(--radius-ath-sm)] p-3 text-[13px]"
                style={{ background: 'rgba(221,92,79,0.1)', color: 'var(--color-ath-danger)' }}
              >
                {error}
              </p>
            )}

            {/* URL preview */}
            <div
              className="mb-6 rounded-[var(--radius-ath-md)] border p-4"
              style={{
                background: 'var(--color-ath-brand-soft)',
                borderColor: 'var(--color-ath-border)',
              }}
            >
              <p className="text-[12px] font-medium" style={{ color: 'var(--color-ath-text-3)' }}>
                Tu perfil va a estar en:
              </p>
              <p className="mt-1 text-[15px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
                athletes.getblox.io/{username}
              </p>
            </div>

            <button
              onClick={handleSubmit}
              disabled={!canFinish || saving}
              className="flex h-12 w-full items-center justify-center rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
              style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                'Reclamar mi URL — Gratis'
              )}
            </button>
          </div>
        )}
      </div>

      <p className="mt-8 text-[12px]" style={{ color: 'var(--color-ath-text-muted)' }}>
        © 2026 Blox · Hecho en LATAM
      </p>
    </div>
  )
}
