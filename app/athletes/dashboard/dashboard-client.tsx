'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { LogOut, UserCircle, Link2, MapPin, Copy, Check, Settings, Share2, ExternalLink } from 'lucide-react'
import NumberFlow from '@number-flow/react'
import { motion } from 'framer-motion'
import { SignOutDrawer } from '../components/sign-out-drawer'
import { staggerList, staggerItem, fadeUp } from '@/lib/athletes/motion/variants'

const DISCIPLINE_LABELS: Record<string, string> = {
  crossfit: 'CrossFit', hyrox: 'HYROX', weightlifting: 'Halterofilia',
  trail: 'Trail Running', triathlon: 'Triatlón', ocr: 'OCR', both: 'CrossFit & HYROX',
}

function formatValue(value: number, measurement: string): string {
  if (measurement === 'weight_kg') return `${value} kg`
  if (measurement === 'reps') return `${value} reps`
  if (measurement === 'time_seconds') {
    const h = Math.floor(value / 3600)
    const m = Math.floor((value % 3600) / 60)
    const s = Math.round(value % 60)
    if (h > 0) return `${h}h ${m.toString().padStart(2,'0')}m`
    if (m > 0) return `${m}m ${s.toString().padStart(2,'0')}s`
    return `${s}s`
  }
  return String(value)
}

type PR = {
  id: string
  value: number
  achieved_at: string
  athlete_movements: { name: string; measurement: string; category: string } | null
}

interface Athlete {
  id: string; username: string | null; full_name: string | null
  avatar_url: string | null; discipline: string | null; location: string | null
}

export function AthleteDashboardClient({ athlete, user, prs }: { athlete: Athlete; user: User; prs: PR[] }) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)

  const name = athlete.full_name ?? user.user_metadata?.full_name ?? 'Atleta'
  const avatarUrl = athlete.avatar_url ?? user.user_metadata?.avatar_url ?? null
  const username = athlete.username!
  const profileUrl = `athletes.getblox.io/${username}`
  const disciplineLabel = athlete.discipline ? DISCIPLINE_LABELS[athlete.discipline] : null

  async function handleCopyUrl() {
    await navigator.clipboard.writeText(`https://${profileUrl}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex min-h-screen flex-col px-4 py-8">
      {/* Nav */}
      <div
        className="fixed left-0 right-0 top-0 z-10 flex items-center justify-between border-b px-4 py-3"
        style={{ background: 'var(--color-ath-bg)', borderColor: 'var(--color-ath-border-subtle)' }}
      >
        <span className="text-[14px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
          Blox Athletes
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => router.push('/settings')}
            className="flex h-10 w-10 items-center justify-center rounded-[8px] transition-opacity hover:opacity-70"
            style={{ color: 'var(--color-ath-text-3)' }}
          >
            <Settings className="size-4" />
          </button>
          <SignOutDrawer>
            <button className="flex h-10 items-center gap-1.5 rounded-[8px] px-2 text-[13px] transition-opacity hover:opacity-70" style={{ color: 'var(--color-ath-text-3)' }}>
              <LogOut className="size-3.5" />
            </button>
          </SignOutDrawer>
        </div>
      </div>

      <div className="mx-auto mt-14 w-full max-w-[480px] pt-4">
        {/* Avatar + nombre */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" className="mb-6 flex items-center gap-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="size-16 rounded-full object-cover" style={{ border: '2px solid var(--color-ath-brand)' }} referrerPolicy="no-referrer" />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-full" style={{ background: 'var(--color-ath-brand-soft)' }}>
              <UserCircle className="size-8" style={{ color: 'var(--color-ath-brand-light)' }} />
            </div>
          )}
          <div>
            <h1 className="text-[20px] font-semibold" style={{ letterSpacing: '-0.01em' }}>{name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {disciplineLabel && (
                <span className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium" style={{ borderColor: 'var(--color-ath-border-strong)', color: 'var(--color-ath-brand-light)', background: 'var(--color-ath-brand-soft)' }}>
                  {disciplineLabel}
                </span>
              )}
              {athlete.location && (
                <span className="flex items-center gap-1 text-[12px]" style={{ color: 'var(--color-ath-text-3)' }}>
                  <MapPin className="size-3" />{athlete.location}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* URL card */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible"
          transition={{ delay: 0.1 }}
          className="mb-5 rounded-[14px] border p-4"
          style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
        >
          <div className="mb-2 flex items-center gap-2">
            <Link2 className="size-3.5" style={{ color: 'var(--color-ath-brand-light)' }} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>Tu URL</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <a
              href={`/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-[14px] font-semibold transition-opacity hover:opacity-80"
              style={{ color: 'var(--color-ath-brand-light)' }}
            >
              {profileUrl}
              <ExternalLink className="size-3" />
            </a>
            <button
              onClick={handleCopyUrl}
              className="flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition-all"
              style={{ borderColor: 'var(--color-ath-border)', color: copied ? 'var(--color-ath-positive)' : 'var(--color-ath-text-2)', background: 'var(--color-ath-surface-2)' }}
            >
              {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </motion.div>

        {/* PRs */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible"
          transition={{ delay: 0.15 }}
          className="mb-3 flex items-center justify-between"
        >
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
            Mis marcas
          </h2>
          <span className="text-[11px]" style={{ color: 'var(--color-ath-text-muted)' }}>
            <NumberFlow value={prs.length} /> PR{prs.length !== 1 ? 's' : ''}
          </span>
        </motion.div>

        {prs.length > 0 ? (
          <motion.div
            variants={staggerList} initial="hidden" animate="visible"
            className="rounded-[14px] border overflow-hidden"
            style={{ borderColor: 'var(--color-ath-border)' }}
          >
            {prs.map((pr, i) => (
              <motion.div
                key={pr.id}
                variants={staggerItem}
                className="flex items-center justify-between px-4 py-3.5 transition-colors hover:bg-white/5 cursor-pointer"
                style={{ borderBottom: i < prs.length - 1 ? '1px solid var(--color-ath-border-subtle)' : 'none', background: 'var(--color-ath-surface)' }}
                onClick={() => router.push(`/card/${pr.id}`)}
              >
                <div>
                  <div className="text-[14px] font-medium" style={{ color: 'var(--color-ath-text)' }}>
                    {pr.athlete_movements?.name ?? 'Ejercicio'}
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--color-ath-text-3)' }}>
                    {new Date(pr.achieved_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-[16px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
                    {pr.athlete_movements ? formatValue(pr.value, pr.athlete_movements.measurement) : pr.value}
                  </div>
                  <Share2 className="size-3.5" style={{ color: 'var(--color-ath-text-3)' }} />
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            variants={fadeUp} initial="hidden" animate="visible"
            transition={{ delay: 0.2 }}
            className="rounded-[14px] border p-6 text-center"
            style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
          >
            <p className="text-[14px] font-medium" style={{ color: 'var(--color-ath-text-2)' }}>
              Todavía no tenés marcas.
            </p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
              Cargá la primera.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  )
}
