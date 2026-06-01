'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Check, X, Loader2, MapPin, User, LogOut, ChevronDown } from 'lucide-react'
import { SignOutDrawer } from '../components/sign-out-drawer'

const TOTAL_STEPS = 4

const DISCIPLINES = [
  { value: 'crossfit', label: 'CrossFit' },
  { value: 'hyrox', label: 'HYROX' },
  { value: 'weightlifting', label: 'Halterofilia' },
  { value: 'trail', label: 'Trail Running' },
  { value: 'triathlon', label: 'Triatlón' },
  { value: 'ocr', label: 'OCR' },
  { value: 'other', label: 'Otra' },
] as const

type Movement = {
  id: string
  slug: string
  name: string
  category: string
  measurement: string
}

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

function formatTimeInput(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
  return `${s}s`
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

  // Step 3: PR
  const [movements, setMovements] = useState<Movement[]>([])
  const [selectedMovement, setSelectedMovement] = useState<string | null>(null)
  const [prValue, setPrValue] = useState('')
  const [timeMinutes, setTimeMinutes] = useState('')
  const [timeSeconds, setTimeSeconds] = useState('')
  const [loadingMovements, setLoadingMovements] = useState(false)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  async function loadMovements() {
    if (movements.length > 0) return
    setLoadingMovements(true)
    const { data } = await supabase
      .from('athlete_movements')
      .select('id, slug, name, category, measurement')
      .order('sort_order')
    setMovements(data ?? [])
    setLoadingMovements(false)
  }

  async function handleSaveProfile() {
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
        setStep(1)
      } else {
        setError('No se pudo guardar. Intentá de nuevo.')
      }
      setSaving(false)
      return
    }

    setSaving(false)
    setStep(3)
    loadMovements()
  }

  async function handleFinish() {
    setSaving(true)
    setError(null)

    const movement = movements.find((m) => m.id === selectedMovement)

    if (movement && athleteId) {
      let numericValue: number | null = null

      if (movement.measurement === 'weight_kg') {
        numericValue = parseFloat(prValue)
      } else if (movement.measurement === 'time_seconds') {
        const mins = parseInt(timeMinutes) || 0
        const secs = parseInt(timeSeconds) || 0
        numericValue = mins * 60 + secs
      } else if (movement.measurement === 'reps') {
        numericValue = parseInt(prValue)
      }

      if (numericValue && numericValue > 0) {
        const { data: inserted, error: prError } = await supabase
          .from('personal_records')
          .insert({ athlete_id: athleteId, movement_id: movement.id, value: numericValue })
          .select('id')
          .single()
        if (prError) {
          console.error('[onboarding] PR insert error:', prError)
        } else if (inserted?.id) {
          router.push(`/card/${inserted.id}`)
          return
        }
      }
    }

    router.push('/dashboard')
  }

  const selectedMovementData = movements.find((m) => m.id === selectedMovement)
  const isTimeBased = selectedMovementData?.measurement === 'time_seconds'
  const canAdvanceStep0 = fullName.trim().length >= 2
  const canAdvanceStep1 = usernameStatus === 'available'
  const hasPrValue = isTimeBased
    ? (parseInt(timeMinutes) || 0) > 0 || (parseInt(timeSeconds) || 0) > 0
    : parseFloat(prValue) > 0

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      {/* Sign out */}
      <div className="fixed right-3 top-3 z-10">
        <SignOutDrawer>
          <button
            className="flex h-11 items-center gap-1.5 rounded-[var(--radius-ath-sm)] px-3 text-[13px] transition-opacity hover:opacity-70"
            style={{ color: 'var(--color-ath-text-3)' }}
          >
            <LogOut className="size-3.5" />
            Salir
          </button>
        </SignOutDrawer>
      </div>

      {/* Progress */}
      <div className="mb-10 flex gap-2">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div
            key={i}
            className="h-1 rounded-full transition-all duration-300"
            style={{
              width: i <= step ? 28 : 14,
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
                  Paso 1 de {TOTAL_STEPS}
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
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Paso 2 de {TOTAL_STEPS}
            </p>
            <h1 className="mb-2 text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              Elegí tu username
            </h1>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Esta va a ser tu dirección de atleta. La podés cambiar después desde tu perfil.
            </p>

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
                className="flex h-12 shrink-0 items-center px-2 text-[12px] font-medium sm:px-3 sm:text-[13px]"
                style={{
                  background: 'var(--color-ath-surface-3)',
                  color: 'var(--color-ath-text-3)',
                  borderRight: '1px solid var(--color-ath-border)',
                }}
              >
                <span className="hidden sm:inline">athletes.getblox.io/</span>
                <span className="sm:hidden">blox.io/</span>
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
                {usernameStatus === 'checking' && <Loader2 className="size-4 animate-spin" style={{ color: 'var(--color-ath-text-3)' }} />}
                {usernameStatus === 'available' && <Check className="size-4" style={{ color: 'var(--color-ath-positive)' }} />}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <X className="size-4" style={{ color: 'var(--color-ath-danger)' }} />}
              </div>
            </div>

            <p className="mb-6 text-[12px]" style={{
              color: usernameStatus === 'available' ? 'var(--color-ath-positive)'
                : usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'var(--color-ath-danger)'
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
            <button onClick={() => setStep(1)} className="mb-4 text-[13px] transition-opacity hover:opacity-70" style={{ color: 'var(--color-ath-text-3)' }}>
              ← Volver
            </button>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Paso 3 de {TOTAL_STEPS}
            </p>
            <h1 className="mb-2 text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              ¿Qué entrenás?
            </h1>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Elegí tu disciplina principal. Después podés agregar más.
            </p>

            <div className="mb-6 flex flex-wrap gap-2">
              {DISCIPLINES.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setDiscipline(discipline === d.value ? null : d.value)}
                  className="rounded-full border px-4 py-2.5 text-[13px] font-medium transition-all"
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

            <div className="mb-6">
              <label className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
                <MapPin className="size-3" />
                Ciudad (opcional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Buenos Aires, AR"
                className="h-12 w-full rounded-[var(--radius-ath-md)] border px-4 text-[15px] outline-none transition-colors placeholder:font-normal"
                style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
              />
            </div>

            {error && (
              <p className="mb-4 rounded-[var(--radius-ath-sm)] p-3 text-[13px]" style={{ background: 'rgba(221,92,79,0.1)', color: 'var(--color-ath-danger)' }}>
                {error}
              </p>
            )}

            <button
              onClick={handleSaveProfile}
              disabled={!canAdvanceStep1 || saving}
              className="flex h-12 w-full items-center justify-center rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
              style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : 'Siguiente'}
            </button>
          </div>
        )}

        {/* Step 3: Primer PR */}
        {step === 3 && (
          <div>
            <button
              onClick={() => setStep(2)}
              className="mb-4 text-[13px] transition-opacity hover:opacity-70"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              ← Volver
            </button>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Paso 4 de {TOTAL_STEPS} — último
            </p>
            <h1 className="mb-2 text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              Cargá tu primer PR
            </h1>
            <p className="mb-6 text-[14px] leading-relaxed" style={{ color: 'var(--color-ath-text-2)' }}>
              Tu mejor marca de un ejercicio. Esto es lo primero que van a ver en tu perfil.
            </p>

            {loadingMovements ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="size-5 animate-spin" style={{ color: 'var(--color-ath-text-3)' }} />
              </div>
            ) : (
              <>
                {/* Movement selector */}
                <div className="mb-4">
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
                    Ejercicio
                  </label>
                  <div className="relative">
                    <select
                      value={selectedMovement ?? ''}
                      onChange={(e) => {
                        setSelectedMovement(e.target.value || null)
                        setPrValue('')
                        setTimeMinutes('')
                        setTimeSeconds('')
                      }}
                      className="h-12 w-full appearance-none rounded-[var(--radius-ath-md)] border px-4 pr-10 text-[15px] font-medium outline-none"
                      style={{
                        background: 'var(--color-ath-surface-2)',
                        borderColor: 'var(--color-ath-border)',
                        color: selectedMovement ? 'var(--color-ath-text)' : 'var(--color-ath-text-3)',
                      }}
                      onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                      onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                    >
                      <option value="">Elegí un ejercicio</option>
                      {['strength', 'benchmark', 'hyrox', 'endurance'].map((cat) => {
                        const catMovements = movements.filter((m) => m.category === cat)
                        if (catMovements.length === 0) return null
                        const catLabel = cat === 'strength' ? 'Fuerza' : cat === 'benchmark' ? 'Benchmarks' : cat === 'hyrox' ? 'HYROX' : 'Resistencia'
                        return (
                          <optgroup key={cat} label={catLabel}>
                            {catMovements.map((m) => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </optgroup>
                        )
                      })}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" style={{ color: 'var(--color-ath-text-3)' }} />
                  </div>
                </div>

                {/* Value input */}
                {selectedMovement && (
                  <div className="mb-6">
                    <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
                      {isTimeBased ? 'Tu mejor tiempo' : selectedMovementData?.measurement === 'reps' ? 'Repeticiones' : 'Peso (kg)'}
                    </label>
                    {isTimeBased ? (
                      <div className="flex gap-3">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            inputMode="numeric"
                            value={timeMinutes}
                            onChange={(e) => setTimeMinutes(e.target.value)}
                            placeholder="0"
                            autoFocus
                            className="h-12 w-full rounded-[var(--radius-ath-md)] border px-4 pr-12 text-[15px] font-medium outline-none"
                            style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                            onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                            onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                          />
                          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>min</span>
                        </div>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            inputMode="numeric"
                            value={timeSeconds}
                            onChange={(e) => setTimeSeconds(e.target.value)}
                            placeholder="0"
                            className="h-12 w-full rounded-[var(--radius-ath-md)] border px-4 pr-12 text-[15px] font-medium outline-none"
                            style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                            onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                            onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                          />
                          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>seg</span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <input
                          type="number"
                          inputMode="decimal"
                          value={prValue}
                          onChange={(e) => setPrValue(e.target.value)}
                          placeholder="0"
                          autoFocus
                          className="h-12 w-full rounded-[var(--radius-ath-md)] border px-4 pr-12 text-[15px] font-medium outline-none"
                          style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                          onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                          onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                        />
                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
                          {selectedMovementData?.measurement === 'reps' ? 'reps' : 'kg'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Preview */}
                {selectedMovement && hasPrValue && (
                  <div
                    className="mb-6 rounded-[14px] border px-4 py-4 text-center"
                    style={{
                      background: 'var(--color-ath-surface-2)',
                      borderColor: 'var(--color-ath-border)',
                    }}
                  >
                    <div className="text-[28px] font-semibold leading-none" style={{ color: 'var(--color-ath-brand-light)', letterSpacing: '-0.02em' }}>
                      {isTimeBased
                        ? formatTimeInput((parseInt(timeMinutes) || 0) * 60 + (parseInt(timeSeconds) || 0))
                        : `${prValue} ${selectedMovementData?.measurement === 'reps' ? 'reps' : 'kg'}`
                      }
                    </div>
                    <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
                      {selectedMovementData?.name}
                    </div>
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="mb-4 rounded-[var(--radius-ath-sm)] p-3 text-[13px]" style={{ background: 'rgba(221,92,79,0.1)', color: 'var(--color-ath-danger)' }}>
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleFinish}
                disabled={saving}
                className="flex h-12 flex-1 items-center justify-center rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
                style={{
                  background: selectedMovement && hasPrValue ? 'var(--color-ath-brand)' : 'var(--color-ath-surface-2)',
                  color: selectedMovement && hasPrValue ? '#F0F2EF' : 'var(--color-ath-text-2)',
                  borderColor: selectedMovement && hasPrValue ? 'transparent' : 'var(--color-ath-border)',
                  border: selectedMovement && hasPrValue ? 'none' : '1px solid var(--color-ath-border)',
                }}
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : selectedMovement && hasPrValue ? 'Guardar y ver mi perfil' : 'Omitir por ahora'}
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-8 text-[12px]" style={{ color: 'var(--color-ath-text-muted)' }}>
        © 2026 Blox · Hecho en LATAM
      </p>
    </div>
  )
}
