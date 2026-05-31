import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { MapPin, Dumbbell, UserCircle } from 'lucide-react'

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params

  // Validar que el username sea alfanumérico + guiones — bloquea traversal y inyecciones
  if (!/^[a-zA-Z0-9_-]{1,39}$/.test(username)) {
    redirect('/login')
  }

  const supabase = await createServerSupabase()

  // Solo seleccionar campos públicos — nunca exponer email ni user_id
  const { data: athlete } = await supabase
    .from('athletes')
    .select('full_name, avatar_url, discipline, location, username')
    .eq('username', username)
    .single()

  if (!athlete) redirect('/login')

  const disciplineLabel =
    athlete.discipline === 'crossfit'
      ? 'CrossFit'
      : athlete.discipline === 'hyrox'
        ? 'Hyrox'
        : athlete.discipline === 'both'
          ? 'CrossFit & Hyrox'
          : null

  // Validar que avatar_url sea una URL HTTPS antes de renderizar
  const safeAvatarUrl =
    athlete.avatar_url &&
    /^https:\/\/.+/.test(athlete.avatar_url)
      ? athlete.avatar_url
      : null

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0c0c0a] px-4 py-12">
      <div className="w-full max-w-[420px]">
        {/* Profile card */}
        <div
          className="overflow-hidden rounded-2xl border"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          {/* Header gradient */}
          <div className="h-24 bg-gradient-to-br from-[#2a6b4a] to-[#1a4030]" />

          <div className="-mt-10 px-6 pb-8">
            {/* Avatar — solo HTTPS, referrerPolicy para no filtrar info del browser */}
            {safeAvatarUrl ? (
              <img
                src={safeAvatarUrl}
                alt=""
                aria-hidden="false"
                className="size-20 rounded-full border-4 border-[#141412] object-cover"
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
              />
            ) : (
              <div className="flex size-20 items-center justify-center rounded-full border-4 border-[#141412] bg-[#4db87a]/20">
                <UserCircle className="size-10 text-[#4db87a]" />
              </div>
            )}

            {/* Name */}
            <h1 className="mt-4 text-[24px] font-semibold text-white">
              {athlete.full_name ?? athlete.username}
            </h1>

            {/* Meta */}
            <div className="mt-2 flex flex-wrap gap-3">
              {disciplineLabel && (
                <span className="flex items-center gap-1.5 text-[13px] text-[#8f8e8b]">
                  <Dumbbell className="size-3.5 text-[#4db87a]" />
                  {disciplineLabel}
                </span>
              )}
              {athlete.location && (
                <span className="flex items-center gap-1.5 text-[13px] text-[#8f8e8b]">
                  <MapPin className="size-3.5 text-[#4db87a]" />
                  {athlete.location}
                </span>
              )}
            </div>

            {/* PRs placeholder */}
            <div
              className="mt-6 rounded-xl border px-4 py-5"
              style={{ borderColor: 'rgba(255,255,255,0.06)' }}
            >
              <p className="text-center text-[13px] text-[#5a5a56]">
                Marcas y resultados próximamente
              </p>
            </div>
          </div>
        </div>

        {/* Powered by */}
        <p className="mt-6 text-center text-[12px] text-[#5a5a56]">
          Perfil en{' '}
          <a
            href="https://getblox.io/atletas"
            className="text-[#4db87a] hover:underline"
          >
            Blox Athletes
          </a>
        </p>
      </div>
    </div>
  )
}
