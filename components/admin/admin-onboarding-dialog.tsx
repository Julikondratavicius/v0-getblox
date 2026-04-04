'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

const STORAGE_KEY = 'blox_admin_onboarding_dismissed'

type AdminOnboardingDialogProps = {
  onExplore: () => void
}

export function AdminOnboardingDialog({ onExplore }: AdminOnboardingDialogProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const dismissed = sessionStorage.getItem(STORAGE_KEY)
      setOpen(dismissed !== '1')
    } catch {
      setOpen(true)
    }
  }, [])

  const dismiss = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* ignore */
    }
    setOpen(false)
  }

  const goClientes = () => {
    dismiss()
    router.push('/admin/clientes')
  }

  const goExplore = () => {
    dismiss()
    onExplore()
  }

  if (!mounted) return null

  return (
    <Dialog open={open} onOpenChange={(v) => !v && dismiss()}>
      <DialogContent className="border-slate-200 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-general-sans)] text-xl">
            ¿Qué querés lograr hoy?
          </DialogTitle>
          <DialogDescription>
            Elegí un camino para empezar. Siempre podés cambiar de sección desde el menú.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 pt-2">
          <Button
            type="button"
            className="h-auto w-full flex-col gap-1 py-4 text-left"
            variant="outline"
            onClick={goClientes}
          >
            <span className="text-sm font-semibold text-slate-900">
              Digitalizar mi primer alumno
            </span>
            <span className="text-xs font-normal text-slate-500">
              Ir a Clientes y cargar datos de tu alumno
            </span>
          </Button>
          <Button
            type="button"
            className="h-auto w-full flex-col gap-1 py-4 text-left"
            variant="default"
            style={{ backgroundColor: '#2a6b4a' }}
            onClick={goExplore}
          >
            <span className="text-sm font-semibold">Explorar la herramienta</span>
            <span className="text-xs font-normal text-white/90">
              Ver el panel y el checklist de activación
            </span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
