'use client'

import { useState, useEffect } from 'react'
import type { CSSProperties } from 'react'
import NumberFlow from '@number-flow/react'

const W = 1080
const H = 1920
const PH = 80    // horizontal padding
const PST = 250  // safe zone top
const PSB = 350  // bottom (leaves room for footer at 100px)
const CW = W - PH * 2  // content width = 920

const C = {
  bg:             '#141814',
  surface2:       '#1C211C',
  text:           '#F0F2EF',
  text2:          '#A0A89E',
  text3:          '#6B7368',
  textMuted:      '#424840',
  brand:          '#2a6b4a',
  positive:       '#5DBA84',
  positiveSoft:   'rgba(93,186,132,0.12)',
  positiveBorder: 'rgba(93,186,132,0.3)',
  border:         'rgba(42,107,74,0.18)',
} as const

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtSeconds(s: number): string {
  const m = Math.floor(s / 60)
  const sec = Math.round(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

interface DeltaResult {
  arrow: string
  text: string
  positive: boolean
}

function calcDelta(value: number, prev: number, measurement: string): DeltaResult {
  const diff = value - prev
  if (measurement === 'time_seconds') {
    const better = diff < 0
    const abs = Math.abs(diff)
    const m = Math.floor(abs / 60); const s = Math.round(abs % 60)
    const str = m > 0 ? `${m}m ${s}s` : `${s}s`
    return { arrow: better ? '↑' : '↓', text: `${better ? '-' : '+'}${str} vs anterior`, positive: better }
  }
  const better = diff > 0
  const sign = diff > 0 ? '+' : ''
  const label = measurement === 'weight_kg' ? ' kg' : measurement === 'reps' ? ' reps' : ''
  const display = diff % 1 === 0 ? Math.abs(diff) : Math.abs(diff).toFixed(1)
  return { arrow: better ? '↑' : '↓', text: `${sign}${display}${label} vs anterior`, positive: better }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Sparkline({ values, width, height }: { values: number[]; width: number; height: number }) {
  if (values.length < 3) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const padV = height * 0.15
  const pts = values.map((v, i) => ({
    x: (i / (values.length - 1)) * width,
    y: height - padV - ((v - min) / range) * (height - padV * 2),
  }))
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }}>
      <path d={d} stroke="rgba(42,107,74,0.6)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="12" fill="#2a6b4a" />
    </svg>
  )
}

function ProportionalBar({ run, station, roxzone, width }: { run: number; station: number; roxzone: number; width: number }) {
  const total = run + station + roxzone
  if (!total) return null
  const rp = ((run / total) * 100).toFixed(2)
  const sp = ((station / total) * 100).toFixed(2)
  const zp = ((roxzone / total) * 100).toFixed(2)
  return (
    <div style={{ width, height: 24, borderRadius: 8, display: 'flex', overflow: 'hidden' }}>
      <div style={{ width: `${rp}%`, background: '#2a6b4a', height: '100%' }} />
      <div style={{ width: `${sp}%`, background: '#1C211C', height: '100%' }} />
      <div style={{ width: `${zp}%`, background: '#6B7368', height: '100%' }} />
    </div>
  )
}

function PRPill() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginTop: 48 }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        background: C.positiveSoft, borderRadius: 60,
        padding: '16px 32px', border: `1px solid ${C.positiveBorder}`,
      }}>
        <span style={{ color: C.positive, fontSize: 36, fontWeight: 700 }}>↑</span>
        <span style={{ color: C.positive, fontSize: 36, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' as const }}>
          Nuevo PR
        </span>
      </div>
    </div>
  )
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface BaseCardProps {
  athleteName: string
  username: string
  location?: string | null
  achievedAt?: string
  isNewPR?: boolean
  previousValue?: number
  history?: number[]
  forExport?: boolean
  animated?: boolean
}

export interface StrengthCardProps extends BaseCardProps {
  type?: 'strength'
  movementName: string
  value: number
  measurement: 'weight_kg' | 'time_seconds' | 'reps'
}

export interface HyroxCardProps extends BaseCardProps {
  type: 'hyrox'
  totalSeconds: number
  runSeconds?: number
  stationSeconds?: number
  roxzoneSeconds?: number
  position?: number
  totalParticipants?: number
  topPercent?: number
  ageCategory?: string
}

export type AthleteCardProps = StrengthCardProps | HyroxCardProps

// ── Strength content ──────────────────────────────────────────────────────────

function StrengthContent({
  movementName, value, measurement,
  date, delta, counting, history, isNewPR, forExport,
}: StrengthCardProps & { date: string; delta: DeltaResult | null; counting: boolean; history: number[]; isNewPR: boolean; forExport: boolean }) {
  let heroNum: number
  let heroUnit: string
  if (measurement === 'time_seconds') {
    heroNum = Math.floor(value / 60)
    heroUnit = `m ${Math.round(value % 60).toString().padStart(2, '0')}s`
  } else {
    heroNum = value
    heroUnit = measurement === 'weight_kg' ? 'kg' : 'reps'
  }

  const showFlow = !forExport && counting

  return (
    <>
      <div style={{ fontSize: 90, fontWeight: 600, color: C.text, letterSpacing: '-0.01em', lineHeight: 1.1 }}>
        {movementName}
      </div>

      <div style={{ fontSize: 42, fontWeight: 400, color: C.text3, marginTop: 16 }}>
        {date}
      </div>

      <div style={{ marginTop: 64, display: 'flex', alignItems: 'baseline', gap: 20, lineHeight: 1 }}>
        <div style={{ fontSize: 310, fontWeight: 300, letterSpacing: '-0.03em', color: C.text }}>
          {showFlow
            ? <NumberFlow value={heroNum} transformTiming={{ duration: 1200, easing: 'cubic-bezier(0.16,1,0.3,1)' }} />
            : heroNum}
        </div>
        <div style={{ fontSize: 80, fontWeight: 300, letterSpacing: '-0.02em', color: C.text2 }}>
          {heroUnit}
        </div>
      </div>

      {isNewPR && <PRPill />}

      <div style={{ fontSize: 44, fontWeight: delta ? 500 : 400, color: delta ? (delta.positive ? C.positive : C.text3) : C.text3, marginTop: 28 }}>
        {delta ? `${delta.arrow} ${delta.text}` : 'Primera marca registrada'}
      </div>

      {history.length >= 3 && (
        <div style={{ marginTop: 56 }}>
          <Sparkline values={history} width={CW} height={125} />
        </div>
      )}
    </>
  )
}

// ── HYROX content ─────────────────────────────────────────────────────────────

function HyroxContent({
  totalSeconds, runSeconds, stationSeconds, roxzoneSeconds,
  position, totalParticipants, topPercent, ageCategory,
  date, delta, counting, history, isNewPR, forExport,
}: HyroxCardProps & { date: string; delta: DeltaResult | null; counting: boolean; history: number[]; isNewPR: boolean; forExport: boolean }) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.round(totalSeconds % 60)
  const hasBreakdown = runSeconds != null && stationSeconds != null && roxzoneSeconds != null
  const showFlow = !forExport && counting

  return (
    <>
      <div style={{ fontSize: 90, fontWeight: 600, color: C.text, letterSpacing: '0.04em' }}>
        HYROX
      </div>

      <div style={{ fontSize: 42, fontWeight: 400, color: C.text3, marginTop: 16 }}>
        {date}
      </div>

      <div style={{ marginTop: 64, lineHeight: 1 }}>
        {showFlow ? (
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: 260, fontWeight: 300, letterSpacing: '-0.03em', color: C.text }}>
            <NumberFlow value={minutes} transformTiming={{ duration: 1200, easing: 'cubic-bezier(0.16,1,0.3,1)' }} />
            <span style={{ color: C.text2, paddingInline: 8 }}>:</span>
            <NumberFlow value={seconds} format={{ minimumIntegerDigits: 2 }} transformTiming={{ duration: 1200, easing: 'cubic-bezier(0.16,1,0.3,1)' }} />
          </div>
        ) : (
          <div style={{ fontSize: 260, fontWeight: 300, letterSpacing: '-0.03em', color: C.text }}>
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </div>
        )}
      </div>

      {isNewPR && <PRPill />}

      {delta && (
        <div style={{ fontSize: 44, fontWeight: 500, color: delta.positive ? C.positive : C.text3, marginTop: 28 }}>
          {delta.arrow} {delta.text}
        </div>
      )}

      <div style={{ height: 1, background: C.border, marginTop: 64, marginBottom: 64 }} />

      {hasBreakdown && (
        <>
          <div style={{ display: 'flex' }}>
            {[
              { label: 'CORRIENDO', value: fmtSeconds(runSeconds!) },
              { label: 'ESTACIONES', value: fmtSeconds(stationSeconds!) },
              { label: 'ROXZONE', value: fmtSeconds(roxzoneSeconds!) },
            ].map(({ label, value }) => (
              <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ fontSize: 40, fontWeight: 400, color: C.text3, letterSpacing: '0.08em', textTransform: 'uppercase' as const }}>
                  {label}
                </div>
                <div style={{ fontSize: 56, fontWeight: 500, color: C.text }}>{value}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 40 }}>
            <ProportionalBar run={runSeconds!} station={stationSeconds!} roxzone={roxzoneSeconds!} width={CW} />
          </div>
        </>
      )}

      {position != null && (
        <div style={{ fontSize: 40, color: C.text3, marginTop: 48 }}>
          {position}{totalParticipants ? ` / ${totalParticipants.toLocaleString('es-AR')}` : ''}
          {topPercent != null ? ` · Top ${topPercent}%` : ''}
          {ageCategory ? ` · Cat. ${ageCategory}` : ''}
        </div>
      )}

      {!hasBreakdown && history.length >= 3 && (
        <div style={{ marginTop: 48 }}>
          <Sparkline values={history} width={CW} height={125} />
        </div>
      )}
    </>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function AthleteCard(props: AthleteCardProps) {
  const {
    athleteName, username, location, achievedAt,
    isNewPR = true, previousValue, history = [],
    forExport = false, animated = false,
  } = props

  const [counting, setCounting] = useState(false)
  useEffect(() => {
    if (!animated || forExport) { setCounting(false); return }
    const t = setTimeout(() => setCounting(true), 300)
    return () => clearTimeout(t)
  }, [animated, forExport])

  const containerStyle: CSSProperties = forExport
    ? { width: W, height: H, position: 'relative', overflow: 'hidden', fontFamily: '"DM Sans", ui-sans-serif, sans-serif' }
    : {
        width: W, height: H, position: 'relative', overflow: 'hidden',
        fontFamily: '"DM Sans", ui-sans-serif, sans-serif',
        transformOrigin: 'top left', transform: 'scale(0.32)',
      }

  const date = achievedAt
    ? new Date(achievedAt).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  const locationDate = location ? `${location} · ${date}` : date

  const measurement = props.type === 'hyrox' ? 'time_seconds' : props.measurement
  const rawValue = props.type === 'hyrox' ? props.totalSeconds : props.value
  const delta = previousValue != null ? calcDelta(rawValue, previousValue, measurement) : null

  const initials = athleteName
    .split(' ')
    .map(w => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const contentProps = { date: locationDate, delta, counting, history, isNewPR, forExport }

  return (
    <div style={containerStyle} data-card-root>
      {/* Background */}
      <div style={{ position: 'absolute', inset: 0, background: C.bg }} />

      {/* Noise overlay */}
      <div style={{
        position: 'absolute', inset: 0, opacity: 0.06,
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.72' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
        backgroundSize: '260px',
      }} />

      {/* Radial glow */}
      <div style={{
        position: 'absolute', top: 550, left: '50%', transform: 'translateX(-50%)',
        width: 700, height: 700,
        background: 'radial-gradient(circle, rgba(42,107,74,0.2) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Safe zone content */}
      <div style={{
        position: 'absolute',
        top: PST, bottom: PSB, left: PH, right: PH,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
      }}>
        {props.type === 'hyrox'
          ? <HyroxContent {...props} {...contentProps} />
          : <StrengthContent {...(props as StrengthCardProps)} {...contentProps} />
        }

        {/* Athlete row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 80 }}>
          <div style={{
            width: 90, height: 90, borderRadius: '50%',
            background: C.brand, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 38, fontWeight: 600, color: C.text, flexShrink: 0,
          }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 44, fontWeight: 400, color: C.text }}>{athleteName}</div>
            <div style={{ fontSize: 32, color: C.text3, marginTop: 8 }}>athletes.getblox.io/{username}</div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute', bottom: 100, left: PH, right: PH,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ fontSize: 28, color: C.textMuted, letterSpacing: '0.04em' }}>
          athletes.getblox.io/{username}
        </div>
        <svg width="44" height="88" viewBox="0 0 31 63" fill="none">
          <path d="M30.09 0h-5.677a1.136 1.136 0 0 0-1.136 1.135V16.407c0 1.031-1.264 1.528-1.967.772L13.028 8.263a1.136 1.136 0 0 0-1.654-.012L7.26 12.57a1.136 1.136 0 0 0-.013 1.55L17.555 25.34c.67.728.153 1.903-.836 1.903H1.135A1.136 1.136 0 0 0 0 28.378v6.243c0 .627.508 1.135 1.135 1.135H16.64c1.001 0 1.512 1.198.82 1.92L6.994 48.596a1.136 1.136 0 0 0-.006 1.568l4.117 4.321a1.136 1.136 0 0 0 1.641.005l8.584-8.796c.711-.728 1.948-.225 1.948.793v15.373c0 .627.508 1.135 1.136 1.135h5.677c.628 0 1.136-.508 1.136-1.135V38.497a1.136 1.136 0 0 0-.332-.803l-3.975-3.972a1.136 1.136 0 0 1 0-1.607l3.975-3.972c.208-.209.332-.49.332-.8V1.135A1.136 1.136 0 0 0 30.09 0Z" fill="#2a6b4a" />
        </svg>
      </div>
    </div>
  )
}
