'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconArrowRight as ArrowRight,
  IconCheck as Check,
  IconChevronDown as ChevronDown,
  IconTicket as Ticket,
  IconUsers as Users,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { cn } from '@/lib/utils'
import { initialsFrom, colorFrom, type Partner, type PartnerOffer, type OfferStatus } from '@/lib/partners'
import { DISCOUNT_OPTIONS } from '@/lib/schemas/partner-offer'
import { PARTNER_CATEGORIES } from '@/lib/schemas/partner-application'
import { appendLocal, localId, readLocal } from '@/lib/partners-local'
import {
  FONT,
  AthletePreviewCard,
  authHeaders,
  categoryLabel,
  validityLabel,
} from '@/components/blox-admin/partners-shared'

const STEPS = ['El beneficio', 'El canje', 'Publicación'] as const

export function PartnerOfferForm({ initialPartnerId }: { initialPartnerId?: string }) {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const { setItems } = useBreadcrumb()

  const [partners, setPartners] = React.useState<Partner[]>([])
  const [step, setStep] = React.useState(0)
  const [saving, setSaving] = React.useState(false)

  // ── Estado del beneficio ──────────────────────────────────────────────────
  const [partnerId, setPartnerId] = React.useState<string | null>(initialPartnerId ?? null)
  const [partnerName, setPartnerName] = React.useState('')
  const [discount, setDiscount] = React.useState<number | null>(20)
  const [customDiscount, setCustomDiscount] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [category, setCategory] = React.useState<string>('nutrition')
  const [code, setCode] = React.useState('')
  const [terms, setTerms] = React.useState('')
  const [schedule, setSchedule] = React.useState<'now' | 'scheduled'>('now')
  const [startsAt, setStartsAt] = React.useState('')
  const [endsAt, setEndsAt] = React.useState('')

  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  React.useEffect(() => {
    setItems([{ label: 'Partners', href: '/blox/admin/partners' }, { label: 'Nuevo beneficio' }])
    return () => setItems([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cargar partners para el combobox (DB + locales).
  React.useEffect(() => {
    let alive = true
    async function load() {
      const local = readLocal()
      let db: Partner[] = []
      try {
        const res = await fetch('/api/blox-admin/partners', { headers: await authHeaders(supabase) })
        if (res.ok) db = ((await res.json()) as { partners?: Partner[] }).partners ?? []
      } catch { /* sin DB: sólo locales */ }
      if (!alive) return
      const seen = new Set(db.map((p) => p.id))
      const merged = [...local.partners.filter((p) => !seen.has(p.id)), ...db]
      setPartners(merged)
      const preset = merged.find((p) => p.id === initialPartnerId)
      if (preset) setPartnerName(preset.name)
    }
    load()
    return () => { alive = false }
  }, [supabase, initialPartnerId])

  const effectiveDiscount = discount === null
    ? (customDiscount ? Number(customDiscount) : null)
    : discount
  const title = effectiveDiscount ? `${effectiveDiscount}% de descuento` : 'Beneficio'
  const selectedPartner = partners.find((p) => p.id === partnerId) ?? null
  const previewName = selectedPartner?.name || partnerName

  const previewValidity = schedule === 'now'
    ? 'Siempre activo'
    : validityLabel(startsAt || null, endsAt || null)

  function canContinue(): boolean {
    if (step === 0) return Boolean((partnerId || partnerName.trim()) && effectiveDiscount)
    if (step === 1) return code.trim().length > 0
    return true
  }

  async function save() {
    if (saving) return
    if (!partnerId && !partnerName.trim()) {
      toast.error('Elegí o escribí una marca partner.')
      setStep(0)
      return
    }
    if (!effectiveDiscount) {
      toast.error('Elegí el porcentaje del beneficio.')
      setStep(0)
      return
    }
    if (!code.trim()) {
      toast.error('Cargá el código del beneficio.')
      setStep(1)
      return
    }

    setSaving(true)
    const status: OfferStatus = schedule === 'now' ? 'active' : 'scheduled'
    const payload = {
      partner_id: partnerId,
      partner_name: partnerId ? null : partnerName.trim(),
      title,
      discount_percent: effectiveDiscount,
      description: description.trim(),
      category,
      code: code.trim(),
      terms: terms.trim(),
      status,
      starts_at: schedule === 'scheduled' && startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: schedule === 'scheduled' && endsAt ? new Date(endsAt).toISOString() : null,
    }

    try {
      const res = await fetch('/api/blox-admin/partners/offers', {
        method: 'POST',
        headers: await authHeaders(supabase),
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        const json = (await res.json()) as { offer: PartnerOffer; partner: Partner | null }
        toast.success('Beneficio guardado.')
        const destId = json.offer.partner_id
        router.push(`/blox/admin/partners/${destId}`)
        return
      }
      throw new Error('API no disponible')
    } catch {
      // Fallback local para no romper la demo si la migración no corrió.
      saveLocalFallback(status, payload.starts_at, payload.ends_at)
      toast.success('Beneficio guardado (modo local).')
    }
  }

  function saveLocalFallback(status: OfferStatus, startsIso: string | null, endsIso: string | null) {
    const now = new Date().toISOString()
    let partner = selectedPartner
    if (!partner) {
      const name = partnerName.trim()
      partner = {
        id: localId(), name, category, website: null, contact_name: null,
        support_email: null, initials: initialsFrom(name), color: colorFrom(name),
        logo_url: null, status: 'active', created_at: now,
      }
    }
    const offer: PartnerOffer = {
      id: localId(),
      partner_id: partner.id,
      title,
      discount_percent: effectiveDiscount,
      description: description.trim() || null,
      category,
      code: code.trim() || null,
      terms: terms.trim() || null,
      audience: 'all_athletes',
      status,
      starts_at: startsIso,
      ends_at: endsIso,
      created_at: now,
    }
    appendLocal(offer, selectedPartner ? null : partner)
    router.push(`/blox/admin/partners/${partner.id}`)
  }

  if (!is_superadmin) return null

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 sm:py-7">
        <header className="pb-5">
          <h1 className="text-[24px] font-black tracking-[-0.03em] text-[#0A0A0A] sm:text-[28px]">Nuevo beneficio</h1>
          <p className="mt-1 text-[13px] text-[#525252]">Definí el beneficio, cómo se canjea y cuándo se activa. A la derecha ves cómo lo recibe el atleta.</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {/* Pasos */}
            <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-[#E5E5E5] bg-white p-1">
              {STEPS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(i)}
                  className={cn(
                    'flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-[12px] font-bold transition-colors duration-150',
                    step === i ? 'bg-[#123528] text-white' : i < step ? 'text-[#216B43]' : 'text-[#7A847D] hover:bg-[#F5F7F4]',
                  )}
                >
                  <span className={cn('flex size-5 items-center justify-center rounded-full border text-[9px]', step === i ? 'border-white/25 bg-white/10' : i < step ? 'border-[#B9DFC9] bg-[#EAF7EF]' : 'border-[#DDE1DC] bg-white')}>
                    {i < step ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 sm:p-6">
              {step === 0 && (
                <div className="space-y-5">
                  <PartnerCombobox
                    partners={partners}
                    partnerId={partnerId}
                    partnerName={partnerName}
                    onPick={(p) => { setPartnerId(p.id); setPartnerName(p.name); if (p.category) setCategory(p.category) }}
                    onType={(v) => { setPartnerId(null); setPartnerName(v) }}
                  />

                  <Field label="Beneficio principal" hint="Es un selector: el porcentaje se acuerda con la marca.">
                    <div className="flex flex-wrap gap-2">
                      {DISCOUNT_OPTIONS.map((d) => (
                        <Chip key={d} active={discount === d} onClick={() => { setDiscount(d); setCustomDiscount('') }}>{d}%</Chip>
                      ))}
                      <Chip active={discount === null} onClick={() => setDiscount(null)}>Otro %</Chip>
                    </div>
                    {discount === null && (
                      <div className="mt-3 flex items-center gap-2">
                        <input
                          type="number" min={1} max={100} value={customDiscount}
                          onChange={(e) => setCustomDiscount(e.target.value)}
                          placeholder="Ej: 35"
                          className="h-10 w-28 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
                        />
                        <span className="text-[13px] font-bold text-[#525252]">% de descuento</span>
                      </div>
                    )}
                  </Field>

                  <Field label="Descripción breve" hint="Una línea. Es lo que lee el atleta en la tarjeta.">
                    <textarea
                      value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
                      placeholder="Un beneficio para acompañar los días de más carga."
                      className="w-full resize-none rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#2A6B4A]"
                    />
                  </Field>

                  <Field label="Categoría">
                    <div className="relative">
                      <select
                        value={category} onChange={(e) => setCategory(e.target.value)}
                        className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white px-3 pr-9 text-[13px] outline-none focus:border-[#2A6B4A]"
                      >
                        {PARTNER_CATEGORIES.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#737373]" />
                    </div>
                  </Field>

                  <AudienceNote />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-3 rounded-xl border border-[#D6E5DC] bg-[#F7FBF8] p-4">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#2A6B4A] ring-1 ring-[#DDE6E0]"><Ticket className="size-5" /></span>
                    <div>
                      <p className="text-[13px] font-bold text-[#0A0A0A]">Canje por código único</p>
                      <p className="text-[11px] text-[#525252]">Por ahora todos los beneficios se entregan con un código.</p>
                    </div>
                  </div>

                  <Field label="Código" hint="Se define con la marca. Es el que usa el atleta al comprar.">
                    <input
                      value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="BLOX20"
                      className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 font-mono text-[13px] uppercase tracking-wide outline-none focus:border-[#2A6B4A]"
                    />
                  </Field>

                  <Field label="Condiciones y responsable" hint="Opcional. Quién lo entrega, soporte y reglas. Se cierra con la marca.">
                    <textarea
                      value={terms} onChange={(e) => setTerms(e.target.value)} rows={3}
                      placeholder="Lo entrega la marca. Válido una vez por atleta. Consultas: soporte@marca.com"
                      className="w-full resize-none rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#2A6B4A]"
                    />
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <Field label="¿Cuándo se activa?">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <OptionCard active={schedule === 'now'} onClick={() => setSchedule('now')} title="Activar ahora" detail="Queda activo desde hoy, sin fecha de fin." />
                      <OptionCard active={schedule === 'scheduled'} onClick={() => setSchedule('scheduled')} title="Programar" detail="Definís inicio y fin." />
                    </div>
                  </Field>

                  {schedule === 'scheduled' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Inicio">
                        <input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]" />
                      </Field>
                      <Field label="Fin">
                        <input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]" />
                      </Field>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                    <p className="text-[12px] font-bold text-[#0A0A0A]">Resumen</p>
                    <p className="mt-1 text-[12px] leading-5 text-[#525252]">
                      <b>{title}</b> con {previewName || 'la marca'}. Lo reciben todos los atletas. {previewValidity}.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Navegación */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => (step === 0 ? router.push('/blox/admin/partners') : setStep((s) => s - 1))}
                className="h-11 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[13px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4]"
              >
                {step === 0 ? 'Cancelar' : 'Volver'}
              </button>
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  disabled={!canContinue()}
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-40"
                >
                  Continuar <ArrowRight className="size-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={save}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-60"
                >
                  {saving ? 'Guardando…' : 'Guardar propuesta'}
                </button>
              )}
            </div>
          </div>

          {/* Preview en vivo */}
          <div className="lg:sticky lg:top-5 lg:self-start">
            <AthletePreviewCard
              title={title}
              description={description}
              category={category}
              partnerName={previewName}
              partnerInitials={selectedPartner?.initials}
              partnerColor={selectedPartner?.color}
              validity={previewValidity}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function PartnerCombobox({
  partners,
  partnerId,
  partnerName,
  onPick,
  onType,
}: {
  partners: Partner[]
  partnerId: string | null
  partnerName: string
  onPick: (p: Partner) => void
  onType: (v: string) => void
}) {
  const [open, setOpen] = React.useState(false)
  const q = partnerName.trim().toLowerCase()
  const matches = partners.filter((p) => !q || p.name.toLowerCase().includes(q))
  const exact = partners.some((p) => p.name.toLowerCase() === q)

  return (
    <Field label="Partner" hint="Elegí una marca existente o escribí una nueva.">
      <div className="relative">
        <input
          value={partnerName}
          onChange={(e) => { onType(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Nombre de la marca"
          className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
        />
        {open && (matches.length > 0 || (q && !exact)) && (
          <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-[#E5E5E5] bg-white py-1 shadow-[0_12px_32px_rgba(12,30,20,0.12)]">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => { e.preventDefault(); onPick(p); setOpen(false) }}
                className={cn('flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-[#FAFAFA]', partnerId === p.id && 'bg-[#F4FAF6]')}
              >
                <span className="flex size-6 items-center justify-center rounded-md text-[9px] font-black text-white" style={{ backgroundColor: p.color || '#123528' }}>
                  {p.initials || initialsFrom(p.name)}
                </span>
                <span className="truncate font-semibold text-[#0A0A0A]">{p.name}</span>
                <span className="ml-auto text-[11px] text-[#737373]">{categoryLabel(p.category)}</span>
              </button>
            ))}
            {q && !exact && (
              <div className="border-t border-[#EFF1EE] px-3 py-2 text-[12px] text-[#2A6B4A]">
                Se creará la marca <b>“{partnerName.trim()}”</b>
              </div>
            )}
          </div>
        )}
      </div>
    </Field>
  )
}

function AudienceNote() {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3">
      <Users className="size-4 text-[#2A6B4A]" />
      <p className="text-[12px] text-[#525252]">Lo reciben <b className="text-[#0A0A0A]">todos los atletas</b>. La segmentación por plan llega más adelante.</p>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-9 rounded-lg border px-3.5 text-[13px] font-bold transition-colors duration-150',
        active ? 'border-[#2A6B4A] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#CDD4CE]',
      )}
    >
      {children}
    </button>
  )
}

function OptionCard({ active, onClick, title, detail }: { active: boolean; onClick: () => void; title: string; detail: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-xl border p-4 text-left transition-colors duration-150',
        active ? 'border-[#B8DCC7] bg-[#F4FAF6]' : 'border-[#E5E5E5] bg-white hover:bg-[#FAFAFA]',
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold text-[#0A0A0A]">{title}</p>
        <span className={cn('flex size-4 items-center justify-center rounded-full border', active ? 'border-[#2A6B4A] bg-[#2A6B4A] text-white' : 'border-[#CDD4CE]')}>
          {active && <Check className="size-3" strokeWidth={3} />}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-[#7A847D]">{detail}</p>
    </button>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-[12px] font-bold text-[#3F4B43]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11px] text-[#737373]">{hint}</span>}
    </div>
  )
}
