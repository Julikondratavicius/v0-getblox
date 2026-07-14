'use client'

import * as React from 'react'
import {
  IconActivity,
  IconBarbell,
  IconRun,
  IconStretching,
  IconTargetArrow,
  IconTrophy,
  IconZzz,
  type IconProps,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import type { Readiness, SessionType, Intensity, Phase } from '@/lib/blox-admin/program-templates'

export const font = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

// ── Colores de estado ─────────────────────────────────────────────────────────

export function readinessMeta(readiness: Readiness) {
  if (readiness === 'green') return { label: 'Verde', className: 'bg-[#f0fdf4] text-[#166534]', dot: '#16a34a' }
  if (readiness === 'yellow') return { label: 'Amarillo', className: 'bg-[#fffbeb] text-[#92400e]', dot: '#d97706' }
  return { label: 'Rojo', className: 'bg-[#fef2f2] text-[#991b1b]', dot: '#dc2626' }
}

export function phaseMeta(phase: Phase): { className: string } {
  const map: Record<Phase, string> = {
    base: 'bg-[#eef2ff] text-[#3730a3]',
    build: 'bg-[#ecfeff] text-[#155e75]',
    peak: 'bg-[#fef3c7] text-[#92400e]',
    deload: 'bg-[#f1f5f9] text-[#475569]',
    taper: 'bg-[#faf5ff] text-[#6b21a8]',
    race: 'bg-[#f0f9f4] text-[#166534]',
  }
  return { className: map[phase] }
}

const intensityColor: Record<Intensity, string> = {
  low: '#94a3b8',
  medium: '#3db870',
  high: '#dc2626',
  taper: '#8b5cf6',
}

export function IntensityDot({ intensity }: { intensity: Intensity | null }) {
  if (!intensity) return null
  return (
    <span
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ backgroundColor: intensityColor[intensity] }}
    />
  )
}

const sessionIcon: Record<SessionType, React.ComponentType<IconProps>> = {
  strength: IconBarbell,
  running: IconRun,
  hybrid: IconActivity,
  skill: IconTargetArrow,
  recovery: IconStretching,
  test: IconTargetArrow,
  competition: IconTrophy,
  rest: IconZzz,
}

export function SessionTypeIcon({ type, className }: { type: SessionType; className?: string }) {
  const Icon = sessionIcon[type]
  return <Icon className={className} strokeWidth={2} />
}

// ── Átomos ─────────────────────────────────────────────────────────────────────

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#eef1ec]">
      <div
        className="h-full rounded-full bg-[#3db870] transition-[width]"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function Pill({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', className)}>{children}</span>
  )
}

export function MetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: React.ComponentType<IconProps>
}) {
  return (
    <div className="rounded-lg border border-[#E7EAE6] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase text-[#8A928C]">{label}</p>
        <Icon className="size-4 text-[#2a6b4a]" strokeWidth={2} />
      </div>
      <p className="mt-2 text-[24px] font-bold leading-none text-[#0C0E0C]">{value}</p>
    </div>
  )
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return (first + last).toUpperCase() || '?'
}
