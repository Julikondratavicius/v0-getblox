'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ChevronRight, LogOut, Bell, Lock, User, Trophy, Medal, Camera, MessageSquareHeart, Moon, Sun } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'
import { PwaInstallPrompt } from '@/components/client-app/pwa-install-prompt'
import { FeedbackModal } from '@/components/feedback/feedback-modal'
import { StudentAuthScreen } from '@/components/client-app/student-auth-screen'
import { useAppTheme } from '@/components/client-app/app-theme'
import { useParams } from 'next/navigation'

export default function PerfilPage() {
  const router = useRouter()
  const params = useParams<{ token: string }>()
  const { state, supabase, reload } = useStudentProfile(params.token)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [notif, setNotif] = useState(true)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [isClubPlayer, setIsClubPlayer] = useState(false)
  const { theme, toggle: toggleTheme } = useAppTheme()
  const dark = theme === 'dark'

  useEffect(() => {
    setNotif(localStorage.getItem('blox_notif') !== 'false')
  }, [])

  // ¿Jugador de club? → habilita el acceso a "Marcas del plantel" (ranking).
  useEffect(() => {
    void supabase.rpc('player_has_club', { p_token: params.token }).then(({ data }) => {
      setIsClubPlayer(data === true)
    })
  }, [supabase, params.token])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  // Sin sesión (recién cerró sesión o expiró): mostrar el login, no un error.
  // StudentAuthScreen con token detecta si la cuenta existe (login) o si es
  // primera vez (crear contraseña) — mismo flujo que la invitación por mail.
  if (state.status === 'unauthenticated') {
    return <StudentAuthScreen token={params.token} onSuccess={reload} />
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-(color:--app-text-muted)">No se pudo cargar tu perfil.</p>
      </div>
    )
  }

  const { profile } = state
  const initials = profile.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setUploadError('Solo se permiten imágenes'); return }
    if (file.size > 5 * 1024 * 1024) { setUploadError('La imagen debe pesar menos de 5 MB'); return }
    setUploading(true)
    setUploadError(null)
    try {
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `avatars/${profile.id}.${ext}`
      const { error: uploadErr } = await supabase.storage
        .from('avatars').upload(path, file, { upsert: true, contentType: file.type })
      if (uploadErr) throw uploadErr
      // Cache-busting: el publicUrl es estable (mismo path con upsert), así que
      // le agregamos un query param para forzar que el navegador recargue la nueva foto.
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
      const bustedUrl = `${publicUrl}?v=${Date.now()}`

      // Guardar la URL por RPC (resuelve el cliente por token). Fallback al
      // update directo si el RPC aún no está desplegado → no rompe la subida.
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('update_client_avatar', {
        p_token:      profile.client_token,
        p_avatar_url: bustedUrl,
      })
      const rpcMissing = !!rpcErr && /update_client_avatar|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')
      if (rpcMissing) {
        const { error: dbErr } = await supabase
          .from('clients').update({ avatar_url: bustedUrl }).eq('id', profile.id)
        if (dbErr) throw dbErr
      } else if (rpcErr) {
        throw rpcErr
      } else if (!(rpcRes as { ok?: boolean } | null)?.ok) {
        throw new Error('No se pudo actualizar la foto')
      }

      await reload()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[avatar] upload error:', msg)
      setUploadError(`No se pudo subir la imagen: ${msg}`)
    } finally {
      setUploading(false)
    }
  }

  async function handleLogoutConfirmed() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    setShowLogoutConfirm(false)
    // Re-evaluar la sesión: sin sesión → estado 'unauthenticated' → pantalla de login.
    await reload()
    setLoggingOut(false)
  }

  function toggleNotif() {
    const next = !notif
    setNotif(next)
    localStorage.setItem('blox_notif', String(next))
  }

  const MENU = [
    ...(isClubPlayer
      ? [{
          icon: Medal,
          iconBg: 'bg-emerald-50',
          iconColor: 'text-emerald-600',
          label: 'Marcas del plantel',
          sublabel: 'Ranking del club y validaciones',
          href: `/c/${profile.client_token}/marcas`,
        }]
      : []),
    {
      icon: Trophy,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-500',
      label: 'Mis marcas',
      sublabel: 'PRs, 1RM y marcas personales',
      href: `/c/${profile.client_token}/perfil/fuerza-base`,
    },
    {
      icon: User,
      iconBg: 'bg-gray-100',
      iconColor: 'text-gray-500',
      label: 'Información personal',
      sublabel: 'Nombre, teléfono y más',
      href: `/c/${profile.client_token}/perfil/informacion`,
    },
    {
      icon: Lock,
      iconBg: 'bg-red-50',
      iconColor: 'text-red-400',
      label: 'Privacidad y datos',
      sublabel: 'Contraseña y seguridad',
      href: `/c/${profile.client_token}/perfil/contrasena`,
    },
  ]

  return (
    <div
      className="min-h-screen pb-8"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-4 pt-10"
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Mi perfil</p>
      </div>

      {/* ── Hero del perfil ─────────────────────────────────────────────────── */}
      <div className="mx-4 mb-4 overflow-hidden rounded-2xl border border-(color:--app-border) bg-(--app-surface)">
        {/* Gradient accent bar */}
        <div
          className="h-1.5 w-full"
          style={{ background: 'linear-gradient(90deg, var(--app-accent), #72e0a0)' }}
        />
        <div className="flex items-center gap-4 px-4 py-5">
          {/* Avatar con upload */}
          <button
            className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-2xl focus:outline-none"
            style={{ background: '#1a1a1a' }}
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Cambiar foto"
          >
            {profile.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.name}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-xl font-black text-white"
                style={{ background: 'linear-gradient(135deg, #1a3829, var(--app-accent))' }}>
                {initials}
              </span>
            )}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              </div>
            )}
            {/* Badge cámara — indica que se puede cargar/cambiar la foto */}
            <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-(--app-accent) shadow-sm">
              <Camera className="size-3 text-white" strokeWidth={2.25} />
            </div>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />

          <div className="flex-1 min-w-0">
            <p className="truncate text-[19px] font-black text-(color:--app-text)">{profile.name}</p>
            <p className="truncate text-[13px] text-(color:--app-text-muted)">
              {profile.email ?? 'Sin email registrado'}
            </p>
            {uploadError && (
              <p className="mt-1 text-[11px] text-red-500">{uploadError}</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Modo noche ──────────────────────────────────────────────────────── */}
      <div className="px-4 mb-4">
        <p className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
          Modo noche
        </p>
        <button
          onClick={toggleTheme}
          className="flex w-full items-center gap-3 rounded-2xl border border-(color:--app-border) bg-(--app-surface) px-4 py-4 text-left transition-colors active:bg-(--app-surface-3)"
          aria-pressed={dark}
        >
          <div
            className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-colors duration-300"
            style={{ background: dark ? 'linear-gradient(135deg, #1a3829, #2a6b4a)' : '#eef1fb' }}
          >
            {dark
              ? <Moon className="size-5 text-[#72e0a0]" strokeWidth={1.75} />
              : <Sun className="size-5 text-indigo-400" strokeWidth={1.75} />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-(color:--app-text)">Modo noche</p>
            <p className="text-[12px] text-(color:--app-text-muted)">
              {dark ? 'Activado — descansá tus ojos' : 'Pasá la app a fondo oscuro'}
            </p>
          </div>
          {/* Switch sol → luna */}
          <div
            className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300"
            style={{ backgroundColor: dark ? '#2a6b4a' : '#d1d5db' }}
          >
            <div
              className="absolute top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-transform duration-300"
              style={{ transform: dark ? 'translateX(20px)' : 'translateX(2px)' }}
            >
              {dark
                ? <Moon className="size-3.5 text-[#2a6b4a]" strokeWidth={2.25} />
                : <Sun className="size-3.5 text-amber-400" strokeWidth={2.25} />}
            </div>
          </div>
        </button>
      </div>

      {/* ── Instalar app ────────────────────────────────────────────────────── */}
      <div className="px-4 mb-4">
        <PwaInstallPrompt />
      </div>

      {/* ── Configuración ───────────────────────────────────────────────────── */}
      <div className="px-4 mb-4">
        <p className="mb-2.5 px-1 text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
          Configuración
        </p>

        <div className="overflow-hidden rounded-2xl border border-(color:--app-border) bg-(--app-surface)">
          {/* Notificaciones — toggle */}
          <div className="flex items-center gap-3 px-4 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-yellow-50">
              <Bell className="size-5 text-yellow-500" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-(color:--app-text)">Notificaciones</p>
              <p className="text-[12px] text-(color:--app-text-muted)">Recordatorios de entrenos</p>
            </div>
            <button
              onClick={toggleNotif}
              className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200"
              style={{ backgroundColor: notif ? 'var(--app-accent)' : '#d1d5db' }}
              aria-label={notif ? 'Desactivar notificaciones' : 'Activar notificaciones'}
            >
              <div
                className="absolute top-0.5 h-6 w-6 rounded-full bg-(--app-surface) shadow transition-transform duration-200"
                style={{ transform: notif ? 'translateX(20px)' : 'translateX(2px)' }}
              />
            </button>
          </div>

          {/* Menú items */}
          {MENU.map(({ icon: Icon, iconBg, iconColor, label, sublabel, href }, idx) => (
            <button
              key={label}
              onClick={() => href && router.push(href)}
              disabled={!href}
              className="flex w-full items-center gap-3 border-t border-(color:--app-border-2) px-4 py-4 text-left transition-colors hover:bg-(--app-bg) active:bg-(--app-surface-3) disabled:cursor-default"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}>
                <Icon className={`size-5 ${iconColor}`} strokeWidth={1.75} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-(color:--app-text)">{label}</p>
                {sublabel && <p className="text-[12px] text-(color:--app-text-muted)">{sublabel}</p>}
              </div>
              {href && <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />}
            </button>
          ))}
        </div>
      </div>

      {/* ── Feedback ────────────────────────────────────────────────────────── */}
      <div className="px-4 mb-4">
        <button
          onClick={() => setFeedbackOpen(true)}
          className="flex w-full items-center gap-3 rounded-2xl border border-(color:--app-border) bg-(--app-surface) px-4 py-4 text-left transition-colors hover:bg-(--app-bg) active:bg-(--app-surface-3)"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-(--app-accent-soft)">
            <MessageSquareHeart className="size-5 text-(color:--app-accent-fg)" strokeWidth={1.75} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-(color:--app-text)">Enviar feedback</p>
            <p className="text-[12px] text-(color:--app-text-muted)">Contanos qué mejorarías de la app</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
        </button>
      </div>

      {/* ── Cerrar sesión ───────────────────────────────────────────────────── */}
      <div className="px-4 mb-5">
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-100 bg-(--app-surface) py-4 text-[14px] font-semibold text-red-500 transition-colors hover:bg-red-50 active:bg-red-100"
        >
          <LogOut className="size-4" strokeWidth={2} />
          Cerrar sesión
        </button>
      </div>

      {/* ── Modal confirmación logout ────────────────────────────────────────── */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => !loggingOut && setShowLogoutConfirm(false)}
          />
          <div className="relative w-full max-w-[320px] overflow-hidden rounded-2xl bg-(--app-surface) shadow-xl">
            <div className="px-6 pb-2 pt-6 text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-red-50">
                <span className="text-[22px]">👋</span>
              </div>
              <p className="text-[17px] font-black text-(color:--app-text)">¿Cerrar sesión?</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-(color:--app-text-muted)">
                Vas a tener que volver a ingresar con tu email y contraseña.
              </p>
            </div>
            <div className="flex flex-col gap-2 px-6 pb-6 pt-4">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogoutConfirmed}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-[14px] font-bold text-white transition-colors active:bg-red-700 disabled:opacity-60"
              >
                {loggingOut
                  ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  : 'Sí, cerrar sesión'}
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="flex h-12 w-full items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) text-[14px] font-semibold text-(color:--app-text) transition-colors active:bg-(--app-surface-3) disabled:opacity-60"
              >
                No, quedarme
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Versión ─────────────────────────────────────────────────────────── */}
      <p className="text-center text-[11px] text-(color:--app-text-faint)">BLOX v1.0 · Hecho en LATAM 🌎</p>

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} source="athlete" />
    </div>
  )
}
