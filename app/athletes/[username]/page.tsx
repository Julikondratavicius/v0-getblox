import { redirect, notFound } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { MapPin } from 'lucide-react'

const DISCIPLINE_LABELS: Record<string, string> = {
  crossfit: 'CrossFit',
  hyrox: 'HYROX',
  weightlifting: 'Halterofilia',
  trail: 'Trail Running',
  triathlon: 'Triatlón',
  ocr: 'OCR',
  other: 'Otra',
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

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

  if (!athlete) notFound()

  const name = athlete.full_name ?? athlete.username ?? username
  const initials = getInitials(name)
  const disciplineLabel = athlete.discipline ? DISCIPLINE_LABELS[athlete.discipline] ?? null : null

  const safeAvatarUrl =
    athlete.avatar_url && /^https:\/\/.+/.test(athlete.avatar_url)
      ? athlete.avatar_url
      : null

  // TODO: fetch real PRs and results when tables exist
  const stats = [
    { value: '—', label: 'MEJOR PR' },
    { value: '—', label: 'HYROX' },
    { value: '—', label: 'BENCHMARK' },
  ]
  const results: { event: string; result: string; badge?: string }[] = []

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-[480px]">
        {/* Profile card */}
        <div
          className="overflow-hidden rounded-[20px] border p-6"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
            boxShadow: '0 0 40px rgba(42,107,74,0.08)',
          }}
        >
          {/* Header: avatar + name + URL */}
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              {safeAvatarUrl ? (
                <img
                  src={safeAvatarUrl}
                  alt=""
                  className="size-14 rounded-full object-cover"
                  style={{ border: '2px solid var(--color-ath-brand)' }}
                  referrerPolicy="no-referrer"
                  crossOrigin="anonymous"
                />
              ) : (
                <div
                  className="flex size-14 shrink-0 items-center justify-center rounded-full text-[18px] font-semibold"
                  style={{
                    background: 'var(--color-ath-brand)',
                    color: '#F0F2EF',
                  }}
                >
                  {initials}
                </div>
              )}
              <div>
                <h1 className="text-[20px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
                  {name}
                </h1>
                {athlete.location && (
                  <span className="flex items-center gap-1 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
                    <MapPin className="size-3" />
                    {athlete.location}
                  </span>
                )}
              </div>
            </div>
            {/* URL badge */}
            <span
              className="mt-1 shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{
                borderColor: 'var(--color-ath-border-strong)',
                color: 'var(--color-ath-text-2)',
                background: 'var(--color-ath-surface-2)',
              }}
            >
              blox.io/atleta/{athlete.username}
            </span>
          </div>

          {/* Discipline pills */}
          {disciplineLabel && (
            <div className="mb-5 flex flex-wrap gap-2">
              <span
                className="rounded-full border px-3 py-1 text-[12px] font-medium"
                style={{
                  borderColor: 'var(--color-ath-border-strong)',
                  color: 'var(--color-ath-brand-light)',
                  background: 'var(--color-ath-brand-soft)',
                }}
              >
                {disciplineLabel}
              </span>
            </div>
          )}

          {/* Stats hero — 3 cards */}
          <div className="mb-5 grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-[14px] border px-3 py-4 text-center"
                style={{
                  background: 'var(--color-ath-surface-2)',
                  borderColor: 'var(--color-ath-border)',
                }}
              >
                <div
                  className="text-[22px] font-semibold leading-none"
                  style={{ color: 'var(--color-ath-brand-light)', letterSpacing: '-0.02em' }}
                >
                  {s.value}
                </div>
                <div
                  className="mt-2 text-[10px] font-semibold uppercase tracking-[0.10em]"
                  style={{ color: 'var(--color-ath-text-3)' }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Results list */}
          {results.length > 0 ? (
            <div
              className="rounded-[14px] border"
              style={{
                borderColor: 'var(--color-ath-border-subtle)',
              }}
            >
              {results.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-4 py-3"
                  style={{
                    borderBottom: i < results.length - 1 ? '1px solid var(--color-ath-border-subtle)' : 'none',
                  }}
                >
                  <span className="text-[14px]" style={{ color: 'var(--color-ath-text-2)' }}>
                    {r.event}
                  </span>
                  <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
                    {r.result}
                    {r.badge && (
                      <span className="ml-2 text-[12px] font-medium" style={{ color: 'var(--color-ath-positive)' }}>
                        {r.badge}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="rounded-[14px] border px-4 py-5 text-center"
              style={{ borderColor: 'var(--color-ath-border-subtle)' }}
            >
              <p className="text-[13px]" style={{ color: 'var(--color-ath-text-muted)' }}>
                Todavía no hay marcas registradas
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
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
