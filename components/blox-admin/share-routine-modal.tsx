'use client'

/**
 * Modal "Compartir rutina".
 *
 * Genera (o reusa) el link compartible de una rutina para copiarlo y pegarlo en
 * el grupo. Quien lo abra cae en el embudo /r/[token]: se identifica y la rutina
 * se le asigna sola.
 *
 * Nota: los botones NO usan la clase `bg-[var(--admin-btn)]` porque una regla
 * global de .blox-admin le fuerza min-height/padding de CTA. Usamos el token por
 * `style` inline, que no matchea ese selector.
 */

import * as React from 'react'
import {
  IconX as X,
  IconLink as LinkIcon,
  IconCheck as Check,
  IconCopy as Copy,
  IconLoader2 as Loader2,
  IconAlertTriangle as AlertTriangle,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { routineShareUrl } from '@/lib/client-app-origin'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

export function ShareRoutineModal({
  routineId,
  routineName,
  onClose,
}: {
  routineId: string
  routineName: string
  onClose: () => void
}) {
  const { supabase } = useCoach()

  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [shareToken, setShareToken] = React.useState<string | null>(null)
  // Sello de la última edición: hace que la URL cambie cuando cambia la rutina,
  // así WhatsApp vuelve a leer el preview en vez de servir el que cacheó.
  const [version, setVersion] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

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
        const data = await res.json() as { share_token?: string; version?: string | null; error?: string }
        if (cancelled) return
        if (!res.ok || !data.share_token) { setError(data.error ?? 'No se pudo generar el link'); return }
        setShareToken(data.share_token)
        setVersion(data.version ?? null)
      } catch {
        if (!cancelled) setError('Sin conexión. Probá de nuevo.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routineId])

  const url = shareToken ? routineShareUrl(shareToken, version) : ''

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
        className="w-full max-w-[440px] rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        style={FONT}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pb-3 pt-6">
          <div className="min-w-0">
            <h2 id="share-routine-title" className="flex items-center gap-2 text-[18px] font-bold text-[#0A0A0A]">
              <LinkIcon className="size-[18px] text-[#2a6b4a]" />
              Compartir rutina
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-[#525252]">{routineName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="ml-4 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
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
            <div className="flex flex-col items-center gap-3 rounded-xl bg-[#FAFAFA] px-5 py-8 text-center">
              <AlertTriangle className="size-7 text-[#d97706]" />
              <p className="text-[14px] font-semibold text-[#0A0A0A]">{error}</p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="mt-1 rounded-xl px-5 py-2 text-[13px] font-semibold text-[#525252] hover:bg-white"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <>
              <p className="mb-1.5 text-[12px] text-[#525252]">
                Copiá el link y pegalo en el grupo. Quien lo abra queda con esta rutina.
              </p>

              {/* Link + copiar (ancho fijo del botón para que el input no se mueva) */}
              <div className="flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-1.5 pl-3.5">
                <span className="min-w-0 flex-1 truncate text-[13px] text-[#374151]">{url}</span>
                <button
                  type="button"
                  onClick={copyLink}
                  aria-label="Copiar link"
                  className="flex h-10 w-[132px] shrink-0 items-center justify-center gap-1.5 rounded-lg text-[13px] font-bold transition-colors"
                  style={copied
                    ? { background: '#eaf5ef', color: '#2a6b4a' }
                    : { background: 'var(--admin-btn)', color: 'var(--admin-btn-fg)' }}
                >
                  {copied
                    ? <><Check className="size-4" strokeWidth={2.5} /> ¡Copiado!</>
                    : <><Copy className="size-4" /> Copiar</>}
                </button>
              </div>

              {/* Qué pasa cuando lo abren. Ocupa el lugar del viejo panel de
                  seguridad para que el modal no se achique, y de paso le dice
                  al coach que no tiene que hacer nada más después de pegarlo. */}
              <div className="mt-4 rounded-xl bg-[#FAFAFA] px-4 py-3.5">
                <p className="mb-2.5 text-[12px] font-bold uppercase tracking-wider text-[#737373]">
                  Cuando lo abren
                </p>
                <ol className="flex flex-col gap-2.5">
                  {[
                    'Se identifican con su documento, o entran si ya tienen cuenta.',
                    'La rutina les queda asignada sola.',
                    'La ven en su app, sin que tengas que hacer nada más.',
                  ].map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full bg-[#eaf5ef] text-[10px] font-bold text-[#2a6b4a]">
                        {i + 1}
                      </span>
                      <span className="text-[12px] leading-snug text-[#525252]">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
