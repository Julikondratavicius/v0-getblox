'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { ArrowLeft, Check, X, Loader2, MapPin } from 'lucide-react'
import { SignOutDrawer } from '../components/sign-out-drawer'
import { LogOut } from 'lucide-react'

const DISCIPLINES = [
  { value: 'crossfit', label: 'CrossFit' },
  { value: 'hyrox', label: 'HYROX' },
  { value: 'weightlifting', label: 'Halterofilia' },
  { value: 'trail', label: 'Trail Running' },
  { value: 'triathlon', label: 'Triatlón' },
  { value: 'ocr', label: 'OCR' },
  { value: 'other', label: 'Otra' },
] as const

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'same'

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/
const USERNAME_RESERVED = new Set(['admin', 'login', 'signup', 'dashboard', 'settings', 'onboarding', 'api', 'auth', 'app', 'blox', 'athletes'])

function createSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

interface Athlete {
  id: string
  username: string | null
  full_name: string | null
  discipline: string | null
  location: string | null
}

export function SettingsClient({ athlete }: { athlete: Athlete }) {
  const router = useRouter()
  const supabase = createSupabase()

  const [fullName, setFullName] = useState(athlete.full_name ?? '')
  const [username, setUsername] = useState(athlete.username ?? '')
  const [discipline, setDiscipline] = useState<string | null>(athlete.discipline)
  const [location, setLocation] = useState(athlete.location ?? '')
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('same')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const checkUsername = useCallback(async (value: string) => {
    if (value === athlete.username) { setUsernameStatus('same'); return }
    if (!value || value.length < 3 || !USERNAME_RE.test(value) || USERNAME_RESERVED.has(value)) {
      setUsernameStatus('invalid'); return
    }
    setUsernameStatus('checking')
    const { data } = await supabase.from('athletes').select('id').eq('username', value).maybeSingle()
    setUsernameStatus(data ? 'taken' : 'available')
  }, [supabase, athlete.username])

  function handleUsernameChange(raw: string) {
    const clean = raw.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30)
    setUsername(clean)
    setUsernameStatus('idle')
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => checkUsername(clean), 400)
  }

  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  const usernameOk = usernameStatus === 'available' || usernameStatus === 'same'

  async function handleSave() {
    if (!usernameOk) return
    setSaving(true)
    setError(null)
    const { error: err } = await supabase
      .from('athletes')
      .update({
        username: username.trim() || null,
        full_name: fullName.trim() || null,
        discipline,
        location: location.trim() || null,
      })
      .eq('id', athlete.id)

    if (err) {
      setError(err.code === '23505' ? 'Ese username ya está tomado.' : 'No se pudo guardar.')
      setSaving(false)
      return
    }
    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 2500)
    router.refresh()
  }

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-8">
      {/* Nav */}
      <div className="mb-8 flex w-full max-w-[480px] items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex h-10 items-center gap-2 text-[14px] transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          <ArrowLeft className="size-4" /> Volver
        </button>
        <SignOutDrawer>
          <button className="flex h-10 items-center gap-1.5 text-[13px] transition-opacity hover:opacity-70" style={{ color: 'var(--color-ath-text-3)' }}>
            <LogOut className="size-3.5" /> Salir
          </button>
        </SignOutDrawer>
      </div>

      <div className="w-full max-w-[480px]">
        <h1 className="mb-8 text-[24px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
          Configuración
        </h1>

        <div className="flex flex-col gap-5">
          {/* Nombre */}
          <div>
            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Nombre
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-12 w-full rounded-[12px] border px-4 text-[15px] font-medium outline-none transition-colors"
              style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
            />
          </div>

          {/* Username */}
          <div>
            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Username
            </label>
            <div
              className="flex overflow-hidden rounded-[12px] border"
              style={{
                background: 'var(--color-ath-surface-2)',
                borderColor: usernameStatus === 'available' ? 'var(--color-ath-positive)'
                  : usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'var(--color-ath-danger)'
                  : 'var(--color-ath-border)',
              }}
            >
              <span className="flex h-12 shrink-0 items-center px-3 text-[12px]" style={{ background: 'var(--color-ath-surface-3)', color: 'var(--color-ath-text-3)', borderRight: '1px solid var(--color-ath-border)' }}>
                <span className="hidden sm:inline">athletes.getblox.io/</span>
                <span className="sm:hidden">blox.io/</span>
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[15px] font-medium outline-none"
                style={{ color: 'var(--color-ath-text)' }}
              />
              <div className="flex size-12 shrink-0 items-center justify-center">
                {usernameStatus === 'checking' && <Loader2 className="size-4 animate-spin" style={{ color: 'var(--color-ath-text-3)' }} />}
                {(usernameStatus === 'available' || usernameStatus === 'same') && <Check className="size-4" style={{ color: 'var(--color-ath-positive)' }} />}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <X className="size-4" style={{ color: 'var(--color-ath-danger)' }} />}
              </div>
            </div>
            <p className="mt-1.5 text-[12px]" style={{
              color: usernameStatus === 'available' ? 'var(--color-ath-positive)'
                : usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'var(--color-ath-danger)'
                : 'var(--color-ath-text-3)',
            }}>
              {usernameStatus === 'available' && '¡Disponible!'}
              {usernameStatus === 'taken' && 'Ya está tomado.'}
              {usernameStatus === 'invalid' && 'Mínimo 3 caracteres. Solo letras, números, puntos y guiones.'}
              {(usernameStatus === 'same' || usernameStatus === 'idle') && 'Podés cambiarlo cuando quieras.'}
            </p>
          </div>

          {/* Disciplina */}
          <div>
            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              Disciplina
            </label>
            <div className="flex flex-wrap gap-2">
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
          </div>

          {/* Ciudad */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              <MapPin className="size-3" /> Ciudad
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Buenos Aires, AR"
              className="h-12 w-full rounded-[12px] border px-4 text-[15px] outline-none transition-colors placeholder:font-normal"
              style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
            />
          </div>

          {error && (
            <p className="rounded-[8px] p-3 text-[13px]" style={{ background: 'rgba(221,92,79,0.1)', color: 'var(--color-ath-danger)' }}>
              {error}
            </p>
          )}

          <button
            onClick={handleSave}
            disabled={!usernameOk || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
            style={{ background: saved ? 'var(--color-ath-positive)' : 'var(--color-ath-brand)', color: '#F0F2EF' }}
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <><Check className="size-4" /> Guardado</> : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  )
}
