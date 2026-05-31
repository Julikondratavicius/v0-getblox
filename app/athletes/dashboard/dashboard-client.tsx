'use client'

import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { LogOut, ExternalLink, UserCircle } from 'lucide-react'

interface Athlete {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
  email: string
  discipline: string | null
  location: string | null
}

export function AthleteDashboardClient({
  user,
  athlete,
}: {
  user: User
  athlete: Athlete | null
}) {
  const router = useRouter()
  const name =
    athlete?.full_name ??
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    'Atleta'
  const avatarUrl =
    athlete?.avatar_url ?? user.user_metadata?.avatar_url ?? null
  const username = athlete?.username

  async function handleSignOut() {
    const supabase = createBrowserSupabase()
    await supabase.auth.signOut()
    router.replace('/athletes/login')
  }

  return (
    <div className="min-h-screen bg-[#0c0c0a] px-4 py-8">
      <div className="mx-auto max-w-[600px]">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-[20px] font-semibold text-white">
            Blox <span className="text-[#4db87a]">Athletes</span>
          </h1>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] text-[#8f8e8b] transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="size-4" />
            Salir
          </button>
        </div>

        {/* Greeting card */}
        <div
          className="mb-6 rounded-2xl border p-6"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={name}
                className="size-14 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex size-14 items-center justify-center rounded-full bg-[#4db87a]/20">
                <UserCircle className="size-8 text-[#4db87a]" />
              </div>
            )}
            <div>
              <h2 className="text-[22px] font-medium text-white">
                Hola, {name.split(' ')[0]}
              </h2>
              <p className="text-[14px] text-[#8f8e8b]">
                Bienvenido a tu perfil de atleta
              </p>
            </div>
          </div>
        </div>

        {/* Profile URL */}
        <div
          className="mb-6 rounded-2xl border p-6"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <h3 className="mb-3 text-[15px] font-medium text-white">
            Tu URL pública
          </h3>
          {username ? (
            <a
              href={`/athletes/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-mono text-[14px] text-[#4db87a] transition-opacity hover:opacity-80"
            >
              athletes.getblox.io/{username}
              <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <div>
              <p className="font-mono text-[14px] text-[#5a5a56]">
                athletes.getblox.io/
                <span className="text-[#8f8e8b]">???</span>
              </p>
              <p className="mt-2 text-[13px] text-[#8f8e8b]">
                Todavía no elegiste tu nombre de usuario. Próximamente vas a
                poder configurarlo acá.
              </p>
            </div>
          )}
        </div>

        {/* Placeholder sections */}
        <div
          className="rounded-2xl border p-6"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <h3 className="mb-3 text-[15px] font-medium text-white">
            Próximamente
          </h3>
          <ul className="space-y-2 text-[14px] text-[#8f8e8b]">
            <li className="flex items-center gap-2">
              <span className="text-[#4db87a]">-</span>
              Elegir tu username
            </li>
            <li className="flex items-center gap-2">
              <span className="text-[#4db87a]">-</span>
              Cargar tus marcas personales (PRs)
            </li>
            <li className="flex items-center gap-2">
              <span className="text-[#4db87a]">-</span>
              Configurar tu perfil público
            </li>
            <li className="flex items-center gap-2">
              <span className="text-[#4db87a]">-</span>
              Conectar con coaches certificados
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
