'use client'

import { useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { LogOut, UserCircle, Link2, MapPin, Copy, Check, ExternalLink } from 'lucide-react'

interface Athlete {
  id: string
  username: string | null
  full_name: string | null
  avatar_url: string | null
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
  const [signingOut, setSigningOut] = useState(false)
  const [copied, setCopied] = useState(false)

  const name = athlete?.full_name ?? user.user_metadata?.full_name ?? user.user_metadata?.name ?? 'Atleta'
  const avatarUrl = athlete?.avatar_url ?? user.user_metadata?.avatar_url ?? null
  const username = athlete?.username
  const profileUrl = username ? `athletes.getblox.io/${username}` : null

  async function handleSignOut() {
    setSigningOut(true)
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )
    await supabase.auth.signOut()
    router.replace('/login')
  }

  async function handleCopyUrl() {
    if (!profileUrl) return
    await navigator.clipboard.writeText(`https://${profileUrl}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-16">
      {/* Nav */}
      <div
        className="fixed left-0 right-0 top-0 z-10 flex items-center justify-between border-b px-6 py-3"
        style={{
          background: 'var(--color-ath-bg)',
          borderColor: 'var(--color-ath-border-subtle)',
        }}
      >
        <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
          Blox Athletes
        </span>
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex items-center gap-1.5 text-[13px] transition-opacity hover:opacity-70 disabled:opacity-40"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          <LogOut className="size-3.5" /> Salir
        </button>
      </div>

      <div className="mt-8 w-full max-w-[440px]">
        {/* Avatar + nombre */}
        <div className="mb-8 flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className="size-16 rounded-full object-cover"
              style={{ border: '2px solid var(--color-ath-brand)' }}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              className="flex size-16 items-center justify-center rounded-full"
              style={{ background: 'var(--color-ath-brand-soft)' }}
            >
              <UserCircle className="size-8" style={{ color: 'var(--color-ath-brand-light)' }} />
            </div>
          )}
          <div>
            <h1 className="text-[22px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
              Hola, {name.split(' ')[0]}
            </h1>
            <p className="text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>{user.email}</p>
          </div>
        </div>

        {/* URL card */}
        <div
          className="mb-6 rounded-[var(--radius-ath-lg)] border p-5"
          style={{
            background: 'var(--color-ath-surface)',
            borderColor: 'var(--color-ath-border)',
          }}
        >
          <div className="mb-2 flex items-center gap-2">
            <Link2 className="size-3.5" style={{ color: 'var(--color-ath-brand-light)' }} />
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.10em]"
              style={{ color: 'var(--color-ath-text-3)' }}
            >
              Tu URL de atleta
            </span>
          </div>
          {profileUrl ? (
            <div className="flex items-center justify-between gap-3">
              <a
                href={`/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-[15px] font-semibold transition-opacity hover:opacity-80"
                style={{ color: 'var(--color-ath-brand-light)' }}
              >
                {profileUrl}
                <ExternalLink className="size-3.5" />
              </a>
              <button
                onClick={handleCopyUrl}
                className="flex items-center gap-1.5 rounded-[var(--radius-ath-sm)] border px-3 py-1.5 text-[12px] font-medium transition-all"
                style={{
                  borderColor: 'var(--color-ath-border)',
                  color: copied ? 'var(--color-ath-positive)' : 'var(--color-ath-text-2)',
                  background: 'var(--color-ath-surface-2)',
                }}
              >
                {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          ) : (
            <div>
              <p className="text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
                athletes.getblox.io/<span style={{ color: 'var(--color-ath-brand-light)' }}>tu-username</span>
              </p>
              <a
                href="/onboarding"
                className="mt-3 inline-flex h-9 items-center rounded-[10px] px-4 text-[13px] font-semibold transition-all"
                style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
              >
                Reclamar mi URL
              </a>
            </div>
          )}
        </div>

        {/* Info pills */}
        {(athlete?.discipline || athlete?.location) && (
          <div className="mb-6 flex flex-wrap gap-2">
            {athlete?.discipline && (
              <span
                className="rounded-full border px-3 py-1 text-[13px] font-medium capitalize"
                style={{
                  color: 'var(--color-ath-brand-light)',
                  background: 'var(--color-ath-brand-soft)',
                  borderColor: 'var(--color-ath-border-strong)',
                }}
              >
                {athlete.discipline}
              </span>
            )}
            {athlete?.location && (
              <span
                className="flex items-center gap-1 rounded-full border px-3 py-1 text-[12px]"
                style={{
                  color: 'var(--color-ath-text-2)',
                  background: 'var(--color-ath-surface-2)',
                  borderColor: 'var(--color-ath-border)',
                }}
              >
                <MapPin className="size-3" /> {athlete.location}
              </span>
            )}
          </div>
        )}

        {/* Coming soon */}
        <div
          className="rounded-[var(--radius-ath-lg)] border p-6 text-center"
          style={{
            background: 'var(--color-ath-brand-soft)',
            borderColor: 'var(--color-ath-border)',
          }}
        >
          <p className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
            Tu perfil está en construcción
          </p>
          <p className="mt-2 text-[13px] leading-relaxed" style={{ color: 'var(--color-ath-text-3)' }}>
            Estamos preparando la carga de PRs, tarjetas compartibles y tu perfil público. Te avisamos cuando esté listo.
          </p>
        </div>
      </div>
    </div>
  )
}
