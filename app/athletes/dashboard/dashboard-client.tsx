'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { LogOut, UserCircle, MapPin, Copy, Check, Settings, Instagram, Plus, ChevronRight } from 'lucide-react'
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
    if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
    if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
    return `${s}s`
  }
  return String(value)
}

export type PR = {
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
  const profileUrl = `https://athletes.getblox.io/${username}`
  const disciplineLabel = athlete.discipline ? DISCIPLINE_LABELS[athlete.discipline] : null

  async function handleCopyUrl() {
    await navigator.clipboard.writeText(profileUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleShareProfile() {
    if (typeof navigator.share === 'function') {
      await navigator.share({ url: profileUrl, title: `Perfil de ${name} en Blox Athletes` })
    } else {
      handleCopyUrl()
    }
  }

  return (
    <div className="flex min-h-screen flex-col" style={{ paddingBottom: 100 }}>
      {/* Nav */}
      <div
        className="sticky top-0 z-10 flex items-center justify-between border-b px-4 py-3"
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
            aria-label="Configuración"
          >
            <Settings className="size-4" />
          </button>
          <SignOutDrawer>
            <button className="flex h-10 w-10 items-center justify-center rounded-[8px] transition-opacity hover:opacity-70" style={{ color: 'var(--color-ath-text-3)' }} aria-label="Cerrar sesión">
              <LogOut className="size-4" />
            </button>
          </SignOutDrawer>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[480px] px-4 pt-6">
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

        {/* Share profile banner */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.08 }}
          className="mb-5 overflow-hidden rounded-[16px] border"
          style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
        >
          <div className="px-4 pt-4 pb-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.10em] mb-1" style={{ color: 'var(--color-ath-text-3)' }}>
              Tu perfil público
            </p>
            <p className="text-[13px] font-medium" style={{ color: 'var(--color-ath-brand-light)' }}>
              athletes.getblox.io/{username}
            </p>
          </div>
          <div className="flex border-t" style={{ borderColor: 'var(--color-ath-border-subtle)' }}>
            <button
              onClick={handleCopyUrl}
              className="flex h-11 flex-1 items-center justify-center gap-2 text-[13px] font-medium transition-opacity hover:opacity-70 border-r"
              style={{ color: copied ? 'var(--color-ath-positive)' : 'var(--color-ath-text-2)', borderColor: 'var(--color-ath-border-subtle)' }}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? 'Copiado' : 'Copiar link'}
            </button>
            <button
              onClick={handleShareProfile}
              className="flex h-11 flex-1 items-center justify-center gap-2 text-[13px] font-medium transition-opacity hover:opacity-70"
              style={{ color: 'var(--color-ath-text-2)' }}
            >
              <Instagram className="size-3.5" />
              Compartir
            </button>
          </div>
        </motion.div>

        {/* PRs header */}
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.12 }}
          className="mb-3 flex items-center justify-between"
        >
          <div>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--color-ath-text)' }}>Mis marcas</h2>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--color-ath-text-3)' }}>
              Tocá una para generar tu tarjeta de IG
            </p>
          </div>
          <span className="text-[13px] font-medium" style={{ color: 'var(--color-ath-text-3)' }}>
            <NumberFlow value={prs.length} /> PR{prs.length !== 1 ? 's' : ''}
          </span>
        </motion.div>

        {/* PRs list */}
        {prs.length > 0 ? (
          <motion.div
            variants={staggerList} initial="hidden" animate="visible"
            className="rounded-[16px] border overflow-hidden mb-4"
            style={{ borderColor: 'var(--color-ath-border)' }}
          >
            {prs.map((pr, i) => (
              <motion.button
                key={pr.id}
                variants={staggerItem}
                onClick={() => router.push(`/card/${pr.id}`)}
                className="flex w-full items-center justify-between px-4 py-4 transition-colors active:bg-white/5"
                style={{
                  borderBottom: i < prs.length - 1 ? '1px solid var(--color-ath-border-subtle)' : 'none',
                  background: 'var(--color-ath-surface)',
                }}
              >
                <div className="text-left">
                  <div className="text-[14px] font-medium" style={{ color: 'var(--color-ath-text)' }}>
                    {pr.athlete_movements?.name ?? 'Ejercicio'}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Instagram className="size-3" style={{ color: 'var(--color-ath-brand-light)' }} />
                    <span className="text-[11px]" style={{ color: 'var(--color-ath-brand-light)' }}>
                      Generar tarjeta
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-[16px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
                    {pr.athlete_movements ? formatValue(pr.value, pr.athlete_movements.measurement) : pr.value}
                  </div>
                  <ChevronRight className="size-4" style={{ color: 'var(--color-ath-text-3)' }} />
                </div>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div
            variants={fadeUp} initial="hidden" animate="visible" transition={{ delay: 0.16 }}
            className="rounded-[16px] border p-8 text-center mb-4"
            style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
          >
            <p className="text-[14px] font-medium" style={{ color: 'var(--color-ath-text-2)' }}>
              Todavía no tenés marcas.
            </p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>
              Cargá la primera y compartila en Instagram.
            </p>
          </motion.div>
        )}
      </div>

      {/* FAB — agregar PR */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.3 }}
        onClick={() => router.push('/pr/new')}
        className="fixed bottom-6 right-4 flex h-14 items-center gap-2 rounded-full px-5 text-[14px] font-semibold shadow-lg transition-all active:scale-[0.96]"
        style={{
          background: 'var(--color-ath-brand)',
          color: '#F0F2EF',
          boxShadow: '0 4px 24px rgba(42,107,74,0.45)',
        }}
      >
        <Plus className="size-5" />
        Cargar marca
      </motion.button>
    </div>
  )
}
