'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { IconPlus as Plus, IconFlame as Flame, IconUsers as Users, IconCalendar as Calendar } from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Wod } from '@/types/blox'

const WOD_TYPE_STYLES: Record<string, { label: string; classes: string }> = {
  strength:  { label: 'Fuerza',      classes: 'bg-blue-100 text-blue-700 border-blue-200' },
  metcon:    { label: 'MetCon',      classes: 'bg-orange-100 text-orange-700 border-orange-200' },
  endurance: { label: 'Resistencia', classes: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  skill:     { label: 'Skill',       classes: 'bg-purple-100 text-purple-700 border-purple-200' },
  hyrox:     { label: 'HYROX',       classes: 'bg-violet-100 text-violet-700 border-violet-200' },
  benchmark: { label: 'Benchmark',   classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  custom:    { label: 'Custom',      classes: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
}

export default function WodsPage() {
  const { trainerId, supabase } = useCoach()
  const [wods, setWods]         = useState<Wod[]>([])
  const [loading, setLoading]   = useState(true)
  const [scoreCounts, setScoreCounts] = useState<Record<string, number>>({})

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('wods')
      .select('*')
      .eq('coach_id', trainerId)
      .order('scheduled_date', { ascending: false })

    const list = (data ?? []) as Wod[]
    setWods(list)

    if (list.length > 0) {
      const ids = list.map((w) => w.id)
      const { data: counts } = await supabase
        .from('wod_scores')
        .select('wod_id')
        .in('wod_id', ids)

      const map: Record<string, number> = {}
      counts?.forEach((row: { wod_id: string }) => {
        map[row.wod_id] = (map[row.wod_id] ?? 0) + 1
      })
      setScoreCounts(map)
    }

    setLoading(false)
  }, [trainerId, supabase])

  useEffect(() => { load() }, [load])

  const dateLabel = (iso: string) =>
    new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
      weekday: 'short',
      day:     'numeric',
      month:   'long',
    })

  const grouped = wods.reduce<Record<string, Wod[]>>((acc, wod) => {
    const key = wod.scheduled_date
    if (!acc[key]) acc[key] = []
    acc[key].push(wod)
    return acc
  }, {})

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-zinc-900">WODs</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Publicá los WODs del día para tus atletas
          </p>
        </div>
        <Link href="/blox/admin/wods/nuevo">
          <Button className="gap-2 bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]">
            <Plus className="size-4" />
            Nuevo WOD
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : wods.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-zinc-200 px-6 py-14 text-center">
          <div className="flex size-14 items-center justify-center rounded-lg bg-zinc-100">
            <Flame className="size-7 text-zinc-400" />
          </div>
          <p className="mt-4 text-lg font-bold text-zinc-700">Aún no creaste ningún WOD</p>
          <p className="mt-1 text-sm text-zinc-400">
            Publicá el WOD del día y tus atletas podrán registrar su score.
          </p>
          <Link href="/blox/admin/wods/nuevo" className="mt-5">
            <Button className="gap-2 bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]">
              <Plus className="size-4" />
              Crear primer WOD
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, dayWods]) => (
            <div key={date}>
              <div className="mb-2 flex items-center gap-2">
                <Calendar className="size-3.5 text-zinc-400" />
                <span className="text-xs font-semibold text-zinc-400">{dateLabel(date)}</span>
              </div>
              <div className="space-y-2">
                {dayWods.map((wod) => {
                  const typeStyle = WOD_TYPE_STYLES[wod.type] ?? WOD_TYPE_STYLES.custom
                  const count     = scoreCounts[wod.id] ?? 0
                  const isPublished = !!wod.published_at

                  return (
                    <Link
                      key={wod.id}
                      href={`/blox/admin/wods/${wod.id}`}
                      className="flex items-center gap-4 rounded-lg border border-zinc-100 bg-white px-4 py-3 transition-all hover:border-zinc-200 hover:shadow-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn('border text-[10px] font-bold', typeStyle.classes)}
                          >
                            {typeStyle.label}
                          </Badge>
                          {!isPublished && (
                            <Badge variant="outline" className="border-zinc-200 text-[10px] text-zinc-400">
                              Borrador
                            </Badge>
                          )}
                          {isPublished && (
                            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-600">
                              Publicado
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-bold text-zinc-900">{wod.title}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 text-xs text-zinc-400">
                        <Users className="size-3.5" />
                        {count}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
