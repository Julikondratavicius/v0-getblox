'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import confetti from 'canvas-confetti'
import { toPng } from 'html-to-image'
import { Share2, Download, RotateCcw } from 'lucide-react'
import {
  DIVISIONS,
  PODIOS_BA2026,
  estimarPercentil,
  formatTime,
  nivelPara,
  parseTime,
  type Division,
} from '@/lib/rankings-data'
import { BenchmarkDistribution } from '@/components/rankings/benchmark-distribution'

type Resultado = {
  seg:       number
  division:  Division
  percentil: number
  nivel:     ReturnType<typeof nivelPara>
}

function dispararConfetti(fuerte: boolean) {
  const base = { origin: { y: 0.4 }, colors: ['#2a6b4a', '#3db870', '#7cc59a', '#ffffff'] }
  confetti({ ...base, particleCount: fuerte ? 140 : 70, spread: fuerte ? 90 : 60, startVelocity: fuerte ? 45 : 35 })
  if (fuerte) {
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 60, spread: 70, origin: { x: 0, y: 0.5 } }), 150)
    setTimeout(() => confetti({ ...base, particleCount: 60, angle: 120, spread: 70, origin: { x: 1, y: 0.5 } }), 250)
  }
}

export function WhereDoYouRank({
  initialDivision = 'open-h',
  initialTime = '',
}: {
  initialDivision?: Division
  initialTime?: string
}) {
  const [division, setDivision] = React.useState<Division>(initialDivision)
  const [timeStr, setTimeStr] = React.useState(initialTime)
  const [error, setError] = React.useState<string | null>(null)
  const [resultado, setResultado] = React.useState<Resultado | null>(null)
  const [percentilAnim, setPercentilAnim] = React.useState(0)
  const [sharing, setSharing] = React.useState(false)
  const cardRef = React.useRef<HTMLDivElement>(null)

  function calcular(div: Division, str: string) {
    const seg = parseTime(str)
    if (seg === null) {
      setError('Ingresá un tiempo válido. Ej: 1:32:00 o 92:30')
      setResultado(null)
      return
    }
    setError(null)
    const percentil = estimarPercentil(seg, div)
    const nivel = nivelPara(seg, div)
    setResultado({ seg, division: div, percentil, nivel })
    setPercentilAnim(0)
    requestAnimationFrame(() => setTimeout(() => setPercentilAnim(percentil), 200))
    dispararConfetti(percentil >= 75 || nivel.nivel === 'elite')
  }

  // Hidratación desde URL al montar (si vino un tiempo en los params)
  React.useEffect(() => {
    if (initialTime && parseTime(initialTime) !== null) {
      calcular(initialDivision, initialTime)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    calcular(division, timeStr)
  }

  function reset() {
    setResultado(null)
    setTimeStr('')
    setError(null)
  }

  function shareUrl(): string {
    if (typeof window === 'undefined' || !resultado) return ''
    const u = new URL(window.location.origin + '/rankings')
    u.searchParams.set('t', formatTime(resultado.seg))
    u.searchParams.set('div', resultado.division)
    return u.toString()
  }

  async function compartir() {
    if (!cardRef.current || !resultado) return
    setSharing(true)
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true })
      const blob = await (await fetch(dataUrl)).blob()
      const file = new File([blob], 'mi-ranking-hyrox.png', { type: 'image/png' })
      const url = shareUrl()

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Mi ranking Hyrox',
          text: `Estoy en el percentil ${resultado.percentil}% de ${getDivLabel(resultado.division)} en Hyrox. ¿Dónde quedás vos?`,
        })
      } else {
        // Fallback: descargar la imagen + copiar el link
        const a = document.createElement('a')
        a.href = dataUrl
        a.download = 'mi-ranking-hyrox.png'
        a.click()
        if (url) await navigator.clipboard?.writeText(url).catch(() => {})
      }
    } catch {
      /* el usuario canceló o falló la captura — silencioso */
    } finally {
      setSharing(false)
    }
  }

  async function descargar() {
    if (!cardRef.current) return
    setSharing(true)
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = 'mi-ranking-hyrox.png'
      a.click()
    } catch {
      /* noop */
    } finally {
      setSharing(false)
    }
  }

  const podio = resultado ? PODIOS_BA2026[resultado.division] : []
  const ganador = podio[0]

  return (
    <div className="rounded-[24px] border border-primary/20 bg-card p-5 shadow-[0_4px_30px_rgba(42,107,74,0.06)] sm:p-7">
      <div className="mb-1 flex items-center gap-2">
        <span className="rounded-full bg-[var(--color-avatar-bg)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary">
          Interactivo
        </span>
      </div>
      <h2 className="text-[22px] font-bold leading-tight text-foreground sm:text-[26px]">
        ¿Dónde quedás vos?
      </h2>
      <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
        Ingresá tu tiempo y descubrí tu percentil, tu nivel y cómo te comparás con el podio de
        Buenos Aires 2026.
      </p>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Tu tiempo
          </label>
          <input
            inputMode="numeric"
            value={timeStr}
            onChange={(e) => setTimeStr(e.target.value)}
            placeholder="1:32:00"
            className="h-12 w-full rounded-[12px] border border-border bg-[var(--color-section-alt)] px-4 font-mono text-[18px] font-semibold text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            División
          </label>
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value as Division)}
            className="h-12 w-full rounded-[12px] border border-border bg-[var(--color-section-alt)] px-4 text-[15px] font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            {DIVISIONS.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="h-12 shrink-0 rounded-[12px] bg-primary px-6 text-[15px] font-bold text-white transition-opacity hover:opacity-95 sm:w-auto"
        >
          Calcular
        </button>
      </form>

      {error && <p className="mt-2.5 text-[13px] font-medium text-red-600">{error}</p>}

      {/* Resultado */}
      <AnimatePresence mode="wait">
        {resultado && (
          <motion.div
            key={`${resultado.division}-${resultado.seg}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="mt-6"
          >
            {/* Hero del resultado */}
            <div
              className="rounded-[18px] p-5 text-center sm:p-6"
              style={{ background: `linear-gradient(160deg, ${resultado.nivel.color}1a, transparent)` }}
            >
              <p className="text-[13px] font-medium text-muted-foreground">Superás aproximadamente al</p>
              <div className="my-1 flex items-baseline justify-center">
                <NumberFlow
                  value={percentilAnim}
                  className="text-[56px] font-extrabold leading-none text-primary sm:text-[68px]"
                  format={{ maximumFractionDigits: 1 }}
                />
                <span className="text-[32px] font-extrabold text-primary sm:text-[40px]">%</span>
              </div>
              <p className="text-[13px] font-medium text-muted-foreground">
                de los atletas de {getDivLabel(resultado.division)}
              </p>

              {/* Badge de nivel */}
              <div
                className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5"
                style={{ background: resultado.nivel.color, color: '#fff' }}
              >
                <span className="text-[14px] font-bold">Nivel {resultado.nivel.label}</span>
              </div>
              <p className="mt-2 text-[12px] text-muted-foreground">{resultado.nivel.tagline}</p>
            </div>

            {/* Comparación vs podio */}
            {ganador && ganador.tiempo !== '—' && (
              <div className="mt-3 flex items-center justify-between rounded-[12px] border border-border bg-[var(--color-section-alt)] px-4 py-3">
                <span className="text-[13px] text-muted-foreground">
                  {ganador.bandera} Ganador {getDivLabel(resultado.division)} BA 2026
                </span>
                <span className="font-mono text-[13px] font-bold text-foreground">{ganador.tiempo}</span>
              </div>
            )}

            {/* Gráfico de distribución */}
            <div className="mt-5 rounded-[16px] border border-border bg-card p-4">
              <p className="mb-2 text-[13px] font-bold text-foreground">Tu lugar en la distribución</p>
              <BenchmarkDistribution division={resultado.division} userSeg={resultado.seg} />
            </div>

            {/* Acciones */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={compartir}
                disabled={sharing}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] bg-primary px-4 text-[14px] font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Share2 className="size-4" />
                {sharing ? 'Generando…' : 'Compartir mi resultado'}
              </button>
              <button
                onClick={descargar}
                disabled={sharing}
                className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-border px-4 text-[14px] font-semibold text-foreground transition-colors hover:bg-[var(--color-section-alt)] disabled:opacity-60"
              >
                <Download className="size-4" />
                Descargar
              </button>
              <button
                onClick={reset}
                className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-border px-4 text-[14px] font-semibold text-muted-foreground transition-colors hover:bg-[var(--color-section-alt)]"
              >
                <RotateCcw className="size-4" />
              </button>
            </div>

            {/* ── Tarjeta compartible (renderizada fuera de pantalla) ── */}
            <div className="pointer-events-none fixed left-[-9999px] top-0">
              <div
                ref={cardRef}
                style={{
                  width: 540,
                  height: 540,
                  background: 'linear-gradient(160deg, #0c1e14, #143626)',
                  fontFamily: "'DM Sans', system-ui, sans-serif",
                  padding: 48,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  color: '#fff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>BLOX</span>
                  <span style={{ fontSize: 14, color: '#72e0a0', fontWeight: 600 }}>Rankings Hyrox</span>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 16, color: '#9fc7b1', margin: 0 }}>Superás al</p>
                  <p style={{ fontSize: 120, fontWeight: 800, lineHeight: 1, margin: '4px 0', color: '#72e0a0' }}>
                    {resultado.percentil}%
                  </p>
                  <p style={{ fontSize: 16, color: '#9fc7b1', margin: 0 }}>
                    de los atletas de {getDivLabel(resultado.division)}
                  </p>
                  <div
                    style={{
                      display: 'inline-block',
                      marginTop: 20,
                      padding: '8px 20px',
                      borderRadius: 999,
                      background: resultado.nivel.color,
                      fontSize: 20,
                      fontWeight: 700,
                    }}
                  >
                    Nivel {resultado.nivel.label}
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 14, color: '#9fc7b1', margin: 0 }}>Mi tiempo</p>
                  <p style={{ fontSize: 40, fontWeight: 800, margin: '2px 0', fontFamily: "'DM Mono', monospace" }}>
                    {formatTime(resultado.seg)}
                  </p>
                  <p style={{ fontSize: 13, color: '#6b8c79', margin: '8px 0 0' }}>getblox.io/rankings</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function getDivLabel(id: Division): string {
  return DIVISIONS.find((d) => d.id === id)?.label ?? id
}
