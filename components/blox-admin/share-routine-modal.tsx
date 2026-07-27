'use client'

/**
 * Modal "Compartir rutina".
 *
 * Genera (o reusa) el link compartible de una rutina y deja copiarlo / mandarlo
 * por WhatsApp al grupo. Quien lo abra cae en el embudo /r/[token]: se identifica
 * y la rutina se le asigna sola. El coach puede revocar el link con el toggle.
 *
 * Reusable desde la tarjeta de rutina y desde la vista de asignación.
 */

import * as React from 'react'
import {
  IconX as X,
  IconLink as LinkIcon,
  IconCheck as Check,
  IconCopy as Copy,
  IconBrandWhatsapp as WhatsApp,
  IconLoader2 as Loader2,
  IconAlertTriangle as AlertTriangle,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { routineShareUrl } from '@/lib/client-app-origin'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

export function ShareRoutineModal({
  routineId,
  routineName,
  onClose,
}: {
  routineId: string
  routineName: string
  onClose: () => void
}) {
  const { supabase, name: coachName } = useCoach()

  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [shareToken, setShareToken] = React.useState<string | null>(null)
  const [enabled, setEnabled] = React.useState(true)
  const [copied, setCopied] = React.useState(false)
  const [toggling, setToggling] = React.useState(false)

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function authHeader(): Promise<Record<string, string>> {
    const { data: { session } } = await supabase.auth.getSession()
    return session ? { Authorization: `Bearer ${session.access_token}` } : {}
  }

  // Asegurar el link al abrir.
  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/routine/share-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
          body: JSON.stringify({ routine_id: routineId }),
        })
        const data = await res.json() as { share_token?: string; share_enabled?: boolean; error?: string }
        if (cancelled) return
        if (!res.ok || !data.share_token) { setError(data.error ?? 'No se pudo generar el link'); return }
        setShareToken(data.share_token)
        setEnabled(data.share_enabled ?? true)
      } catch {
        if (!cancelled) setError('Sin conexión. Probá de nuevo.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routineId])

  const url = shareToken ? routineShareUrl(shareToken) : ''

  const whatsappText = React.useMemo(() => {
    const lines = [
      `💪 *${routineName}*`,
      `${firstName(coachName)} te compartió tu rutina. Abrila y empezá 👉 ${url}`,
      '— vía BLOX',
    ]
    return lines.join('\n')
  }, [routineName, coachName, url])

  async function copyLink() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('No se pudo copiar. Copialo a mano.')
    }
  }

  function shareWhatsapp() {
    if (!url) return
    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank', 'noopener')
  }

  async function toggleEnabled() {
    if (toggling) return
    const next = !enabled
    setToggling(true)
    setEnabled(next) // optimista
    try {
      const res = await fetch('/api/routine/share-link', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({ routine_id: routineId, enabled: next }),
      })
      if (!res.ok) throw new Error()
      toast.success(next ? 'Link activado' : 'Link desactivado')
    } catch {
      setEnabled(!next) // revertir
      toast.error('No se pudo actualizar el link')
    } finally {
      setToggling(false)
    }
  }

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-routine-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        style={FONT}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pb-3 pt-6">
          <div className="min-w-0">
            <h2 id="share-routine-title" className="flex items-center gap-2 text-[18px] font-bold text-[#0C0E0C]">
              <LinkIcon className="size-[18px] text-[#2a6b4a]" />
              Compartir rutina
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-[#667069]">{routineName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-4 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        <div className="px-6 pb-6 pt-1">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-6 animate-spin text-[#2a6b4a]" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-[#FAFBF8] px-5 py-8 text-center">
              <AlertTriangle className="size-7 text-[#d97706]" />
              <p className="text-[14px] font-semibold text-[#0C0E0C]">{error}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-1 rounded-xl border border-[#E7EAE6] px-5 py-2 text-[13px] font-semibold text-[#667069] hover:bg-white"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <>
              {/* Link + copiar */}
              <div className="flex items-center gap-2 rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-1.5 pl-3.5">
                <span className="min-w-0 flex-1 truncate text-[13px] text-[#374151]">{url}</span>
                <button
                  type="button"
                  onClick={copyLink}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-bold transition-colors ${
                    copied
                      ? 'bg-[#eaf5ef] text-[#2a6b4a]'
                      : 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:opacity-95'
                  }`}
                >
                  {copied ? <><Check className="size-4" strokeWidth={2.5} /> ¡Copiado!</> : <><Copy className="size-4" /> Copiar</>}
                </button>
              </div>

              {/* Vista previa del mensaje */}
              <p className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-wider text-[#8A928C]">
                Así lo van a recibir
              </p>
              <div className="rounded-2xl rounded-tl-md bg-[#e7f6ea] px-3.5 py-2.5">
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-[#0C0E0C]">
                  {whatsappText}
                </p>
              </div>

              {/* CTA WhatsApp */}
              <button
                type="button"
                onClick={shareWhatsapp}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[15px] font-bold text-white transition-opacity hover:opacity-95 active:scale-[0.99]"
              >
                <WhatsApp className="size-5" />
                Compartir por WhatsApp
              </button>

              {/* Revocar */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E7EAE6] px-3.5 py-3">
                <div className="min-w-0 pr-3">
                  <p className="text-[13px] font-semibold text-[#0C0E0C]">Link activo</p>
                  <p className="text-[12px] leading-snug text-[#667069]">
                    Quien lo abra queda con esta rutina y puede empezar a entrenar.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label="Activar o desactivar el link"
                  onClick={toggleEnabled}
                  disabled={toggling}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${enabled ? 'bg-[var(--admin-btn)]' : 'bg-[#d1d0cb]'}`}
                >
                  <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all ${enabled ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
