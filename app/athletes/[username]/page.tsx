import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { MapPin } from 'lucide-react'

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params
  return {
    title: `${username} · Blox Athletes`,
    openGraph: {
      images: [`/og/${username}`],
      title: `${username} en Blox Athletes`,
      description: 'Mirá mis marcas y resultados en Blox Athletes.',
    },
    twitter: { card: 'summary_large_image' },
  }
}

const DISCIPLINE_LABELS: Record<string, string> = {
  crossfit: 'CrossFit',
  hyrox: 'HYROX',
  weightlifting: 'Halterofilia',
  trail: 'Trail Running',
  triathlon: 'Triatlón',
  ocr: 'OCR',
  other: 'Otra',
  both: 'CrossFit & HYROX',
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

function formatValue(value: number, measurement: string): string {
  if (measurement === 'weight_kg') return `${value} kg`
  if (measurement === 'reps') return `${value} reps`
  if (measurement === 'time_seconds') {
    const h = Math.floor(value / 3600)
    const m = Math.floor((value % 3600) / 60)
    const s = Math.round(value % 60)
    if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
    if (m > 0 && s > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
    if (m > 0) return `${m}m`
    return `${s}s`
  }
  return String(value)
}

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params

  if (!/^[a-zA-Z0-9_.-]{1,39}$/.test(username)) notFound()

  const supabase = await createServerSupabase()

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, full_name, avatar_url, discipline, location, username')
    .eq('username', username)
    .single()

  if (!athlete) notFound()

  const { data: prs } = await supabase
    .from('personal_records')
    .select('id, value, achieved_at, athlete_movements(name, category, measurement)')
    .eq('athlete_id', athlete.id)
    .order('created_at', { ascending: false })
    .limit(20)

  const name = athlete.full_name ?? athlete.username ?? username
  const initials = getInitials(name)
  const disciplineLabel = athlete.discipline ? DISCIPLINE_LABELS[athlete.discipline] ?? null : null

  const safeAvatarUrl =
    athlete.avatar_url && /^https:\/\/.+/.test(athlete.avatar_url)
      ? athlete.avatar_url
      : null

  // Build top 3 stats from PRs (best per category)
  type PRRow = { id: string; value: number; achieved_at: string; athlete_movements: { name: string; category: string; measurement: string } | null }
  const typedPrs = (prs ?? []) as unknown as PRRow[]

  const bestByCategory = new Map<string, PRRow>()
  for (const pr of typedPrs) {
    if (!pr.athlete_movements) continue
    const cat = pr.athlete_movements.category
    const existing = bestByCategory.get(cat)
    if (!existing || pr.value > existing.value) {
      bestByCategory.set(cat, pr)
    }
  }

  const stats = Array.from(bestByCategory.values())
    .slice(0, 3)
    .map((pr) => ({
      value: formatValue(pr.value, pr.athlete_movements!.measurement),
      label: pr.athlete_movements!.name.toUpperCase(),
    }))

  while (stats.length < 3) {
    stats.push({ value: '—', label: stats.length === 0 ? 'MEJOR PR' : stats.length === 1 ? 'BENCHMARK' : 'RESULTADO' })
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-[480px]">
        <div
          className="overflow-hidden rounded-[20px] border p-6"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
            boxShadow: '0 0 40px rgba(42,107,74,0.08)',
          }}
        >
          {/* Header */}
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
                  style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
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

          {/* Stats hero */}
          <div className="mb-5 grid grid-cols-3 gap-3">
            {stats.map((s, i) => (
              <div
                key={i}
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
          {typedPrs.length > 0 ? (
            <div className="rounded-[14px] border" style={{ borderColor: 'var(--color-ath-border-subtle)' }}>
              {typedPrs.slice(0, 5).map((pr, i) => (
                <div
                  key={pr.id}
                  className="flex items-center justify-between px-4 py-3"
                  style={{
                    borderBottom: i < Math.min(typedPrs.length, 5) - 1 ? '1px solid var(--color-ath-border-subtle)' : 'none',
                  }}
                >
                  <span className="text-[14px]" style={{ color: 'var(--color-ath-text-2)' }}>
                    {pr.athlete_movements?.name ?? 'Ejercicio'}
                  </span>
                  <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>
                    {pr.athlete_movements ? formatValue(pr.value, pr.athlete_movements.measurement) : String(pr.value)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[14px] border px-4 py-5 text-center" style={{ borderColor: 'var(--color-ath-border-subtle)' }}>
              <p className="text-[13px]" style={{ color: 'var(--color-ath-text-muted)' }}>
                Todavía no hay marcas registradas
              </p>
            </div>
          )}
        </div>

        {/* Spacer para que el floating CTA no tape contenido */}
        <div className="h-36" />
      </div>

      {/* Floating CTA — fijo al scroll */}
      <div
        className="fixed bottom-0 left-0 right-0 z-20 flex flex-col items-center px-4 pb-8 pt-4"
        style={{ background: 'linear-gradient(to top, var(--color-ath-bg) 60%, transparent)' }}
      >
        <p className="mb-3 text-center text-[13px] leading-snug" style={{ color: 'var(--color-ath-text-2)' }}>
          ¿Querés tener todo tu historial como atleta en un solo lugar?
        </p>
        <a
          href="/login"
          className="flex h-14 w-full max-w-[480px] items-center justify-center rounded-[12px] text-[15px] font-semibold transition-all active:scale-[0.98]"
          style={{
            background: 'var(--color-ath-brand)',
            color: '#F0F2EF',
            boxShadow: '0 0 32px rgba(42,107,74,0.45)',
          }}
        >
          Reclamá tu URL gratis — athletes.getblox.io
        </a>
        <p className="mt-2 text-[11px]" style={{ color: 'var(--color-ath-text-muted)' }}>
          Sin tarjeta de crédito · Es gratis para siempre
        </p>
      </div>
    </div>
  )
}
