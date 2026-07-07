'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCoach } from '@/components/blox-admin/coach-context'
import { WodCard } from '@/components/blox/WodCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import type { WodType, ScoreType, Wod } from '@/types/blox'

const WOD_TYPES: { value: WodType; label: string; emoji: string }[] = [
  { value: 'metcon',    label: 'MetCon',      emoji: '🔥' },
  { value: 'strength',  label: 'Fuerza',      emoji: '💪' },
  { value: 'endurance', label: 'Resistencia', emoji: '🏃' },
  { value: 'skill',     label: 'Skill',       emoji: '🎯' },
  { value: 'hyrox',     label: 'HYROX',       emoji: '⚡' },
  { value: 'benchmark', label: 'Benchmark',   emoji: '🏅' },
  { value: 'custom',    label: 'Custom',      emoji: '✏️' },
]

const SCORE_TYPES: { value: ScoreType; label: string; hint: string }[] = [
  { value: 'time',      label: 'Tiempo',      hint: 'Menor tiempo gana (ej: AMRAP for time)' },
  { value: 'reps',      label: 'Repeticiones', hint: 'Mayor número de reps gana' },
  { value: 'rounds',    label: 'Rondas',      hint: 'Mayor número de rondas gana (AMRAP)' },
  { value: 'weight',    label: 'Peso',        hint: 'Mayor peso levantado gana' },
  { value: 'calories',  label: 'Calorías',    hint: 'Mayor cantidad de calorías gana' },
  { value: 'distance',  label: 'Distancia',   hint: 'Mayor distancia gana' },
  { value: 'pass_fail', label: 'Pass/Fail',   hint: 'El atleta completó o no el WOD' },
  { value: 'custom',    label: 'Personalizado', hint: 'Score libre en texto' },
]

export default function NuevoWodPage() {
  const { trainerId, supabase } = useCoach()
  const router = useRouter()

  const today = new Date().toISOString().slice(0, 10)

  const [title,          setTitle]          = useState('')
  const [description,    setDescription]    = useState('')
  const [type,           setType]           = useState<WodType>('metcon')
  const [scoreType,      setScoreType]      = useState<ScoreType>('time')
  const [scheduledDate,  setScheduledDate]  = useState(today)
  const [rxDescription,  setRxDescription]  = useState('')
  const [scaledDescription, setScaledDescription] = useState('')
  const [notes,          setNotes]          = useState('')
  const [saving,         setSaving]         = useState(false)
  const [publishing,     setPublishing]     = useState(false)

  // Preview WOD object
  const previewWod: Wod = {
    id:                'preview',
    coach_id:          trainerId,
    box_slug:          null,
    title:             title || 'Título del WOD',
    description:       description || null,
    type,
    score_type:        scoreType,
    rx_description:    rxDescription || null,
    scaled_description: scaledDescription || null,
    notes:             notes || null,
    scheduled_date:    scheduledDate,
    published_at:      null,
    created_at:        new Date().toISOString(),
    updated_at:        new Date().toISOString(),
  }

  async function save(publish: boolean) {
    if (!title.trim()) {
      toast.error('El título es obligatorio')
      return
    }
    if (publish && !rxDescription.trim()) {
      toast.error('Para publicar necesitás la descripción Rx')
      return
    }

    publish ? setPublishing(true) : setSaving(true)

    const { data, error } = await supabase
      .from('wods')
      .insert({
        coach_id:           trainerId,
        title:              title.trim(),
        description:        description.trim() || null,
        type,
        score_type:         scoreType,
        scheduled_date:     scheduledDate,
        rx_description:     rxDescription.trim() || null,
        scaled_description: scaledDescription.trim() || null,
        notes:              notes.trim() || null,
        published_at:       publish ? new Date().toISOString() : null,
      })
      .select()
      .single()

    publish ? setPublishing(false) : setSaving(false)

    if (error) {
      toast.error('Error al guardar el WOD')
      return
    }

    toast.success(publish ? '¡WOD publicado! Tus atletas ya lo pueden ver.' : 'WOD guardado como borrador.')
    router.push(`/blox/admin/wods/${data.id}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900">Nuevo WOD</h1>
        <p className="mt-0.5 text-sm text-zinc-500">
          Completá los datos y publicá cuando esté listo
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ─ Formulario ─ */}
        <div className="space-y-5">
          {/* Título */}
          <div className="space-y-1.5">
            <Label>Título <span className="text-red-500">*</span></Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="WOD Lunes 09/06 — Fran"
              maxLength={100}
            />
          </div>

          {/* Descripción */}
          <div className="space-y-1.5">
            <Label>Descripción general <span className="text-zinc-400 text-xs">(opcional)</span></Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contexto del WOD, objetivos de la clase..."
              rows={2}
              className="resize-none"
            />
          </div>

          {/* Tipo de WOD */}
          <div className="space-y-1.5">
            <Label>Tipo de WOD</Label>
            <div className="flex flex-wrap gap-2">
              {WOD_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                    type === t.value
                      ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  {t.emoji} {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Fecha */}
          <div className="space-y-1.5">
            <Label>Fecha programada <span className="text-red-500">*</span></Label>
            <Input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </div>

          {/* Tipo de score */}
          <div className="space-y-1.5">
            <Label>Tipo de score</Label>
            <div className="flex flex-wrap gap-2">
              {SCORE_TYPES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setScoreType(s.value)}
                  title={s.hint}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                    scoreType === s.value
                      ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400">
              {SCORE_TYPES.find((s) => s.value === scoreType)?.hint}
            </p>
          </div>

          {/* Descripción Rx */}
          <div className="space-y-1.5">
            <Label>
              Descripción Rx <span className="text-red-500">*</span>
              <span className="ml-1 text-xs text-zinc-400 font-normal">(requerida para publicar)</span>
            </Label>
            <Textarea
              value={rxDescription}
              onChange={(e) => setRxDescription(e.target.value)}
              placeholder="21-15-9&#10;Thrusters 43/30kg&#10;Pull-ups"
              rows={5}
              className="resize-none font-mono text-sm"
            />
          </div>

          {/* Descripción Scaled */}
          <div className="space-y-1.5">
            <Label>
              Descripción Scaled
              <span className="ml-1 text-xs text-zinc-400 font-normal">(opcional)</span>
            </Label>
            <Textarea
              value={scaledDescription}
              onChange={(e) => setScaledDescription(e.target.value)}
              placeholder="21-15-9&#10;Thrusters 30/20kg&#10;Ring rows"
              rows={4}
              className="resize-none font-mono text-sm"
            />
          </div>

          {/* Notas del coach */}
          <div className="space-y-1.5">
            <Label>
              Notas del coach
              <span className="ml-1 text-xs text-zinc-400 font-normal">(solo vos lo ves)</span>
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tips para la clase, cargas sugeridas, recordatorio de calentar X..."
              rows={3}
              className="resize-none text-sm"
            />
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => save(false)}
              disabled={saving || publishing}
              className="flex-1"
            >
              {saving ? 'Guardando...' : 'Guardar borrador'}
            </Button>
            <Button
              onClick={() => save(true)}
              disabled={saving || publishing}
              className="flex-1 bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]"
            >
              {publishing ? 'Publicando...' : 'Publicar WOD →'}
            </Button>
          </div>
        </div>

        {/* ─ Preview ─ */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Preview — cómo lo ve el atleta
          </p>
          <div className="rounded-lg bg-zinc-50 p-4">
            <WodCard
              wod={previewWod}
              variant="coach"
              totalScores={0}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
