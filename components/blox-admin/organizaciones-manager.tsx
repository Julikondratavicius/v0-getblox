'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IconBuilding as Building2, IconCheck as Check, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconPlus as Plus, IconDeviceFloppy as Save, IconTrash as Trash2, IconX as X } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useCoach } from '@/components/blox-admin/coach-context'
import {
  PLAN_FEATURES,
  type FeatureFlags,
  type Plan,
} from '@/lib/config/features.config'

// ── Tipos ────────────────────────────────────────────────────────────────────

type OrgRow = {
  id:            string
  name:          string
  slug:          string
  plan:          Plan
  features:      Partial<FeatureFlags>
  is_active:     boolean
  contact_email: string | null
  notes:         string | null
  created_at:    string
}

type TrainerRow = {
  id:    string
  name:  string
  email: string
  plan:  string
  org_id: string | null
}

// ── Constantes ───────────────────────────────────────────────────────────────

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

const ALL_FEATURE_KEYS = Object.keys(PLAN_FEATURES.free) as (keyof FeatureFlags)[]

const FEATURE_LABELS: Record<keyof FeatureFlags, string> = {
  misClientes:     'Mis atletas',
  editarCliente:   'Editar atleta',
  rutinas:         'Rutinas',
  ejercicios:      'Ejercicios',
  sesiones:        'Sesiones (RPE)',
  mensajes:        'Mensajes',
  notas:           'Notas del cuerpo técnico',
  notificaciones:  'Notificaciones',
  atencion:        'Atención (motor de señales)',
  planesDePago:    'Planes de pago',
  miNegocio:       'Dashboard',
  referidos:       'Referidos',
  wods:            'WODs',
  marcas:          'Marcas',
  programas:       'Programas',
  equipoCoaches:   'Equipo de coaches',
  reportes:        'Reportes',
  rutinasGrupales: 'Rutinas grupales',
  gruposClientes:  'Grupos de atletas',
  colaboradores:   'Colaboradores',
  plantillas:      'Plantillas (mesociclos)',
  cronometro:      'Cronómetro',
  beneficios:      'Beneficios (Partners)',
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// ── Subcomponentes ────────────────────────────────────────────────────────────

function FeatureToggle({
  featureKey,
  enabled,
  planEnabled,
  onChange,
}: {
  featureKey: keyof FeatureFlags
  enabled: boolean
  planEnabled: boolean
  onChange: (key: keyof FeatureFlags, val: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5">
      <div>
        <p className="text-[13px] font-semibold text-[#0A0A0A]">{FEATURE_LABELS[featureKey]}</p>
        {planEnabled && !enabled && (
          <p className="text-[11px] text-[#aaa]">Incluida en el plan pero desactivada</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(featureKey, !enabled)}
        className={[
          'flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          enabled ? 'bg-[var(--admin-btn)]' : 'bg-[#e0dfd9]',
        ].join(' ')}
        aria-checked={enabled}
        role="switch"
      >
        <span
          className={[
            'ml-[2px] h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
            enabled ? 'translate-x-5' : 'translate-x-0',
          ].join(' ')}
        />
      </button>
    </div>
  )
}

// ── Panel de edición de org ───────────────────────────────────────────────────

function OrgPanel({
  org,
  onSaved,
  onClose,
}: {
  org: OrgRow | null   // null = nueva
  onSaved: (org: OrgRow) => void
  onClose: () => void
}) {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const isNew = org === null

  const [name, setName] = React.useState(org?.name ?? '')
  const [slug, setSlug] = React.useState(org?.slug ?? '')
  const [plan, setPlan] = React.useState<Plan>(org?.plan ?? 'free')
  const [contactEmail, setContactEmail] = React.useState(org?.contact_email ?? '')
  const [notes, setNotes] = React.useState(org?.notes ?? '')
  const [isActive, setIsActive] = React.useState(org?.is_active ?? true)
  const [features, setFeatures] = React.useState<Partial<FeatureFlags>>(org?.features ?? {})
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const planBundle = PLAN_FEATURES[plan]

  // Auto-slug al escribir el nombre (solo en nueva org)
  React.useEffect(() => {
    if (isNew) setSlug(slugify(name))
  }, [name, isNew])

  function toggleFeature(key: keyof FeatureFlags, val: boolean) {
    setFeatures((prev) => ({ ...prev, [key]: val }))
  }

  // Features efectivas = plan + overrides
  function isEnabled(key: keyof FeatureFlags): boolean {
    if (key in features) return features[key] as boolean
    return planBundle[key]
  }

  async function handleSave() {
    if (!name.trim() || !slug.trim()) {
      setError('El nombre y el slug son obligatorios')
      return
    }
    setSaving(true)
    setError(null)

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      plan,
      features,
      is_active: isActive,
      contact_email: contactEmail.trim() || null,
      notes: notes.trim() || null,
    }

    const { data, error: err } = isNew
      ? await supabase.from('organizations').insert(payload).select().single()
      : await supabase.from('organizations').update(payload).eq('id', org!.id).select().single()

    if (err || !data) {
      setError(err?.message ?? 'Error al guardar')
      setSaving(false)
      return
    }

    onSaved(data as OrgRow)
    setSaving(false)
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-bold text-[#0A0A0A]">
          {isNew ? 'Nueva organización' : `Editar · ${org!.name}`}
        </h2>
        <button type="button" onClick={onClose} className="text-[#525252] hover:text-[#0A0A0A]">
          <X className="size-5" />
        </button>
      </div>

      {/* Datos básicos */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
            Nombre
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="CrossFit Norte"
            className="h-10 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[14px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
            Slug
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            placeholder="crossfit-norte"
            className="h-10 w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-3 font-mono text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
            Plan base
          </label>
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value as Plan)}
            className="h-10 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[14px] text-[#0A0A0A] focus:border-[#2a6b4a] focus:outline-none"
          >
            {(['free', 'pro', 'studio', 'gym', 'club'] as Plan[]).map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
            Email de contacto
          </label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="dueño@gym.com"
            className="h-10 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[14px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-[13px] font-semibold text-[#0A0A0A]">Organización activa</label>
        <button
          type="button"
          onClick={() => setIsActive((v) => !v)}
          className={[
            'flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
            isActive ? 'bg-[var(--admin-btn)]' : 'bg-[#e0dfd9]',
          ].join(' ')}
          role="switch"
          aria-checked={isActive}
        >
          <span
            className={[
              'ml-[2px] h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
              isActive ? 'translate-x-5' : 'translate-x-0',
            ].join(' ')}
          />
        </button>
      </div>

      {/* Feature overrides */}
      <div>
        <p className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[#525252]">
          Features — overrides sobre el plan {plan}
        </p>
        <p className="mb-3 text-[12px] text-[#aaa]">
          Las features del plan base ya están incluidas. Activá o desactivá individualmente para esta org.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {ALL_FEATURE_KEYS.map((key) => (
            <FeatureToggle
              key={key}
              featureKey={key}
              enabled={isEnabled(key)}
              planEnabled={planBundle[key]}
              onChange={toggleFeature}
            />
          ))}
        </div>
      </div>

      {/* Notas internas */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
          Notas internas
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Contrato firmado el… · Paga vía transferencia…"
          className="w-full rounded-xl border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
        />
      </div>

      {error && <p className="text-[13px] font-medium text-red-600">{error}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-xl border border-[#E5E5E5] px-5 text-[13px] font-semibold text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[13px] font-semibold text-[var(--admin-btn-fg)] disabled:opacity-60"
        >
          <Save className="size-4" />
          {saving ? 'Guardando…' : isNew ? 'Crear organización' : 'Guardar cambios'}
        </button>
      </div>
    </div>
  )
}

// ── Panel de trainers de una org ──────────────────────────────────────────────

function OrgTrainersPanel({ orgId, orgName }: { orgId: string; orgName: string }) {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const [trainers, setTrainers] = React.useState<TrainerRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [assignEmail, setAssignEmail] = React.useState('')
  const [assigning, setAssigning] = React.useState(false)
  const [msg, setMsg] = React.useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  React.useEffect(() => {
    void (async () => {
      setLoading(true)
      const { data } = await supabase
        .from('trainers')
        .select('id, name, email, plan, org_id')
        .eq('org_id', orgId)
      setTrainers((data ?? []) as TrainerRow[])
      setLoading(false)
    })()
  }, [supabase, orgId])

  async function handleAssign() {
    if (!assignEmail.trim()) return
    setAssigning(true)
    setMsg(null)

    const { data: found } = await supabase
      .from('trainers')
      .select('id, name, email, plan, org_id')
      .eq('email', assignEmail.trim().toLowerCase())
      .maybeSingle()

    if (!found) {
      setMsg({ type: 'err', text: 'No existe un trainer con ese email.' })
      setAssigning(false)
      return
    }

    const { error } = await supabase
      .from('trainers')
      .update({ org_id: orgId })
      .eq('id', found.id)

    if (error) {
      setMsg({ type: 'err', text: 'No se pudo asignar.' })
    } else {
      setTrainers((prev) => [...prev.filter((t) => t.id !== found.id), { ...found, org_id: orgId }])
      setAssignEmail('')
      setMsg({ type: 'ok', text: `${found.name || found.email} asignado a ${orgName}.` })
    }
    setAssigning(false)
  }

  async function handleRemove(trainerId: string) {
    const { error } = await supabase
      .from('trainers')
      .update({ org_id: null })
      .eq('id', trainerId)
    if (!error) setTrainers((prev) => prev.filter((t) => t.id !== trainerId))
  }

  return (
    <div className="mt-4 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
      <p className="mb-3 text-[13px] font-bold text-[#0A0A0A]">Coaches en esta org</p>

      {loading ? (
        <p className="text-[13px] text-[#525252]">Cargando…</p>
      ) : trainers.length === 0 ? (
        <p className="text-[13px] text-[#737373]">Ningún coach asignado todavía.</p>
      ) : (
        <div className="mb-3 flex flex-col gap-2">
          {trainers.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-[13px]">
              <div>
                <p className="font-semibold text-[#0A0A0A]">{t.name || '(sin nombre)'}</p>
                <p className="text-[11px] text-[#525252]">{t.email} · {t.plan}</p>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(t.id)}
                className="text-[#737373] hover:text-red-500"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="email"
          value={assignEmail}
          onChange={(e) => setAssignEmail(e.target.value)}
          placeholder="email del coach"
          className="h-9 flex-1 rounded-xl border border-[#E5E5E5] bg-white px-3 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAssign}
          disabled={assigning || !assignEmail.trim()}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-[var(--admin-btn)] px-3 text-[12px] font-semibold text-[var(--admin-btn-fg)] disabled:opacity-50"
        >
          <Plus className="size-3.5" />
          {assigning ? 'Asignando…' : 'Asignar'}
        </button>
      </div>

      {msg && (
        <p className={['mt-2 text-[12px] font-medium', msg.type === 'ok' ? 'text-[#2a6b4a]' : 'text-red-600'].join(' ')}>
          {msg.text}
        </p>
      )}
    </div>
  )
}

// ── Tarjeta de org ────────────────────────────────────────────────────────────

function OrgCard({
  org,
  onEdit,
  onToggleActive,
}: {
  org: OrgRow
  onEdit: (org: OrgRow) => void
  onToggleActive: (org: OrgRow) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const activeFeatures = ALL_FEATURE_KEYS.filter(
    (k) => (k in org.features ? org.features[k] : PLAN_FEATURES[org.plan][k]),
  )

  return (
    <div className={[
      'rounded-lg border bg-white transition-all',
      org.is_active ? 'border-[#E5E5E5]' : 'border-[#E5E5E5] opacity-60',
    ].join(' ')}>
      <div className="flex items-center gap-4 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
          <Building2 className="size-5 text-[#2a6b4a]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-[15px] font-bold text-[#0A0A0A]">{org.name}</p>
            {!org.is_active && (
              <span className="rounded-full bg-[#f3f4f2] px-2 py-0.5 text-[10px] font-bold uppercase text-[#525252]">
                Inactiva
              </span>
            )}
          </div>
          <p className="text-[12px] text-[#525252]">
            {org.slug} · Plan {org.plan} · {activeFeatures.length} features activas
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => onToggleActive(org)}
            className="h-8 rounded-xl border border-[#E5E5E5] px-3 text-[12px] font-semibold text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
          >
            {org.is_active ? 'Desactivar' : 'Activar'}
          </button>
          <button
            type="button"
            onClick={() => onEdit(org)}
            className="h-8 rounded-xl border border-[#E5E5E5] px-3 text-[12px] font-semibold text-[#0A0A0A] hover:bg-[#FAFAFA]"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E5E5] text-[#525252] hover:text-[#0A0A0A]"
          >
            {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-[#E5E5E5] px-4 pb-4 pt-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
            Features activas
          </p>
          <div className="flex flex-wrap gap-1.5">
            {activeFeatures.map((k) => (
              <span
                key={k}
                className="inline-flex items-center gap-1 rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-semibold text-[#2a6b4a]"
              >
                <Check className="size-3" />
                {FEATURE_LABELS[k]}
              </span>
            ))}
          </div>
          {org.contact_email && (
            <p className="mt-3 text-[12px] text-[#525252]">
              Contacto: <span className="text-[#0A0A0A]">{org.contact_email}</span>
            </p>
          )}
          {org.notes && (
            <p className="mt-1 text-[12px] text-[#525252]">{org.notes}</p>
          )}
          <OrgTrainersPanel orgId={org.id} orgName={org.name} />
        </div>
      )}
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export function OrganizacionesManager() {
  const { is_superadmin } = useCoach()
  const router = useRouter()
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const [orgs, setOrgs] = React.useState<OrgRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [panel, setPanel] = React.useState<'closed' | 'new' | OrgRow>('closed')

  // Redirigir si no es superadmin (defensa client-side)
  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  // Cargar orgs
  React.useEffect(() => {
    if (!is_superadmin) return
    void (async () => {
      const { data } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false })
      setOrgs((data ?? []) as OrgRow[])
      setLoading(false)
    })()
  }, [is_superadmin, supabase])

  async function handleToggleActive(org: OrgRow) {
    const { error } = await supabase
      .from('organizations')
      .update({ is_active: !org.is_active })
      .eq('id', org.id)
    if (!error) {
      setOrgs((prev) => prev.map((o) => o.id === org.id ? { ...o, is_active: !o.is_active } : o))
    }
  }

  function handleSaved(saved: OrgRow) {
    setOrgs((prev) => {
      const exists = prev.some((o) => o.id === saved.id)
      return exists ? prev.map((o) => o.id === saved.id ? saved : o) : [saved, ...prev]
    })
    setPanel('closed')
  }

  const panelOrg = panel === 'closed' || panel === 'new' ? null : panel

  if (!is_superadmin) return null

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA] px-4 py-6 sm:px-8" style={FONT}>
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-bold text-[#0A0A0A]">Organizaciones</h1>
            <p className="text-[13px] text-[#525252]">
              Empresas y marcas con acceso custom a BLOX. Solo visible para superadmin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPanel('new')}
            className="flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-semibold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" />
            Nueva org
          </button>
        </div>

        {/* Panel de edición */}
        {panel !== 'closed' && (
          <div className="mb-6 rounded-lg border border-[#E5E5E5] bg-white p-6">
            <OrgPanel
              org={panelOrg}
              onSaved={handleSaved}
              onClose={() => setPanel('closed')}
            />
          </div>
        )}

        {/* Lista de orgs */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#E5E5E5] border-t-[#2a6b4a]" />
          </div>
        ) : orgs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E5E5E5] p-12 text-center">
            <Building2 className="mx-auto mb-3 size-8 text-[#737373]" />
            <p className="text-[15px] font-semibold text-[#0A0A0A]">Ninguna organización creada</p>
            <p className="mt-1 text-[13px] text-[#525252]">
              Creá una para asignarle features custom a un conjunto de coaches.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {orgs.map((org) => (
              <OrgCard
                key={org.id}
                org={org}
                onEdit={(o) => setPanel(o)}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
