import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { MapPin, Dumbbell, UserCircle } from 'lucide-react'

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params

  if (!/^[a-zA-Z0-9_.-]{1,39}$/.test(username)) {
    redirect('/login')
  }

  const supabase = await createServerSupabase()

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
        ? 'HYROX'
        : athlete.discipline === 'weightlifting'
          ? 'Halterofilia'
          : athlete.discipline === 'trail'
            ? 'Trail Running'
            : athlete.discipline === 'triathlon'
              ? 'Triatlón'
              : athlete.discipline === 'ocr'
                ? 'OCR'
                : athlete.discipline === 'other'
                  ? 'Otra disciplina'
                  : null

  const safeAvatarUrl =
    athlete.avatar_url && /^https:\/\/.+/.test(athlete.avatar_url)
      ? athlete.avatar_url
      : null

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-[420px]">
        {/* Profile card */}
        <div
          className="overflow-hidden rounded-[var(--radius-ath-xl)] border"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
          }}
        >
          {/* Header gradient */}
          <div
            className="h-24"
            style={{ background: 'linear-gradient(135deg, var(--color-ath-brand), #1a4030)' }}
          />

          <div className="-mt-10 px-6 pb-8">
            {safeAvatarUrl ? (
              <img
                src={safeAvatarUrl}
                alt=""
                className="size-20 rounded-full object-cover"
                style={{ border: '4px solid var(--color-ath-surface)' }}
                referrerPolicy="no-referrer"
                crossOrigin="anonymous"
              />
            ) : (
              <div
                className="flex size-20 items-center justify-center rounded-full"
                style={{
                  border: '4px solid var(--color-ath-surface)',
                  background: 'var(--color-ath-brand-soft)',
                }}
              >
                <UserCircle className="size-10" style={{ color: 'var(--color-ath-brand-light)' }} />
              </div>
            )}

            <h1 className="mt-4 text-[24px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              {athlete.full_name ?? athlete.username}
            </h1>

            <div className="mt-2 flex flex-wrap gap-3">
              {disciplineLabel && (
                <span className="flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--color-ath-text-2)' }}>
                  <Dumbbell className="size-3.5" style={{ color: 'var(--color-ath-brand-light)' }} />
                  {disciplineLabel}
                </span>
              )}
              {athlete.location && (
                <span className="flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--color-ath-text-2)' }}>
                  <MapPin className="size-3.5" style={{ color: 'var(--color-ath-brand-light)' }} />
                  {athlete.location}
                </span>
              )}
            </div>

            {/* PRs placeholder */}
            <div
              className="mt-6 rounded-[var(--radius-ath-md)] border px-4 py-5"
              style={{ borderColor: 'var(--color-ath-border-subtle)' }}
            >
              <p className="text-center text-[13px]" style={{ color: 'var(--color-ath-text-muted)' }}>
                Marcas y resultados próximamente
              </p>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[12px]" style={{ color: 'var(--color-ath-text-muted)' }}>
          Perfil en{' '}
          <a
            href="https://getblox.io/atletas"
            className="hover:underline"
            style={{ color: 'var(--color-ath-brand-light)' }}
          >
            Blox Athletes
          </a>
        </p>
      </div>
    </div>
  )
}
