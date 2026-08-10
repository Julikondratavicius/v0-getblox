'use client'

/**
 * Confirmación destructiva, con componentes propios.
 *
 * Existe para que no vuelva a aparecer un `window.confirm`. El diálogo nativo
 * del navegador rompe el producto de tres formas a la vez: dice
 * "club.getblox.io dice…" —o sea, delata la URL y se ve como una alerta de
 * sistema, no como Blox—, no se puede estilar ni traducir, y bloquea el hilo
 * del navegador.
 *
 * Regla del proyecto: **ningún `window.confirm` ni `alert()`.** Si hay que
 * preguntar algo, se pregunta con esto.
 *
 * Se apoya en el AlertDialog de Radix que ya está en el proyecto — que además
 * trae foco atrapado, Escape y roles ARIA correctos, tres cosas que un modal
 * casero suele olvidar.
 */

import * as React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onOpenChange,
}: {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-sm rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[#1A1D1B]">{title}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription className="leading-relaxed text-[#667069]">
              {description}
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>

        {/* Cancelar primero en mobile: la acción destructiva no puede quedar
            bajo el pulgar por defecto. */}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-11 rounded-xl border-[#E7EAE6] font-semibold">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={`h-11 rounded-xl font-semibold text-white ${
              destructive ? 'bg-[#9F1239] hover:bg-[#881133]' : 'bg-[#2A6B4A] hover:bg-[#235A3E]'
            }`}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
