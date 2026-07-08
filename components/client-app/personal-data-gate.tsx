'use client'

/**
 * Modal de datos personales del atleta.
 *
 * Aparece en cada sesión a quien le falte teléfono y/o documento (tipo + número),
 * para que el cuerpo técnico tenga un mejor seguimiento. Solo pide lo que falta.
 * Se puede omitir: se vuelve a preguntar la próxima sesión (skip por sessionStorage,
 * no persiste entre reaperturas de la app).
 *
 * Guarda vía POST /api/client/complete-onboarding (teléfono → clients, documento →
 * jugador de club). El número de identificación, una vez cargado, no se vuelve a pedir.
 */

import { useEffect, useState } from 'react'
import { IconX, IconUser } from '@tabler/icons-react'
import { validatePhone, composePhone } from '@/lib/identity/phone'

const COUNTRY_CODES = [
  { code: '+54', flag: '🇦🇷', label: 'AR +54' },
  { code: '+52', flag: '🇲🇽', label: 'MX +52' },
  { code: '+57', flag: '🇨🇴', label: 'CO +57' },
  { code: '+56', flag: '🇨🇱', label: 'CL +56' },
  { code: '+598', flag: '🇺🇾', label: 'UY +598' },
  { code: '+51', flag: '🇵🇪', label: 'PE +51' },
  { code: '+55', flag: '🇧🇷', label: 'BR +55' },
  { code: '+1', flag: '🇺🇸', label: 'US +1' },
  { code: '+34', flag: '🇪🇸', label: 'ES +34' },
]

type PersonalData = {
  whatsapp: string | null
  ask_document: boolean
  document_type: string | null
  document_number: string | null
  needs_onboarding: boolean
}

const inputCls =
  'h-12 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-3 text-[15px] text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)'

export function PersonalDataGate({ token }: { token: string }) {
  const [open, setOpen] = useState(false)
  const [askPhone, setAskPhone] = useState(false)
  const [askDoc, setAskDoc] = useState(false)
  const [existingWhatsapp, setExistingWhatsapp] = useState<string | null>(null)
  const [countryCode, setCountryCode] = useState('+54')
  const [phone, setPhone] = useState('')
  const [docType, setDocType] = useState('DNI')
  const [docNumber, setDocNumber] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const skipKey = `blox_pd_skip_${token}`

  useEffect(() => {
    try { if (sessionStorage.getItem(skipKey)) return } catch { /* sin sessionStorage */ }
    let active = true
    void fetch(`/api/client/complete-onboarding?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PersonalData | null) => {
        if (!active || !d || !d.needs_onboarding) return
        setExistingWhatsapp(d.whatsapp)
        setAskPhone(!d.whatsapp)
        setAskDoc(d.ask_document && !d.document_number)
        setOpen(true)
      })
      .catch(() => { /* si falla el fetch no bloqueamos la app */ })
    return () => { active = false }
  }, [token, skipKey])

  if (!open) return null

  const phoneOk = !askPhone || validatePhone(countryCode, phone).ok
  const docOk = !askDoc || !!docNumber.trim()
  const canSave = phoneOk && docOk

  function skip() {
    try { sessionStorage.setItem(skipKey, '1') } catch { /* noop */ }
    setOpen(false)
  }

  async function save() {
    if (askPhone) {
      const check = validatePhone(countryCode, phone)
      if (!check.ok) { setError(check.message ?? 'Revisá tu número.'); return }
    }
    if (askDoc && !docNumber.trim()) { setError('Ingresá tu número de documento.'); return }

    setSaving(true); setError(null)
    const whatsapp = askPhone ? composePhone(countryCode, phone) : existingWhatsapp

    const res = await fetch('/api/client/complete-onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_token: token,
        whatsapp,
        document_type: askDoc ? docType : null,
        document_number: askDoc ? docNumber.trim() : null,
      }),
    })
    const data = await res.json().catch(() => ({})) as { ok?: boolean; error?: string }
    if (!res.ok || !data.ok) {
      setError(data.error ?? 'No se pudieron guardar tus datos. Intentá de nuevo.')
      setSaving(false)
      return
    }
    setOpen(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pd-gate-title"
      className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.55)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      onClick={(e) => { if (e.target === e.currentTarget && !saving) skip() }}
    >
      <div className="max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-2xl bg-(--app-surface) shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-(color:--app-border-2) px-5 py-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-(--app-accent-soft)">
            <IconUser className="size-5 text-(color:--app-accent-fg)" stroke={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="pd-gate-title" className="text-[18px] font-bold leading-tight text-(color:--app-text)">
              Completá tus datos
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-(color:--app-text-muted)">
              Tu club necesita estos datos para tu ficha y para cuidar mejor tu seguimiento.
            </p>
          </div>
          <button
            type="button"
            onClick={skip}
            disabled={saving}
            aria-label="Omitir por ahora"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-(color:--app-text-muted) transition-colors hover:bg-(--app-bg) disabled:opacity-40"
          >
            <IconX className="size-4" />
          </button>
        </div>

        {/* Campos */}
        <div className="flex flex-col gap-5 px-5 py-6">
          {askDoc && (
            <div>
              <label className="mb-2 block text-[12px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
                Documento
              </label>
              <div className="grid grid-cols-[96px_1fr] gap-2">
                <select
                  value={docType}
                  onChange={(e) => { setDocType(e.target.value); setError(null) }}
                  className="h-12 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-2 text-[15px] text-(color:--app-text) focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                >
                  <option value="DNI">DNI</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="CI">CI</option>
                  <option value="Otro">Otro</option>
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  value={docNumber}
                  onChange={(e) => { setDocNumber(e.target.value); setError(null) }}
                  placeholder="Ej: 40123456"
                  maxLength={40}
                  className={inputCls}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-(color:--app-text-muted)">
                Revisalo bien: el número de documento después no se puede editar.
              </p>
            </div>
          )}

          {askPhone && (
            <div>
              <label className="mb-2 block text-[12px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">
                Teléfono
              </label>
              <div className="grid grid-cols-[112px_1fr] gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => { setCountryCode(e.target.value); setError(null) }}
                  className="h-12 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-2 text-[15px] text-(color:--app-text) focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
                  ))}
                </select>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(null) }}
                  placeholder="Tu número sin el 0 ni el 15"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>
          )}
        </div>

        {/* Acciones */}
        <div className="flex flex-col gap-2 border-t border-(color:--app-border-2) px-5 py-4">
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !canSave}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-(color:--app-btn-fg) transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: 'var(--app-btn)' }}
          >
            {saving
              ? <div className="size-5 animate-spin rounded-full border-2 border-(color:--app-btn-fg) border-t-transparent" />
              : 'Guardar y continuar'}
          </button>
          <button
            type="button"
            onClick={skip}
            disabled={saving}
            className="h-11 w-full rounded-xl text-[14px] font-semibold text-(color:--app-text-muted) transition-colors hover:bg-(--app-bg) disabled:opacity-40"
          >
            Omitir por ahora
          </button>
        </div>
      </div>
    </div>
  )
}
