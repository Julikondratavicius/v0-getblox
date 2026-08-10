'use client'

import * as React from 'react'
import { IconArrowLeft as ArrowLeft, IconEye as Eye, IconEyeOff as EyeOff, IconKey as KeyRound, IconMail as Mail, IconShieldCheck as ShieldCheck } from '@tabler/icons-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { CoachProvider, type CoachClub } from '@/components/blox-admin/coach-context'

type Mode = 'login' | 'register' | 'forgot' | 'verify-otp' | 'new-password'

import type { Plan, FeatureFlags } from '@/lib/config/features.config'

type AuthState =
  | { kind: 'loading' }
  | { kind: 'unauthenticated' }
  | {
      kind: 'authenticated'
      trainerId: string
      email: string
      name: string
      plan: Plan
      is_superadmin: boolean
      dbFeatures: Partial<FeatureFlags>
      orgId: string | null
      orgFeatures: Partial<FeatureFlags>
      avatarUrl: string | null
      athleteToken: string | null
      clubs: CoachClub[]
    }

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const
const INPUT_CLS =
  'h-11 w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 text-[16px] text-[#0A0A0A] placeholder:text-[#525252] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a] lg:text-[14px]'
const BTN_CLS =
  'mt-1 h-11 w-full rounded-xl bg-[var(--admin-btn)] text-[15px] font-semibold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95 disabled:opacity-50'

async function fetchProviders(email: string): Promise<string[]> {
  try {
    const res = await fetch('/api/blox-auth/check-provider', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    })
    const json = (await res.json()) as { providers?: string[] }
    return json.providers ?? []
  } catch {
    return []
  }
}

export function BloxAdminAccessGate({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = React.useState<AuthState>({ kind: 'loading' })
  // El perfil (plan/flags reales) se carga async después de autenticar. Hasta que
  // termine, NO renderizamos el panel: con los defaults (free) los gates de feature
  // rebotaban al coach a /clientes al refrescar una sección.
  const [profileLoaded, setProfileLoaded] = React.useState(false)
  const [mode, setMode] = React.useState<Mode>('login')

  // Login / Register
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPass, setShowPass] = React.useState(false)

  // Password recovery
  const [resetEmail, setResetEmail] = React.useState('')
  const [otp, setOtp] = React.useState('')
  const [newPass, setNewPass] = React.useState('')
  const [confirmNewPass, setConfirmNewPass] = React.useState('')
  const [showNewPass, setShowNewPass] = React.useState(false)

  // UI
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null)
  const [pendingConfirm, setPendingConfirm] = React.useState(false)
  const [googleHint, setGoogleHint] = React.useState(false)

  const inRecoveryRef = React.useRef(false)
  const supabase = React.useMemo(() => createBrowserSupabase(), [])

  function clearMessages() {
    setError(null)
    setSuccessMsg(null)
    setGoogleHint(false)
  }

  function loadTrainerProfile(userId: string, userEmail: string) {
    void (async () => {
      try {
        await supabase
          .from('trainers')
          .upsert({ id: userId, email: userEmail, name: '' }, { onConflict: 'id', ignoreDuplicates: true })

        const [trainerRes, clientRes, clubsRes] = await Promise.all([
          supabase
            .from('trainers')
            .select('name, plan, is_superadmin, features, avatar_url, org_id')
            .eq('id', userId)
            .maybeSingle(),
          supabase
            .from('clients')
            .select('client_token')
            .eq('user_id', userId)
            .maybeSingle(),
          // Clubes donde este coach es cuerpo técnico. Si la RPC no existe
          // todavía (migración sin correr) devuelve error → clubs = [].
          supabase.rpc('get_my_clubs'),
        ])

        const row = trainerRes.data as {
          name?: string
          plan?: string
          is_superadmin?: boolean
          features?: Partial<FeatureFlags>
          avatar_url?: string | null
          org_id?: string | null
        } | null

        const athleteToken = (clientRes.data as { client_token?: string } | null)?.client_token ?? null
        const orgId = row?.org_id ?? null

        const clubs: CoachClub[] = (
          (clubsRes.data as { club_slug?: string; club_name?: string }[] | null) ?? []
        )
          .filter((c) => c.club_slug)
          .map((c) => ({ slug: c.club_slug as string, name: c.club_name ?? 'Club' }))

        // Cargamos los features de la org si el trainer pertenece a una
        let orgFeatures: Partial<FeatureFlags> = {}
        if (orgId) {
          const { data: orgRow } = await supabase
            .from('organizations')
            .select('features')
            .eq('id', orgId)
            .eq('is_active', true)
            .maybeSingle()
          orgFeatures = (orgRow as { features?: Partial<FeatureFlags> } | null)?.features ?? {}
        }

        setAuthState((prev) =>
          prev.kind === 'authenticated'
            ? {
                ...prev,
                name:          row?.name ?? '',
                plan:          (row?.plan ?? 'free') as Plan,
                is_superadmin: row?.is_superadmin ?? false,
                dbFeatures:    row?.features ?? {},
                orgId,
                orgFeatures,
                avatarUrl:     row?.avatar_url ?? null,
                athleteToken,
                clubs,
              }
            : prev,
        )
      } catch { /* tabla no creada aún — ignorar */ }
      finally { setProfileLoaded(true) }
    })()
  }

  React.useEffect(() => {
    let mounted = true

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return
        if (session?.user && !inRecoveryRef.current) {
          setAuthState({
            kind:          'authenticated',
            trainerId:     session.user.id,
            email:         session.user.email ?? '',
            name:          '',
            plan:          'free',
            is_superadmin: false,
            dbFeatures:    {},
            orgId:         null,
            orgFeatures:   {},
            avatarUrl:     null,
            athleteToken:  null,
            clubs:         [],
          })
          loadTrainerProfile(session.user.id, session.user.email ?? '')
        } else if (!inRecoveryRef.current) {
          setAuthState({ kind: 'unauthenticated' })
        }
      })
      .catch(() => {
        if (mounted && !inRecoveryRef.current) setAuthState({ kind: 'unauthenticated' })
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted || inRecoveryRef.current) return
      if (session?.user) {
        const uid = session.user.id
        let needProfile = true
        setAuthState((prev) => {
          // Si ya estábamos autenticados con el mismo usuario (ej: TOKEN_REFRESHED
          // al volver a la pestaña), NO pisar plan/flags ya cargados. Hacerlo
          // causaba un downgrade transitorio (free/no-superadmin) que rebotaba
          // al coach a /clientes desde cualquier sección gateada.
          if (prev.kind === 'authenticated' && prev.trainerId === uid) {
            needProfile = false
            return prev
          }
          return {
            kind:          'authenticated',
            trainerId:     uid,
            email:         session.user.email ?? '',
            name:          '',
            plan:          'free',
            is_superadmin: false,
            dbFeatures:    {},
            orgId:         null,
            orgFeatures:   {},
            avatarUrl:     null,
            athleteToken:  null,
            clubs:         [],
          }
        })
        if (needProfile) {
          setProfileLoaded(false)
          loadTrainerProfile(uid, session.user.email ?? '')
        }
      } else {
        setProfileLoaded(false)
        setAuthState({ kind: 'unauthenticated' })
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ───────────────────────────────────────────────────────────────

  async function handleGoogle() {
    clearMessages()
    await supabase.auth.signOut()
    localStorage.setItem('blox_auth_next', '/blox/admin/clientes')
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent('/blox/admin/clientes')}`,
      },
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim() || submitting) return
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setSubmitting(true)
    clearMessages()

    if (mode === 'register') {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent('/blox/admin/clientes')}`,
        },
      })

      if (authError) {
        const msg = authError.message.toLowerCase()
        if (
          msg.includes('already registered') ||
          msg.includes('already exists') ||
          msg.includes('email address is already')
        ) {
          const providers = await fetchProviders(email)
          if (providers.includes('google') && !providers.includes('email')) {
            setError('Ya existe una cuenta con ese email vinculada a Google. Usá el botón "Continuar con Google".')
          } else {
            setError('Ya existe una cuenta con ese email. Iniciá sesión.')
          }
        } else {
          setError('Error al crear la cuenta. Intentá de nuevo.')
        }
        setSubmitting(false)
        return
      }

      if (authData.user && (authData.user.identities?.length ?? 0) === 0) {
        const providers = await fetchProviders(email)
        if (providers.includes('google')) {
          setError('Ya existe una cuenta con ese email vinculada a Google. Usá el botón "Continuar con Google".')
        } else {
          setError('Ya existe una cuenta con ese email. Iniciá sesión.')
        }
        setSubmitting(false)
        return
      }

      if (!authData.session) {
        setPendingConfirm(true)
        setSubmitting(false)
        return
      }

      if (authData.user) {
        await supabase
          .from('trainers')
          .upsert(
            { id: authData.user.id, email: authData.user.email ?? '', name: '' },
            { onConflict: 'id', ignoreDuplicates: true },
          )
      }
    } else {
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      if (loginError) {
        const providers = await fetchProviders(email)
        if (providers.includes('google') && !providers.includes('email')) {
          setError('Esta cuenta fue creada con Google. Usá el botón "Continuar con Google" para ingresar.')
        } else {
          setError('Email o contraseña incorrectos.')
        }
        setSubmitting(false)
        return
      }

      if (loginData.user) {
        await supabase
          .from('trainers')
          .upsert(
            { id: loginData.user.id, email: loginData.user.email ?? '', name: '' },
            { onConflict: 'id', ignoreDuplicates: true },
          )
      }
    }

    setSubmitting(false)
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!resetEmail.trim() || submitting) return
    setSubmitting(true)
    clearMessages()

    const providers = await fetchProviders(resetEmail)
    if (providers.includes('google') && !providers.includes('email')) {
      setGoogleHint(true)
      setSubmitting(false)
      return
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      resetEmail.trim().toLowerCase(),
    )
    if (resetError) {
      setError('No se pudo enviar el código. Intentá de nuevo.')
      setSubmitting(false)
      return
    }

    setMode('verify-otp')
    setSubmitting(false)
  }

  async function handleSendCodeAnyway() {
    setSubmitting(true)
    setGoogleHint(false)
    setError(null)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      resetEmail.trim().toLowerCase(),
    )
    if (resetError) {
      setError('No se pudo enviar el código. Intentá de nuevo.')
      setSubmitting(false)
      return
    }

    setMode('verify-otp')
    setSubmitting(false)
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!otp.trim() || submitting) return
    setSubmitting(true)
    setError(null)
    inRecoveryRef.current = true

    const { error: otpError } = await supabase.auth.verifyOtp({
      email: resetEmail.trim().toLowerCase(),
      token: otp.trim(),
      type: 'recovery',
    })

    if (otpError) {
      inRecoveryRef.current = false
      setError('Código inválido o expirado. Revisá tu email e intentá de nuevo.')
      setSubmitting(false)
      return
    }

    setMode('new-password')
    setError(null)
    setSubmitting(false)
  }

  async function handleNewPassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPass.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }
    if (newPass !== confirmNewPass) {
      setError('Las contraseñas no coinciden')
      return
    }

    setSubmitting(true)
    setError(null)

    const { error: updateError } = await supabase.auth.updateUser({ password: newPass })
    if (updateError) {
      setError('No se pudo actualizar la contraseña. Intentá de nuevo.')
      setSubmitting(false)
      return
    }

    inRecoveryRef.current = false
    await supabase.auth.signOut()
    setSuccessMsg('¡Contraseña actualizada! Ya podés iniciar sesión con tu nueva contraseña.')
    setMode('login')
    setPassword('')
    setNewPass('')
    setConfirmNewPass('')
    setOtp('')
    setResetEmail('')
    setSubmitting(false)
  }

  async function handleResendCode() {
    setError(null)
    setSuccessMsg(null)
    const { error: resendError } = await supabase.auth.resetPasswordForEmail(
      resetEmail.trim().toLowerCase(),
    )
    if (resendError) {
      setError('No se pudo reenviar el código.')
      return
    }
    setSuccessMsg('Código reenviado. Revisá tu email.')
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  if (authState.kind === 'loading') {
    return (
      <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA]" style={FONT}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E5E5E5] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (authState.kind === 'authenticated') {
    // Esperamos a que el perfil real (plan/flags) esté cargado antes de montar
    // el panel — así los gates de feature no rebotan con los defaults.
    if (!profileLoaded) {
      return (
        <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA]" style={FONT}>
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E5E5E5] border-t-[#2a6b4a]" />
        </div>
      )
    }
    return (
      <CoachProvider
        trainerId={authState.trainerId}
        email={authState.email}
        name={authState.name}
        plan={authState.plan}
        is_superadmin={authState.is_superadmin}
        dbFeatures={authState.dbFeatures}
        orgId={authState.orgId}
        orgFeatures={authState.orgFeatures}
        avatarUrl={authState.avatarUrl}
        athleteToken={authState.athleteToken}
        clubs={authState.clubs}
      >
        {children}
      </CoachProvider>
    )
  }

  if (pendingConfirm) {
    return (
      <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA] px-4" style={FONT}>
        <div className="w-full max-w-[400px] rounded-lg border border-[#E5E5E5] bg-white p-8 text-center">
          <Mail className="mx-auto size-9 text-[#2a6b4a]" stroke={1.5} />
          <p className="mt-4 text-[17px] font-bold text-[#0A0A0A]">Revisá tu email</p>
          <p className="mt-2 text-sm text-[#525252]">
            Te mandamos un link para confirmar tu cuenta. Hacé clic ahí y vas a quedar logueado
            automáticamente.
          </p>
          <button
            type="button"
            onClick={() => {
              setPendingConfirm(false)
              setMode('login')
            }}
            className="mt-6 text-sm font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
          >
            Volver al inicio de sesión
          </button>
        </div>
      </div>
    )
  }

  // ── Forgot password — enter email ──────────────────────────────────────────

  if (mode === 'forgot') {
    return (
      <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA] px-4" style={FONT}>
        <div className="w-full max-w-[400px] rounded-lg border border-[#E5E5E5] bg-white p-8">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              clearMessages()
            }}
            className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-[#525252] transition-colors hover:text-[#0A0A0A]"
          >
            <ArrowLeft className="size-4" />
            Volver al inicio de sesión
          </button>

          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f9f4]">
            <Mail className="size-5 text-[#2a6b4a]" />
          </div>
          <h2 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Recuperar contraseña</h2>
          <p className="mt-1 text-[13px] text-[#525252]">
            Ingresá tu email y te enviamos un código de verificación.
          </p>

          {googleHint ? (
            <div className="mt-5 rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4">
              <p className="text-[13px] font-semibold text-[#92400e]">
                Esta cuenta fue creada con Google
              </p>
              <p className="mt-1 text-[12px] text-[#a16207]">
                Podés ingresar directamente con el botón de Google sin necesidad de contraseña.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleGoogle}
                  className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-[#E5E5E5] bg-white text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
                >
                  <GoogleIcon />
                  Ingresar con Google
                </button>
                <button
                  type="button"
                  onClick={handleSendCodeAnyway}
                  disabled={submitting}
                  className="mt-1 text-[12px] font-medium text-[#525252] underline-offset-2 hover:underline"
                >
                  {submitting ? 'Enviando…' : 'Quiero agregar una contraseña de todas formas'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleForgotSubmit} className="mt-5 flex flex-col gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">Email</label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value)
                    setError(null)
                  }}
                  placeholder="tu@email.com"
                  autoComplete="email"
                  required
                  className={INPUT_CLS}
                />
              </div>

              {error && (
                <p className="text-[13px] text-red-600" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting || !resetEmail.trim()} className={BTN_CLS}>
                {submitting ? 'Enviando…' : 'Enviar código'}
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  // ── Verify OTP ─────────────────────────────────────────────────────────────

  if (mode === 'verify-otp') {
    return (
      <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA] px-4" style={FONT}>
        <div className="w-full max-w-[400px] rounded-lg border border-[#E5E5E5] bg-white p-8">
          <button
            type="button"
            onClick={() => {
              setMode('forgot')
              setError(null)
              setSuccessMsg(null)
              setOtp('')
              inRecoveryRef.current = false
            }}
            className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-[#525252] transition-colors hover:text-[#0A0A0A]"
          >
            <ArrowLeft className="size-4" />
            Volver
          </button>

          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f9f4]">
            <ShieldCheck className="size-5 text-[#2a6b4a]" />
          </div>
          <h2 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Verificar código</h2>
          <p className="mt-1 text-[13px] text-[#525252]">
            Enviamos un código de verificación a{' '}
            <span className="font-semibold text-[#0A0A0A]">{resetEmail}</span>
          </p>

          <form onSubmit={handleVerifyOtp} className="mt-5 flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">
                Código de verificación
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/[^0-9a-zA-Z]/g, '').slice(0, 6))
                  setError(null)
                }}
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className={INPUT_CLS + ' text-center text-[20px] font-bold tracking-[0.3em]'}
              />
            </div>

            {error && (
              <p className="text-[13px] text-red-600" role="alert">
                {error}
              </p>
            )}
            {successMsg && <p className="text-[13px] text-[#2a6b4a]">{successMsg}</p>}

            <button type="submit" disabled={submitting || otp.length < 6} className={BTN_CLS}>
              {submitting ? 'Validando…' : 'Validar código'}
            </button>

            <button
              type="button"
              onClick={handleResendCode}
              className="mt-1 text-center text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
            >
              ¿No recibiste el código? Reenviar
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-[#737373]">
            Revisá tu bandeja de entrada y la carpeta de spam.
          </p>
        </div>
      </div>
    )
  }

  // ── New password ───────────────────────────────────────────────────────────

  if (mode === 'new-password') {
    return (
      <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA] px-4" style={FONT}>
        <div className="w-full max-w-[400px] rounded-lg border border-[#E5E5E5] bg-white p-8">
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-[#f0f9f4]">
            <KeyRound className="size-5 text-[#2a6b4a]" />
          </div>
          <h2 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Nueva contraseña</h2>
          <p className="mt-1 text-[13px] text-[#525252]">
            Elegí tu nueva contraseña para acceder al panel.
          </p>

          <form onSubmit={handleNewPassword} className="mt-5 flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">
                Contraseña nueva
              </label>
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  value={newPass}
                  onChange={(e) => {
                    setNewPass(e.target.value)
                    setError(null)
                  }}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  className={INPUT_CLS + ' pr-12'}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((v) => !v)}
                  className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#525252] transition-colors hover:text-[#0A0A0A]"
                  tabIndex={-1}
                >
                  {showNewPass ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">
                Confirmar contraseña
              </label>
              <input
                type={showNewPass ? 'text' : 'password'}
                value={confirmNewPass}
                onChange={(e) => {
                  setConfirmNewPass(e.target.value)
                  setError(null)
                }}
                placeholder="Repetí la contraseña"
                autoComplete="new-password"
                required
                minLength={6}
                className={INPUT_CLS}
              />
            </div>

            {error && (
              <p className="text-[13px] text-red-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !newPass || !confirmNewPass}
              className={BTN_CLS}
            >
              {submitting ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ── Login / Register ───────────────────────────────────────────────────────

  return (
    <div className="blox-admin flex min-h-[100dvh] items-center justify-center bg-[#FAFAFA] px-4" style={FONT}>
      <div className="w-full max-w-[400px] rounded-lg border border-[#E5E5E5] bg-white p-8">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <BloxLogoLink href="/" widthPx={120} priority className="justify-center" />
        </div>

        <p className="mb-5 text-center text-[15px] font-semibold text-[#0A0A0A]">Panel Blox</p>

        {/* Success message (e.g. after password reset) */}
        {successMsg && (
          <div className="mb-4 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3">
            <p className="text-[13px] font-medium text-[#166534]">{successMsg}</p>
          </div>
        )}

        {/* Google */}
        <button
          type="button"
          onClick={handleGoogle}
          className="mb-4 flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-[#E5E5E5] bg-white text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
        >
          <GoogleIcon />
          Continuar con Google
        </button>

        {/* Divider */}
        <div className="mb-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E5E5E5]" />
          <span className="text-[12px] text-[#525252]">o con email</span>
          <div className="h-px flex-1 bg-[#E5E5E5]" />
        </div>

        {/* Toggle tabs */}
        <div className="mb-4 flex gap-1 rounded-xl bg-[#f3f4f2] p-1">
          {(['register', 'login'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m)
                clearMessages()
              }}
              className="flex min-h-11 flex-1 items-center justify-center rounded-lg text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150"
              style={{
                backgroundColor: mode === m ? '#ffffff' : 'transparent',
                color: mode === m ? '#0A0A0A' : '#525252',
                boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {m === 'register' ? 'Crear cuenta' : 'Ya tengo cuenta'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Email */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                clearMessages()
              }}
              placeholder="tu@email.com"
              autoComplete="email"
              required
              className={INPUT_CLS}
            />
          </div>

          {/* Password */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#0A0A0A]">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearMessages()
                }}
                placeholder="Mínimo 6 caracteres"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                className={INPUT_CLS + ' pr-12'}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#525252] transition-colors hover:text-[#0A0A0A]"
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </div>

          {/* Forgot password link */}
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setResetEmail(email)
                setMode('forgot')
                clearMessages()
              }}
              className="inline-flex min-h-11 items-center self-end px-2 text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
            >
              Olvidé mi contraseña
            </button>
          )}

          {/* Error */}
          {error && (
            <p className="text-[13px] text-red-600" role="alert">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !email.trim() || !password.trim()}
            className={BTN_CLS}
          >
            {submitting
              ? mode === 'register'
                ? 'Creando cuenta…'
                : 'Iniciando…'
              : mode === 'register'
                ? 'Crear cuenta'
                : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}

/** @deprecated Reemplazado por Supabase Auth — se mantiene para no romper imports existentes */
export const BLOX_ADMIN_AUTH_STORAGE_KEY = 'blox_admin_auth'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  )
}
