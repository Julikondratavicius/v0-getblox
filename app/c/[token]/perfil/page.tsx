'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ChevronRight, LogOut } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

export default function PerfilPage() {
  const router = useRouter()
  const { state, supabase, reload } = useStudentProfile()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [notif, setNotif] = useState(true)

  useEffect(() => {
    setNotif(localStorage.getItem('blox_notif') !== 'false')
  }, [])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-[#8f8e8b]">No se pudo cargar tu perfil.</p>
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
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
      await supabase.from('clients').update({ avatar_url: publicUrl }).eq('id', profile.id)
      await reload()
    } catch {
      setUploadError('No se pudo subir la imagen. Intentá de nuevo.')
    } finally {
      setUploading(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.refresh()
  }

  function toggleNotif() {
    const next = !notif
    setNotif(next)
    localStorage.setItem('blox_notif', String(next))
  }

  const MENU = [
    {
      emoji: '🏋️',
      bg: 'bg-amber-50',
      label: 'Fuerza Base',
      sublabel: 'Gestionar mis 1RM',
      href: `/c/${profile.client_token}/perfil/fuerza-base`,
    },
    {
      emoji: '👤',
      bg: 'bg-gray-100',
      label: 'Información personal',
      sublabel: 'Nombre, teléfono y más',
      href: `/c/${profile.client_token}/perfil/informacion`,
    },
    {
      emoji: '🔒',
      bg: 'bg-red-50',
      label: 'Privacidad y datos',
      sublabel: null,
      href: `/c/${profile.client_token}/perfil/contrasena`,
    },
    {
      emoji: '❓',
      bg: 'bg-rose-50',
      label: 'Ayuda y soporte',
      sublabel: null,
      href: null,
    },
  ]

  return (
    <div className="min-h-screen pb-24 pt-7">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="mb-5 px-5">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#8f8e8b]">
          Mi perfil
        </p>
      </div>

      {/* ── Avatar + nombre ─────────────────────────────────────────────────── */}
      <div className="mx-4 mb-6 flex items-center gap-4 rounded-2xl border border-[#edece7] bg-white px-4 py-5">
        <button
          className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#1a1a1a] focus:outline-none"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Cambiar foto"
        >
          {profile.avatar_url ? (
            <Image src={profile.avatar_url} alt={profile.name} fill className="object-cover" unoptimized />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xl font-bold text-white">
              {initials}
            </span>
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            </div>
          )}
          {/* Indicador verde (online) */}
          <div className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white bg-[#2a6b4a]" />
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />

        <div className="flex-1 min-w-0">
          <p className="truncate text-[18px] font-bold text-[#302f2b]">{profile.name}</p>
          <p className="truncate text-[13px] text-[#8f8e8b]">
            {profile.email ?? 'Sin email registrado'}
          </p>
          {uploadError && (
            <p className="mt-1 text-[11px] text-red-500">{uploadError}</p>
          )}
        </div>
      </div>

      {/* ── Configuración ───────────────────────────────────────────────────── */}
      <div className="px-4 mb-5">
        <p className="mb-3 px-1 text-[11px] font-bold uppercase tracking-widest text-[#8f8e8b]">
          Configuración
        </p>

        <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
          {/* Notificaciones — con toggle */}
          <div className="flex items-center gap-4 px-4 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-yellow-50 text-xl">
              🔔
            </div>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-[#302f2b]">Notificaciones</p>
              <p className="text-[12px] text-[#8f8e8b]">Recordatorios de entrenos</p>
            </div>
            <button
              onClick={toggleNotif}
              className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
              style={{ backgroundColor: notif ? '#2a6b4a' : '#d1d5db' }}
              aria-label={notif ? 'Desactivar notificaciones' : 'Activar notificaciones'}
            >
              <div
                className="absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform"
                style={{ transform: notif ? 'translateX(20px)' : 'translateX(2px)' }}
              />
            </button>
          </div>

          {/* Resto de ítems */}
          {MENU.map(({ emoji, bg, label, sublabel, href }) => (
            <button
              key={label}
              onClick={() => href && router.push(href)}
              disabled={!href}
              className="flex w-full items-center gap-4 border-t border-[#edece7] px-4 py-4 text-left transition-colors hover:bg-[#fafaf8] active:bg-[#f3f4f2] disabled:cursor-default"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xl ${bg}`}>
                {emoji}
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-[#302f2b]">{label}</p>
                {sublabel && <p className="text-[12px] text-[#8f8e8b]">{sublabel}</p>}
              </div>
              {href && <ChevronRight className="size-4 shrink-0 text-[#c0bfbc]" />}
            </button>
          ))}
        </div>
      </div>

      {/* ── Cerrar sesión ───────────────────────────────────────────────────── */}
      <div className="px-4 mb-6">
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-100 bg-white py-4 text-[15px] font-semibold text-red-500 transition-colors hover:bg-red-50 active:bg-red-100"
        >
          <LogOut className="size-4" strokeWidth={2} />
          Cerrar sesión
        </button>
      </div>

      {/* ── Versión ─────────────────────────────────────────────────────────── */}
      <p className="text-center text-[12px] text-[#c0bfbc]">BloxApp v1.0</p>
    </div>
  )
}
