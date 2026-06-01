'use client'

import { useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { Share2, Download, ArrowLeft, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import confetti from 'canvas-confetti'
import { StrengthPRCard } from '@/app/athletes/components/card/StrengthPRCard'
import { captureCardAsPng, shareOrDownload } from '@/lib/athletes/export/generateCard'
import { easing } from '@/lib/athletes/motion/easing'
import { dur } from '@/lib/athletes/motion/duration'

interface Props {
  pr: { id: string; value: number; achievedAt: string }
  movement: { name: string; measurement: string; category: string }
  athlete: { id: string; full_name: string | null; username: string | null; avatar_url: string | null; location: string | null }
}

function formatValue(value: number, measurement: string): { display: number; unit: string } {
  if (measurement === 'weight_kg') return { display: value, unit: 'kg' }
  if (measurement === 'reps') return { display: value, unit: 'reps' }
  if (measurement === 'time_seconds') {
    const m = Math.floor(value / 60)
    const s = Math.round(value % 60)
    return { display: m, unit: `m ${s.toString().padStart(2, '0')}s` }
  }
  return { display: value, unit: '' }
}

export function CardClient({ pr, movement, athlete }: Props) {
  const router = useRouter()
  const cardRef = useRef<HTMLDivElement>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState(false)
  const [animated, setAnimated] = useState(false)

  const { display, unit } = formatValue(pr.value, movement.measurement)
  const name = athlete.full_name ?? athlete.username ?? 'Atleta'
  const username = athlete.username ?? ''

  useEffect(() => {
    const t = setTimeout(() => {
      setAnimated(true)
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.5 },
        colors: ['#2a6b4a', '#3d8f63', '#5DBA84', '#F0F2EF'],
      })
      if (navigator.vibrate) navigator.vibrate([40, 20, 40])
    }, 600)
    return () => clearTimeout(t)
  }, [])

  async function handleShare() {
    if (!exportRef.current) return
    setExporting(true)
    try {
      const dataUrl = await captureCardAsPng(exportRef.current)
      await shareOrDownload(dataUrl, `pr-${movement.name.toLowerCase().replace(/\s+/g, '-')}.png`)
    } catch (e) {
      console.error('Export error:', e)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-8">
      {/* Nav */}
      <div className="mb-8 flex w-full max-w-[420px] items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex h-10 items-center gap-2 text-[14px] transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          <ArrowLeft className="size-4" />
          Volver
        </button>
        <span className="text-[13px] font-semibold" style={{ color: 'var(--color-ath-brand-light)' }}>
          Blox Athletes
        </span>
      </div>

      {/* Label */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: dur.fast, ease: easing.out }}
        className="mb-6 text-center"
      >
        <div
          className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[12px] font-semibold uppercase tracking-[0.10em]"
          style={{ borderColor: 'var(--color-ath-border-strong)', color: 'var(--color-ath-positive)', background: 'rgba(93,186,132,0.08)' }}
        >
          ↑ Nuevo PR confirmado
        </div>
      </motion.div>

      {/* Card preview — scaled to fit */}
      <motion.div
        ref={cardRef}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: dur.slow, ease: easing.out }}
        style={{
          width: 1080 * 0.32,
          height: 1920 * 0.32,
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 0 60px rgba(42,107,74,0.25)',
        }}
      >
        <StrengthPRCard
          movementName={movement.name}
          value={animated ? display : 0}
          unit={unit}
          athleteName={name}
          username={username}
          location={athlete.location}
          achievedAt={pr.achievedAt}
        />
      </motion.div>

      {/* Hidden full-res card for export */}
      <div style={{ position: 'fixed', top: -9999, left: -9999, pointerEvents: 'none' }}>
        <div ref={exportRef}>
          <StrengthPRCard
            movementName={movement.name}
            value={display}
            unit={unit}
            athleteName={name}
            username={username}
            location={athlete.location}
            achievedAt={pr.achievedAt}
            forExport
          />
        </div>
      </div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: dur.base, delay: 0.4, ease: easing.out }}
        className="mt-8 flex flex-col items-center gap-2"
      >
        <div
          className="text-[11px] font-semibold uppercase tracking-[0.10em]"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          {movement.name}
        </div>
        <div
          className="text-[52px] font-light leading-none"
          style={{ color: 'var(--color-ath-text)', letterSpacing: '-0.03em' }}
        >
          {animated ? (
            <NumberFlow
              value={display}
              suffix={` ${unit}`}
              transformTiming={{ duration: 1200, easing: 'cubic-bezier(0.16,1,0.3,1)' }}
            />
          ) : `0 ${unit}`}
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: dur.base, delay: 0.6, ease: easing.out }}
        className="mt-8 flex w-full max-w-[420px] gap-3"
      >
        <button
          onClick={handleShare}
          disabled={exporting}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[12px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-60"
          style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
        >
          {exporting ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <>
              <Share2 className="size-5" />
              Compartir en historia
            </>
          )}
        </button>
        <button
          onClick={handleShare}
          disabled={exporting}
          className="flex h-14 w-14 items-center justify-center rounded-[12px] border transition-all active:scale-[0.98] disabled:opacity-60"
          style={{ borderColor: 'var(--color-ath-border)', background: 'var(--color-ath-surface-2)' }}
        >
          <Download className="size-5" style={{ color: 'var(--color-ath-text-2)' }} />
        </button>
      </motion.div>

      <p className="mt-6 text-center text-[12px]" style={{ color: 'var(--color-ath-text-muted)' }}>
        En iOS y Android se abre directo para compartir en Instagram.
      </p>
    </div>
  )
}
