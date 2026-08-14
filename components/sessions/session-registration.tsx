'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Smartphone } from 'lucide-react'
import { SessionSection } from './ui/session-section'
import { SessionMedia } from './ui/session-media'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/** La sección presenta la acción; el formulario vive en el modal compartido. */
export function SessionRegistration({ session }: { session: BloxSession }) {
  const { registration } = session

  return (
    <SessionSection id="inscripcion" tone="deep">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:gap-20">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[var(--session-mint)]">
            {registration.eyebrow}
          </p>
          <h2 className="mt-6 text-[clamp(32px,5.4vw,58px)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--session-paper)]">
            {registration.headline}
          </h2>
          <p className="mt-6 max-w-[48ch] text-[16px] leading-[1.62] text-white/65 sm:text-[17.5px]">
            {registration.body}
          </p>

          <div className="mt-10 flex flex-col items-start gap-4">
            <SessionCta session={session}>{registration.cta}</SessionCta>
            <p className="text-[13.5px] text-white/55">{registration.microcopy}</p>
          </div>
        </div>

        <DesktopHandoff session={session} />
      </div>
    </SessionSection>
  )
}

/** QR (o el link, mientras no haya QR) para pasar de la compu al teléfono. */
function DesktopHandoff({ session }: { session: BloxSession }) {
  const { publicUrl, qr } = session.registration
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (copyState === 'idle') return
    const timeout = setTimeout(() => setCopyState('idle'), 2400)
    return () => clearTimeout(timeout)
  }, [copyState])

  async function copy() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <aside className="hidden self-start rounded-[24px] border border-white/12 bg-white/[0.04] p-7 lg:block">
      <p className="flex items-center gap-2 text-[14px] font-medium text-white/70">
        <Smartphone className="size-4 shrink-0 text-[var(--session-mint)]" strokeWidth={1.9} aria-hidden />
        ¿Preferís seguir desde el teléfono?
      </p>

      {qr.src ? (
        <div className="mt-5 overflow-hidden rounded-2xl bg-[var(--session-paper)] p-3">
          <SessionMedia media={qr} className="object-contain" />
        </div>
      ) : (
        <p className="mt-5 break-all rounded-2xl border border-white/10 bg-black/25 px-4 py-3.5 text-[13px] leading-[1.5] text-white/55">
          {publicUrl.replace(/^https?:\/\//, '')}
        </p>
      )}

      <button
        type="button"
        onClick={copy}
        className="session-cta mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-[13.5px] font-semibold text-white/80 hover:border-[var(--session-mint)] hover:text-[var(--session-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
      >
        {copyState === 'copied' ? (
          <>
            <Check className="size-4" strokeWidth={2.4} aria-hidden />
            Link copiado
          </>
        ) : (
          <>
            <Copy className="size-4" strokeWidth={2} aria-hidden />
            Copiar el link
          </>
        )}
      </button>

      <p role="status" aria-live="polite" className="sr-only">
        {copyState === 'copied' ? 'Link copiado al portapapeles.' : ''}
      </p>

      {copyState === 'failed' && (
        <p className="mt-3 text-[12.5px] leading-[1.5] text-white/50">
          No pudimos copiarlo. Seleccioná el link de arriba y copialo a mano.
        </p>
      )}
    </aside>
  )
}
