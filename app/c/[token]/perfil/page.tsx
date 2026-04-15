'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Camera, ChevronRight, KeyRound, LogOut, UserRound } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

export default function PerfilPage() {
  const router = useRouter()
  const { state, supabase, reload } = useStudentProfile()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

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

    // Validar tipo y tamaño
    if (!file.type.startsWith('image/')) {
      setUploadError('Solo se permiten imágenes')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('La imagen debe pesar menos de 5 MB')
      return
    }

    setUploading(true)
    setUploadError(null)

    try {
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `avatars/${profile.id}.${ext}`

      // Subir a Supabase Storage (bucket "avatars" — debe existir)
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type })

      if (uploadErr) throw uploadErr

      // Obtener URL pública
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)

      // Guardar en el perfil
      await supabase
        .from('clients')
        .update({ avatar_url: publicUrl })
        .eq('id', profile.id)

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

  const MENU = [
    {
      icon: UserRound,
      label: 'Información personal',
      sublabel: 'Nombre, teléfono y más',
      href: `/c/${profile.client_token}/perfil/informacion`,
    },
    {
      icon: KeyRound,
      label: 'Editar contraseña',
      sublabel: 'Cambiá tu contraseña de acceso',
      href: `/c/${profile.client_token}/perfil/contrasena`,
    },
  ]

  return (
    <div className="px-4 pb-8 pt-7">
      {/* ── Avatar + nombre ──────────────────────────────────────────────── */}
      <div className="mb-8 flex flex-col items-center">
        {/* Foto con botón de edición */}
        <div className="relative mb-4">
          <button
            className="relative h-24 w-24 overflow-hidden rounded-full bg-[#2a6b4a] focus:outline-none"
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
              <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">
                {initials}
              </span>
            )}
            {/* Overlay al subir */}
            {uploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              </div>
            )}
          </button>

          {/* Botón de cámara */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#2a6b4a] shadow-sm transition-transform active:scale-95"
          >
            <Camera className="size-4 text-white" />
          </button>

          {/* Input oculto */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>

        {uploadError && (
          <p className="mb-2 text-center text-[12px] text-red-500">{uploadError}</p>
        )}

        <p className="text-[20px] font-bold text-[#302f2b]">{profile.name}</p>
        {profile.email && (
          <p className="mt-0.5 text-[13px] text-[#8f8e8b]">{profile.email}</p>
        )}
      </div>

      {/* ── Opciones del menú ────────────────────────────────────────────── */}
      <div className="mb-4 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
        {MENU.map(({ icon: Icon, label, sublabel, href }, i) => (
          <button
            key={href}
            onClick={() => router.push(href)}
            className={`flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-[#fafaf8] active:bg-[#f3f4f2] ${
              i > 0 ? 'border-t border-[#edece7]' : ''
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3f4f2]">
              <Icon className="size-5 text-[#302f2b]" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-[#302f2b]">{label}</p>
              <p className="text-[12px] text-[#8f8e8b]">{sublabel}</p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-[#8f8e8b]" />
          </button>
        ))}
      </div>

      {/* ── Cerrar sesión ───────────────────────────────────────────────── */}
      <button
        onClick={handleLogout}
        className="flex w-full items-center gap-4 rounded-2xl border border-[#edece7] bg-white px-5 py-4 text-left transition-colors hover:bg-[#fff5f5] active:bg-[#fee2e2]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
          <LogOut className="size-5 text-red-500" strokeWidth={1.75} />
        </div>
        <div className="flex-1">
          <p className="text-[14px] font-semibold text-red-500">Cerrar sesión</p>
          <p className="text-[12px] text-[#8f8e8b]">Salir de mi cuenta</p>
        </div>
      </button>
    </div>
  )
}
