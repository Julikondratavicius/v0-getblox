'use client'

import { useRef, useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Loader2, Share2, Download, Link, MessageCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import confetti from 'canvas-confetti'
import { AthleteCard } from '@/app/athletes/components/card/AthleteCard'
import type { AthleteCardProps } from '@/app/athletes/components/card/AthleteCard'
import { generateCardPng, downloadBlob } from '@/lib/athletes/export/generateCard'
import { easing } from '@/lib/athletes/motion/easing'
import { dur } from '@/lib/athletes/motion/duration'
import { analytics } from '@/lib/analytics'

interface Props {
  pr: { id: string; value: number; achievedAt: string }
  movement: { name: string; measurement: string; category: string; slug: string }
  athlete: { id: string; full_name: string | null; username: string | null; avatar_url: string | null; location: string | null }
  historyValues: number[]
  previousValue?: number
}

const CARD_W = 1080 * 0.32   // 345.6
const CARD_H = 1920 * 0.32   // 614.4

export function CardClient({ pr, movement, athlete, historyValues, previousValue }: Props) {
  const router = useRouter()
  const exportRef = useRef<HTMLDivElement>(null)
  const [animated, setAnimated] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const prefersReduced = useReducedMotion()

  const name = athlete.full_name ?? athlete.username ?? 'Atleta'
  const username = athlete.username ?? ''
  const profileUrl = `https://athletes.getblox.io/${username}`
  const isHyrox = movement.slug === 'hyrox-total'
  const template: 'strength' | 'hyrox' = isHyrox ? 'hyrox' : 'strength'
  const filename = `pr-${movement.name.toLowerCase().replace(/\s+/g, '-')}.png`

  const sharedProps = {
    athleteName: name,
    username,
    location: athlete.location,
    achievedAt: pr.achievedAt,
    isNewPR: true,
    previousValue,
    history: historyValues,
  }

  const cardProps: AthleteCardProps = isHyrox
    ? { type: 'hyrox', totalSeconds: pr.value, ...sharedProps }
    : {
        type: 'strength',
        movementName: movement.name,
        value: pr.value,
        measurement: movement.measurement as 'weight_kg' | 'time_seconds' | 'reps',
        ...sharedProps,
      }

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
    }, 400)
    return () => clearTimeout(t)
  }, [])

  // Trackear vista de tarjeta al montar
  useEffect(() => {
    analytics.cardViewed(pr.id, template)
  }, [pr.id, template])

  async function buildBlob(): Promise<Blob | null> {
    if (!exportRef.current) return null
    return generateCardPng(exportRef.current)
  }

  async function handleInstagram() {
    setExporting(true)
    try {
      const blob = await buildBlob()
      if (!blob) return
      const file = new File([blob], filename, { type: 'image/png' })
      analytics.cardShared(pr.id, template, 'instagram')

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Mi PR en Blox Athletes' })
      } else {
        // Fallback: download + deep link
        downloadBlob(blob, filename)
        setTimeout(() => {
          window.location.href = 'instagram://story-camera'
        }, 800)
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') console.error('Export error:', e)
    } finally {
      setExporting(false)
    }
  }

  async function handleDownload() {
    setExporting(true)
    try {
      const blob = await buildBlob()
      if (!blob) return
      downloadBlob(blob, filename)
      analytics.cardShared(pr.id, template, 'download')
    } catch (e) {
      console.error('Download error:', e)
    } finally {
      setExporting(false)
    }
  }

  async function handleWhatsApp() {
    analytics.cardShared(pr.id, template, 'whatsapp')
    const text = encodeURIComponent(`🏋️ Logré un nuevo PR. Mirá mi perfil: ${profileUrl}`)
    window.open(`https://wa.me/?text=${text}`, '_blank')
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(profileUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      analytics.cardShared(pr.id, template, 'link')
    } catch {
      // Fallback: select text in a temp input
      const inp = document.createElement('input')
      inp.value = profileUrl
      document.body.appendChild(inp)
      inp.select()
      document.execCommand('copy')
      document.body.removeChild(inp)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const cardInitial = prefersReduced
    ? { opacity: 0 }
    : { opacity: 0, y: 20 }
  const cardAnimate = prefersReduced
    ? { opacity: 1 }
    : { opacity: 1, y: 0 }

  return (
    <div className="flex min-h-screen flex-col items-center px-4 pb-12 pt-8">
      {/* Nav */}
      <div className="mb-6 flex w-full max-w-[420px] items-center justify-between">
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

      {/* Card preview */}
      <motion.div
        initial={cardInitial}
        animate={cardAnimate}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        style={{
          width: CARD_W,
          height: CARD_H,
          borderRadius: 24,
          overflow: 'hidden',
          boxShadow: '0 0 60px rgba(42,107,74,0.25)',
          flexShrink: 0,
        }}
      >
        <AthleteCard {...cardProps} animated={animated} forExport={false} />
      </motion.div>

      {/* Hidden full-res card for export */}
      <div style={{ position: 'fixed', top: -9999, left: -9999, pointerEvents: 'none' }}>
        <div ref={exportRef}>
          <AthleteCard {...cardProps} animated={false} forExport />
        </div>
      </div>

      {/* Primary CTA */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: dur.base, delay: 0.5, ease: easing.out }}
        className="mt-8 w-full max-w-[420px]"
      >
        <button
          onClick={handleInstagram}
          disabled={exporting}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[14px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-60"
          style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
        >
          {exporting ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <>
              <Share2 className="size-4" />
              Compartir en historia de Instagram
            </>
          )}
        </button>
      </motion.div>

      {/* Secondary actions */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: dur.base, delay: 0.65, ease: easing.out }}
        className="mt-3 flex w-full max-w-[420px] gap-2"
      >
        <button
          onClick={handleCopyLink}
          className="flex flex-1 items-center justify-center gap-2 rounded-[12px] border py-3 text-[13px] font-medium transition-all active:scale-[0.97]"
          style={{
            borderColor: 'var(--color-ath-border)',
            background: 'var(--color-ath-surface-2)',
            color: copied ? 'var(--color-ath-positive)' : 'var(--color-ath-text-2)',
          }}
        >
          <Link className="size-4" />
          {copied ? 'Copiado' : 'Copiar link'}
        </button>

        <button
          onClick={handleDownload}
          disabled={exporting}
          className="flex flex-1 items-center justify-center gap-2 rounded-[12px] border py-3 text-[13px] font-medium transition-all active:scale-[0.97] disabled:opacity-50"
          style={{
            borderColor: 'var(--color-ath-border)',
            background: 'var(--color-ath-surface-2)',
            color: 'var(--color-ath-text-2)',
          }}
        >
          <Download className="size-4" />
          Descargar
        </button>

        <button
          onClick={handleWhatsApp}
          className="flex flex-1 items-center justify-center gap-2 rounded-[12px] border py-3 text-[13px] font-medium transition-all active:scale-[0.97]"
          style={{
            borderColor: 'var(--color-ath-border)',
            background: 'var(--color-ath-surface-2)',
            color: 'var(--color-ath-text-2)',
          }}
        >
          <MessageCircle className="size-4" />
          WhatsApp
        </button>
      </motion.div>

      {/* Profile preview teaser */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: dur.base, delay: 0.85, ease: easing.out }}
        className="mt-8 w-full max-w-[420px]"
      >
        <p
          className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em]"
          style={{ color: 'var(--color-ath-text-3)' }}
        >
          Así ve tu perfil quien hace click:
        </p>
        <button
          onClick={() => window.open(profileUrl, '_blank')}
          className="flex w-full items-center justify-between rounded-[12px] border px-4 py-3 transition-all active:scale-[0.99]"
          style={{
            borderColor: 'var(--color-ath-border)',
            background: 'var(--color-ath-surface-2)',
          }}
        >
          <span className="text-[13px]" style={{ color: 'var(--color-ath-text-2)' }}>
            {profileUrl.replace('https://', '')}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-ath-brand-light)' }}>
            Ver →
          </span>
        </button>
      </motion.div>
    </div>
  )
}
