'use client'

/**
 * Qué puede hacer el staff con un caso, y cómo lo aprueba.
 *
 * El principio: **Blox prepara, una persona decide**. Nada se ejecuta solo,
 * nada viene pre-tildado, y antes de cada acción con efecto se dice en una
 * línea qué va a pasar y a quién.
 *
 * "Descartar" está al mismo nivel que el resto a propósito: no hacer nada es
 * una decisión válida y es la que enseña qué señales son ruido.
 */

import * as React from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { STATUS_CONFIG } from '@/components/club/brand'
import {
  ACTIONS,
  accionesPara,
  resumenParaCopiar,
  type ActionSpec,
  type ActionType,
} from '@/lib/intelligence/actions'
import type { AthleteDecisionCase } from '@/lib/intelligence/types'
import { RULES_VERSION } from '@/lib/intelligence/types'
import { cn } from '@/lib/utils'

/** Estados que se ofrecen desde un caso. `no_seleccionado` es un concepto de
 *  convocatoria, no del plantel, así que queda afuera. */
const ESTADOS = ['disponible', 'disponible_restriccion', 'lesionado', 'recuperacion', 'ausente']

/** Botón de acción: siempre flat, jerarquía por color y peso — nunca sombra. */
function ActionButton({
  children,
  onClick,
  disabled,
  variant = 'default',
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  variant?: 'default' | 'primary' | 'quiet'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex h-8 items-center rounded-lg px-3 text-[12px] font-bold transition-colors disabled:opacity-40',
        variant === 'primary' && 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]',
        variant === 'default' && 'border border-[#E7EAE6] bg-white text-[#0C0E0C] hover:bg-[#FAFBF8]',
        variant === 'quiet' && 'text-[#667069] hover:bg-[#F3F5F2] hover:text-[#0C0E0C]',
      )}
    >
      {children}
    </button>
  )
}

export function ClubAttentionCaseActions({
  case_,
  clubId,
  slug,
  token,
  canEditRoster,
  notasEnabled,
  onResolved,
}: {
  case_: AthleteDecisionCase
  clubId: string
  slug: string
  token: string
  canEditRoster: boolean
  notasEnabled: boolean
  /** El caso se resolvió: el panel lo saca de la lista. */
  onResolved: () => void
}) {
  const [pending, setPending] = React.useState<ActionSpec | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [modo, setModo] = React.useState<'idle' | 'estado' | 'nota'>('idle')
  const [estado, setEstado] = React.useState<string | null>(null)
  const [notaBody, setNotaBody] = React.useState('')
  const [confirmDescartar, setConfirmDescartar] = React.useState(false)

  /**
   * Clave de idempotencia del intento en curso. Se genera una sola vez y
   * sobrevive a los reintentos: si el fetch corta por timeout pero el servidor
   * ya ejecutó, reintentar con la MISMA clave no manda el push dos veces.
   * Recién se limpia cuando el intento cierra bien.
   */
  const claveIntento = React.useRef<string | null>(null)

  const acciones = React.useMemo(
    () => accionesPara(case_, { canEditRoster, notasEnabled }),
    [case_, canEditRoster, notasEnabled],
  )

  async function enviar(
    decision: 'accion' | 'descartado',
    actionType: ActionType | null,
    actionPayload: Record<string, unknown> = {},
  ) {
    setBusy(true)
    claveIntento.current ??= `${case_.id}:${actionType ?? decision}:${crypto.randomUUID()}`

    try {
      const res = await fetch('/api/club/intelligence/decision', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          club_id: clubId,
          player_id: case_.athlete.id,
          client_key: claveIntento.current,
          decision,
          action_type: actionType,
          action_payload: { ...actionPayload, headline: case_.headline, slug },
          signature: case_.signature,
          rule_ids: case_.signals.map((s) => s.rule.id),
          priority: case_.priority,
          rules_version: RULES_VERSION,
          headline: case_.headline,
          evidence: case_.signals.flatMap((s) => s.evidence),
          recommendation: case_.recommendation,
        }),
      })

      const json = await res.json().catch(() => null) as
        { ok?: boolean; error?: string } | null

      // 503 = la acción se ejecutó pero falta la migración. Se dice tal cual:
      // "no pasó nada" sería mentira y "listo" también.
      if (!res.ok || json?.ok === false) {
        toast.error(json?.error ?? 'No se pudo completar la acción.')
        // La clave NO se limpia: si esto fue un timeout y el servidor sí
        // ejecutó, el reintento tiene que llegar con la misma.
        return
      }

      claveIntento.current = null
      toast.success(decision === 'descartado' ? 'Caso descartado' : 'Listo')
      onResolved()
    } catch {
      toast.error('Sin conexión. Probá de nuevo.')
    } finally {
      setBusy(false)
      setPending(null)
      setModo('idle')
      setEstado(null)
    }
  }

  function elegir(spec: ActionSpec) {
    if (spec.id === 'copiar_resumen') {
      navigator.clipboard.writeText(resumenParaCopiar(case_))
        .then(() => toast.success('Resumen copiado'))
        .catch(() => toast.error('No se pudo copiar.'))
      return
    }
    // Estas dos necesitan que la persona complete algo antes de aprobar, así
    // que abren su propio paso en vez de ir directo al diálogo.
    if (spec.id === 'cambiar_estado') { setModo('estado'); return }
    if (spec.id === 'dejar_nota') {
      setNotaBody(resumenParaCopiar(case_))
      setModo('nota')
      return
    }
    setPending(spec)
  }

  return (
    <div className="mt-3 border-t border-[#EDF0EB] pt-3">
      {modo === 'idle' && (
        <div className="flex flex-wrap items-center gap-2">
          {acciones.map((spec) => (
            <ActionButton
              key={spec.id}
              onClick={() => elegir(spec)}
              disabled={busy}
              variant={spec.orden === 1 ? 'primary' : 'default'}
            >
              {spec.label}
            </ActionButton>
          ))}
          <ActionButton variant="quiet" onClick={() => setConfirmDescartar(true)} disabled={busy}>
            Descartar
          </ActionButton>
        </div>
      )}

      {/* ── Elegir estado ─────────────────────────────────────────────────── */}
      {modo === 'estado' && (
        <div>
          <p className="mb-2 text-[12px] font-bold text-[#0C0E0C]">
            ¿A qué estado lo pasás?
          </p>
          <div className="flex flex-wrap gap-2">
            {ESTADOS.map((key) => {
              const cfg = STATUS_CONFIG[key]!
              return (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEstado(key)
                    // Se reconstruye el spec con el estado ya elegido para que
                    // el diálogo diga exactamente a qué va a quedar, y no un
                    // genérico "vas a cambiar el estado".
                    setPending({
                      ...ACTIONS.cambiar_estado,
                      describe: () => `${case_.athlete.name} va a quedar como "${cfg.label}" en el plantel. Se refleja en el semáforo y en las próximas convocatorias.`,
                    })
                  }}
                  className="inline-flex h-8 items-center rounded-lg border px-3 text-[12px] font-bold transition-opacity disabled:opacity-40"
                  style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}
                >
                  {cfg.label}
                </button>
              )
            })}
            <ActionButton variant="quiet" onClick={() => setModo('idle')} disabled={busy}>
              Cancelar
            </ActionButton>
          </div>
        </div>
      )}

      {/* ── Escribir la nota ──────────────────────────────────────────────── */}
      {modo === 'nota' && (
        <div>
          <p className="mb-2 text-[12px] font-bold text-[#0C0E0C]">Nota para el cuerpo técnico</p>
          {/* Viene con el caso escrito, pero editable y sin guardar: la ayuda
              está disponible, no es la primera puerta. */}
          <textarea
            value={notaBody}
            onChange={(e) => setNotaBody(e.target.value)}
            rows={5}
            className="w-full resize-y rounded-xl border border-[#E7EAE6] bg-white p-3 text-[13px] leading-5 text-[#302f2b] outline-none focus:border-[#2a6b4a]"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <ActionButton
              variant="primary"
              disabled={busy || !notaBody.trim()}
              onClick={() => enviar('accion', 'dejar_nota', { body: notaBody.trim() })}
            >
              Guardar nota
            </ActionButton>
            <ActionButton variant="quiet" onClick={() => setModo('idle')} disabled={busy}>
              Cancelar
            </ActionButton>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.label ?? ''}
        description={pending ? pending.describe(case_) : undefined}
        confirmLabel={pending?.label ?? 'Confirmar'}
        onConfirm={() => {
          if (!pending) return
          enviar('accion', pending.id, pending.id === 'cambiar_estado' ? { player_status: estado } : {})
        }}
        onOpenChange={(open) => {
          if (!open) { setPending(null); setModo('idle'); setEstado(null) }
        }}
      />

      <ConfirmDialog
        open={confirmDescartar}
        title="Descartar el caso"
        description="Blox lo saca de la lista y registra que no requería acción. Sirve para aprender qué señales son ruido."
        confirmLabel="Descartar"
        onConfirm={() => { setConfirmDescartar(false); enviar('descartado', null) }}
        onOpenChange={setConfirmDescartar}
      />
    </div>
  )
}
