'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import type { ScoreType, Modality, WodScore } from '@/types/blox'

const schema = z.object({
  score_value:   z.string().min(1, 'Ingresá tu score'),
  score_numeric: z.number().nullable().optional(),
  modality:      z.enum(['rx', 'scaled', 'masters', 'custom']),
  rpe:           z.number().min(1).max(10),
  notes:         z.string().optional(),
})

type FormValues = z.infer<typeof schema>

const MODALITY_LABELS: Record<Modality, string> = {
  rx:      'Rx',
  scaled:  'Scaled',
  masters: 'Masters',
  custom:  'Custom',
}

const RPE_LABELS: Record<number, string> = {
  1: 'Muy fácil',
  2: 'Fácil',
  3: 'Moderado',
  4: 'Algo duro',
  5: 'Duro',
  6: 'Muy duro',
  7: 'Exigente',
  8: 'Muy exigente',
  9: 'Casi máximo',
  10: 'Máximo esfuerzo',
}

interface ScoreFormProps {
  wodId:       string
  athleteId:   string
  scoreType:   ScoreType
  onSubmit:    (score: Omit<WodScore, 'id' | 'created_at' | 'athlete' | 'reactions'>) => Promise<void>
  onCancel?:   () => void
  isSubmitting?: boolean
}

export function ScoreForm({
  wodId,
  athleteId,
  scoreType,
  onSubmit,
  onCancel,
  isSubmitting,
}: ScoreFormProps) {
  const [showNotes, setShowNotes] = useState(false)
  const [rpe, setRpe] = useState(7)

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      modality: 'rx',
      rpe:      7,
      notes:    '',
    },
  })

  const modality = watch('modality')

  async function onFormSubmit(values: FormValues) {
    let numeric: number | null = null
    if (scoreType === 'time') {
      // Parsear MM:SS o HH:MM:SS a segundos para ordenamiento
      const parts = values.score_value.split(':').map(Number)
      if (parts.length === 2) numeric = parts[0] * 60 + parts[1]
      if (parts.length === 3) numeric = parts[0] * 3600 + parts[1] * 60 + parts[2]
    } else if (scoreType !== 'pass_fail' && scoreType !== 'custom') {
      const n = parseFloat(values.score_value)
      if (!isNaN(n)) numeric = n
    }

    await onSubmit({
      wod_id:        wodId,
      athlete_id:    athleteId,
      score_value:   values.score_value,
      score_numeric: numeric,
      modality:      values.modality,
      rpe:           rpe,
      notes:         values.notes ?? null,
      is_pr:         false,
    })
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 pt-3">
      {/* Selector de modalidad */}
      <div className="flex gap-2">
        {(['rx', 'scaled', 'masters'] as Modality[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setValue('modality', m)}
            className={cn(
              'flex-1 rounded-full border py-1.5 text-xs font-bold transition-all',
              modality === m
                ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white'
                : 'border-zinc-200 text-zinc-500 hover:border-zinc-300',
            )}
          >
            {MODALITY_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Campo de score principal */}
      <div className="space-y-1">
        <Label className="text-xs font-semibold text-zinc-500">
          {scoreType === 'time'     && 'Tu tiempo (MM:SS)'}
          {scoreType === 'reps'     && 'Repeticiones totales'}
          {scoreType === 'rounds'   && 'Rondas + reps (ej: 5+12)'}
          {scoreType === 'weight'   && 'Peso (kg)'}
          {scoreType === 'calories' && 'Calorías'}
          {scoreType === 'distance' && 'Distancia (m)'}
          {scoreType === 'pass_fail' && '¿Completaste el WOD?'}
          {scoreType === 'custom'   && 'Tu resultado'}
        </Label>

        {scoreType === 'pass_fail' ? (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setValue('score_value', 'completado')}
              className={cn(
                'flex-1 rounded-xl border py-3 text-sm font-bold transition-all',
                watch('score_value') === 'completado'
                  ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                  : 'border-zinc-200 text-zinc-600',
              )}
            >
              Completé ✓
            </button>
            <button
              type="button"
              onClick={() => setValue('score_value', 'no completado')}
              className={cn(
                'flex-1 rounded-xl border py-3 text-sm font-bold transition-all',
                watch('score_value') === 'no completado'
                  ? 'border-red-300 bg-red-50 text-red-600'
                  : 'border-zinc-200 text-zinc-600',
              )}
            >
              No completé ✗
            </button>
          </div>
        ) : (
          <Input
            {...register('score_value')}
            placeholder={
              scoreType === 'time'   ? '4:32' :
              scoreType === 'weight' ? '100' :
              scoreType === 'reps'   ? '150' : 'Tu resultado'
            }
            className="text-base"
            inputMode={scoreType === 'time' || scoreType === 'custom' ? 'text' : 'decimal'}
          />
        )}
        {errors.score_value && (
          <p className="text-xs text-red-500">{errors.score_value.message}</p>
        )}
      </div>

      {/* Slider de RPE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-semibold text-zinc-500">Esfuerzo (RPE)</Label>
          <span className="text-xs font-bold text-[#2a6b4a]">{rpe}/10 — {RPE_LABELS[rpe]}</span>
        </div>
        <Slider
          min={1}
          max={10}
          step={1}
          value={[rpe]}
          onValueChange={([v]) => { setRpe(v); setValue('rpe', v) }}
          className="[&_[role=slider]]:bg-[#2a6b4a]"
        />
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>1 Fácil</span>
          <span>10 Máximo</span>
        </div>
      </div>

      {/* Notas opcionales */}
      <button
        type="button"
        onClick={() => setShowNotes(!showNotes)}
        className="text-xs text-zinc-400 underline-offset-2 hover:underline"
      >
        {showNotes ? 'Ocultar notas' : '+ Agregar nota personal'}
      </button>
      {showNotes && (
        <Textarea
          {...register('notes')}
          placeholder="Cómo te sentiste, qué faltó, qué mejorar..."
          rows={2}
          className="resize-none text-sm"
        />
      )}

      {/* Botones */}
      <div className="flex gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-[#2a6b4a] text-white hover:bg-[#235c3f]"
        >
          {isSubmitting ? 'Guardando...' : 'Anotá el score'}
        </Button>
      </div>
    </form>
  )
}
