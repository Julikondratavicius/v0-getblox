'use client'

import * as React from 'react'
import Image from 'next/image'
import type { MockWorkout } from '@/lib/mock-workouts'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { cn } from '@/lib/utils'

type Props = {
  workout: MockWorkout
}

const checkClass =
  'data-[state=checked]:border-[#2a6b4a] data-[state=checked]:bg-[#2a6b4a] data-[state=checked]:text-white'

export function WorkoutSessionView({ workout }: Props) {
  const [doneByExercise, setDoneByExercise] = React.useState<Record<string, boolean>>({})
  const [sessionDone, setSessionDone] = React.useState(false)

  const toggleExercise = (id: string, checked: boolean) => {
    setDoneByExercise((prev) => ({ ...prev, [id]: checked }))
  }

  const allChecked =
    workout.exercises.length > 0 &&
    workout.exercises.every((e) => doneByExercise[e.id])

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pb-10 pt-6 sm:px-5">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-amber-200/60 pb-5">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
            Con tu entrenador
          </p>
          <p className="truncate font-[family-name:var(--font-general-sans)] text-lg font-semibold text-stone-900">
            {workout.trainerName}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
          <SignOutButton redirectTo="/entrenar/login" />
          <Image
            src="/logo-blox.svg"
            alt="Blox"
            width={40}
            height={40}
            className="h-10 w-auto"
            priority
          />
        </div>
      </header>

      <div className="mt-5">
        <p className="text-xs font-medium text-[#2a6b4a]">{workout.category}</p>
        <h1 className="mt-1 font-[family-name:var(--font-general-sans)] text-xl font-semibold leading-tight text-stone-900 sm:text-2xl">
          {workout.title}
        </h1>
      </div>

      <div className="mt-6 flex-1">
        <h2 className="mb-2 text-sm font-medium text-stone-700">Ejercicios</h2>
        <Accordion type="multiple" className="rounded-xl border border-amber-100/80 bg-white/90 shadow-sm">
          {workout.exercises.map((ex) => (
            <AccordionItem key={ex.id} value={ex.id} className="border-amber-100/80 px-4">
              <AccordionTrigger className="text-base font-semibold text-stone-900 hover:no-underline">
                {ex.name}
              </AccordionTrigger>
              <AccordionContent>
                <dl className="grid grid-cols-2 gap-3 text-sm text-stone-700">
                  <div>
                    <dt className="text-xs text-stone-500">Series</dt>
                    <dd className="font-medium">{ex.sets}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-stone-500">Repeticiones</dt>
                    <dd className="font-medium">{ex.reps}</dd>
                  </div>
                </dl>
                {ex.notes ? (
                  <p className="mt-3 rounded-lg bg-amber-50/80 px-3 py-2 text-xs text-stone-600">
                    {ex.notes}
                  </p>
                ) : null}
                <div className="mt-4 flex items-center gap-3 border-t border-amber-100/80 pt-4">
                  <Checkbox
                    id={`done-${ex.id}`}
                    checked={!!doneByExercise[ex.id]}
                    onCheckedChange={(v) => toggleExercise(ex.id, v === true)}
                    className={cn(checkClass)}
                  />
                  <Label
                    htmlFor={`done-${ex.id}`}
                    className="cursor-pointer text-sm font-normal text-stone-700"
                  >
                    Marcar como completado
                  </Label>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="mt-8 space-y-3">
        <Button
          type="button"
          className={cn(
            'h-12 w-full rounded-xl text-base font-semibold text-white shadow-md transition-colors',
            'bg-[#2a6b4a] hover:bg-[#235a3e]',
          )}
          disabled={!allChecked}
          onClick={() => setSessionDone(true)}
        >
          Entrenamiento completado
        </Button>
        {!allChecked && workout.exercises.length > 0 ? (
          <p className="text-center text-xs text-stone-500">
            Completá todos los ejercicios para confirmar el entrenamiento.
          </p>
        ) : null}
        {sessionDone ? (
          <p
            className="text-center text-sm font-medium text-[#2a6b4a]"
            role="status"
          >
            ¡Genial! Registramos tu sesión (beta local).
          </p>
        ) : null}
      </div>
    </div>
  )
}
