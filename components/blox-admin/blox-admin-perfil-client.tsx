'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { IconCamera as Camera, IconCheck as Check, IconChevronDown as ChevronDown, IconChevronRight as ChevronRight, IconUsers as Users, IconBarbell as Dumbbell, IconBolt as Zap, IconAward as Award, IconUser as User, IconPhone as Phone, IconMail as Mail, IconCalendar as Calendar, IconFileText as FileText, IconShield as Shield, IconLoader2 as Loader2, IconMessageHeart as MessageSquareHeart, IconPlayerPlay as PlayCircle, IconLogout as LogOut } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { useCoach } from '@/components/blox-admin/coach-context'
import { PLAN_META } from '@/lib/config/features.config'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'
import { FeedbackModal } from '@/components/feedback/feedback-modal'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type FormValues = {
  firstName: string
  lastName: string
  email: string
  documentType: string
  documentNumber: string
  birthDate: string
  phone: string
  gender: string
}

type CoachStats = {
  clientCount: number
  routineCount: number
}

const EMPTY_FORM: FormValues = {
  firstName: '',
  lastName: '',
  email: '',
  documentType: '',
  documentNumber: '',
  birthDate: '',
  phone: '',
  gender: '',
}

const DOC_TYPES = ['DNI', 'Pasaporte', 'CUIL', 'CUIT', 'Otro']
const GENDERS   = ['Masculino', 'Femenino', 'No binario', 'Prefiero no decir']

// ─── Subcomponentes ───────────────────────────────────────────────────────────

function FieldRow({
  label,
  icon,
  children,
}: {
  label: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 py-4 border-b border-[#F3F5F2] last:border-0">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F3F5F2] text-[#667069]">
        {icon}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667069]">{label}</span>
        {children}
      </div>
    </div>
  )
}

function InlineInput({
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder ?? '—'}
      className="w-full bg-transparent text-[15px] font-semibold text-[#0C0E0C] placeholder:text-[#8A928C] outline-none focus:border-b focus:border-[#2a6b4a] transition-colors"
    />
  )
}

function InlineSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  options: string[]
  placeholder?: string
}) {
  return (
    <div className="flex items-center gap-1">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 appearance-none bg-transparent text-[15px] font-semibold text-[#0C0E0C] outline-none"
      >
        <option value="">{placeholder ?? '—'}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="size-4 shrink-0 text-[#8A928C] pointer-events-none" />
    </div>
  )
}

// ─── Quick link card ──────────────────────────────────────────────────────────

function QuickLink({
  href,
  label,
  sub,
  icon,
}: {
  href: string
  label: string
  sub: string
  icon: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-lg border border-[#E7EAE6] bg-white p-4 transition-all hover:border-[#2a6b4a]/30 hover:bg-[#f5fbf7]"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a] transition-colors group-hover:bg-[#dcf5e8]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold text-[#0C0E0C]">{label}</p>
        <p className="text-[12px] text-[#667069]">{sub}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-[#8A928C] transition-colors group-hover:text-[#2a6b4a]" />
    </Link>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function BloxAdminPerfilClient() {
  const { trainerId, supabase, plan, signOut } = useCoach()
  const planMeta = PLAN_META[plan] ?? PLAN_META.free

  const [form, setForm] = useState<FormValues>(EMPTY_FORM)
  const initialRef = useRef<FormValues>(EMPTY_FORM)
  const [stats, setStats] = useState<CoachStats>({ clientCount: 0, routineCount: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Avatar
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Carga inicial ──────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const [profileRes, clientsRes, routinesRes] = await Promise.all([
          supabase
            .from('trainers')
            .select('name, email, phone, document_type, document_number, birth_date, gender, avatar_url')
            .eq('id', trainerId)
            .maybeSingle(),
          supabase
            .from('clients')
            .select('*', { count: 'exact', head: true })
            .eq('trainer_id', trainerId),
          supabase
            .from('routines')
            .select('*', { count: 'exact', head: true })
            .eq('trainer_id', trainerId),
        ])

        if (profileRes.data) {
          const raw = profileRes.data as Record<string, string | null>
          const parts = (raw.name ?? '').trim().split(/\s+/)
          const initial: FormValues = {
            firstName:      parts[0] ?? '',
            lastName:       parts.slice(1).join(' '),
            email:          raw.email           ?? '',
            documentType:   raw.document_type   ?? '',
            documentNumber: raw.document_number ?? '',
            birthDate:      raw.birth_date      ?? '',
            phone:          raw.phone           ?? '',
            gender:         raw.gender          ?? '',
          }
          setForm(initial)
          initialRef.current = initial
          if (raw.avatar_url) setAvatarUrl(raw.avatar_url)
        }

        setStats({
          clientCount: clientsRes.count ?? 0,
          routineCount: routinesRes.count ?? 0,
        })
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [trainerId, supabase])

  // ── Helpers ────────────────────────────────────────────────────────────────
  function update(field: keyof FormValues, value: string) {
    setSaved(false)
    setError(null)
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const dirty = (Object.keys(form) as (keyof FormValues)[]).some(
    (k) => form[k] !== initialRef.current[k],
  )

  // ── Guardar ────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!dirty || saving) return
    setSaving(true)
    setError(null)
    try {
      const fullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(' ')

      const { error: dbErr } = await supabase
        .from('trainers')
        .update({
          name:            fullName || null,
          email:           form.email.trim()          || null,
          phone:           form.phone.trim()           || null,
          document_type:   form.documentType           || null,
          document_number: form.documentNumber.trim()  || null,
          birth_date:      form.birthDate              || null,
          gender:          form.gender                 || null,
        })
        .eq('id', trainerId)

      if (dbErr) throw dbErr

      initialRef.current = { ...form }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('No se pudieron guardar los cambios. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  // ── Avatar upload ──────────────────────────────────────────────────────────
  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !trainerId) return
    setUploadingAvatar(true)
    try {
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `${trainerId}/avatar.${ext}`
      const { error: upErr } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type })
      if (upErr) throw upErr

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
      // Bust cache with timestamp
      const urlWithCache = `${publicUrl}?t=${Date.now()}`
      setAvatarUrl(urlWithCache)

      await supabase
        .from('trainers')
        .update({ avatar_url: urlWithCache })
        .eq('id', trainerId)
    } catch (err) {
      console.error('Error uploading avatar:', err)
    } finally {
      setUploadingAvatar(false)
      // Reset input so same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#E7EAE6] border-t-[#2a6b4a]" />
      </div>
    )
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  const displayName = [form.firstName, form.lastName].filter(Boolean).join(' ') || '—'
  const initials = displayName !== '—'
    ? displayName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
    : '?'

  return (
    <div
      className="flex flex-col gap-5 px-5 py-6 pb-12 md:px-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >

      {/* ── Hero card ─────────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-white">
        {/* Accent bar */}
        <div
          className="h-1.5 w-full"
          style={{ background: 'var(--app-accent)' }}
        />

        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:gap-6">
          {/* Avatar */}
          <div className="relative size-[72px] shrink-0 sm:size-20">
            {avatarUrl ? (
              <div className="size-full overflow-hidden rounded-lg border-2 border-[#E7EAE6]">
                <Image
                  src={avatarUrl}
                  alt={displayName}
                  width={80}
                  height={80}
                  className="size-full object-cover"
                  unoptimized
                />
              </div>
            ) : (
              <div
                className="flex size-full items-center justify-center rounded-lg text-[24px] font-black tracking-tight sm:text-[28px]"
                style={{ background: '#f0f9f4', color: '#2a6b4a' }}
              >
                {initials}
              </div>
            )}
            <button
              type="button"
              aria-label="Cambiar foto"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-1.5 -right-1.5 flex size-7 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#667069] shadow-sm transition-colors hover:bg-[#f0f9f4] hover:text-[#2a6b4a] disabled:opacity-50"
            >
              {uploadingAvatar
                ? <Loader2 className="size-3.5 animate-spin" />
                : <Camera className="size-3.5" strokeWidth={2} />
              }
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          {/* Nombre + plan */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-black leading-tight text-[#0C0E0C] sm:text-[26px]">
                {displayName}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f9f4] px-2.5 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                <Award className="size-3" />
                Plan Fundador
              </span>
            </div>
            <p className="mt-0.5 text-[14px] text-[#667069]">
              {form.email || 'Entrenador personal'}
            </p>
          </div>
        </div>

        {/* ── Stats bar ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 divide-x divide-[#E7EAE6] border-t border-[#E7EAE6]">
          <div className="flex flex-col items-center gap-0.5 px-3 py-4 text-center">
            <p className="text-[22px] font-black text-[#0C0E0C]">{stats.clientCount}</p>
            <p className="text-[11px] font-medium text-[#667069]">clientes</p>
          </div>
          <div className="flex flex-col items-center gap-0.5 px-3 py-4 text-center">
            <p className="text-[22px] font-black text-[#0C0E0C]">{stats.routineCount}</p>
            <p className="text-[11px] font-medium text-[#667069]">rutinas</p>
          </div>
          <div className="flex flex-col items-center gap-0.5 px-3 py-4 text-center">
            <Check className="size-[22px] text-[#2a6b4a]" stroke={3} />
            <p className="text-[11px] font-medium text-[#667069]">activo</p>
          </div>
        </div>
      </div>

      {/* ── Accesos rápidos ────────────────────────────────────────────────── */}
      <div>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#667069]">Accesos rápidos</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <QuickLink
            href="/blox/admin/clientes"
            label="Mis clientes"
            sub={`${stats.clientCount} activos`}
            icon={<Users className="size-5" />}
          />
          <QuickLink
            href="/blox/admin/rutinas"
            label="Rutinas"
            sub={`${stats.routineCount} creadas`}
            icon={<Dumbbell className="size-5" />}
          />
          <QuickLink
            href="/blox/admin/ejercicios"
            label="Ejercicios"
            sub="Catálogo completo"
            icon={<Zap className="size-5" />}
          />
        </div>
      </div>

      {/* ── Información personal ────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-white">
        <div className="flex items-center gap-2.5 border-b border-[#E7EAE6] px-5 py-4">
          <div className="flex size-8 items-center justify-center rounded-xl bg-[#F3F5F2]">
            <User className="size-4 text-[#0C0E0C]" />
          </div>
          <span className="text-[15px] font-bold text-[#0C0E0C]">Información personal</span>
        </div>

        <div className="px-5">
          <FieldRow label="Nombre completo" icon={<User className="size-4" />}>
            <div className="grid grid-cols-2 gap-4">
              <InlineInput
                value={form.firstName}
                onChange={(v) => update('firstName', v)}
                placeholder="Nombre/s"
              />
              <InlineInput
                value={form.lastName}
                onChange={(v) => update('lastName', v)}
                placeholder="Apellido/s"
              />
            </div>
          </FieldRow>

          <FieldRow label="Email" icon={<Mail className="size-4" />}>
            <InlineInput
              value={form.email}
              onChange={(v) => update('email', v)}
              type="email"
              placeholder="tu@email.com"
            />
          </FieldRow>

          <FieldRow label="Teléfono" icon={<Phone className="size-4" />}>
            <InlineInput
              value={form.phone}
              onChange={(v) => update('phone', v)}
              type="tel"
              placeholder="+54 11 0000-0000"
            />
          </FieldRow>

          <FieldRow label="Fecha de nacimiento" icon={<Calendar className="size-4" />}>
            <InlineInput
              value={form.birthDate}
              onChange={(v) => update('birthDate', v)}
              type="date"
            />
          </FieldRow>

          <FieldRow label="Documento" icon={<FileText className="size-4" />}>
            <div className="grid grid-cols-2 gap-4">
              <InlineSelect
                value={form.documentType}
                onChange={(v) => update('documentType', v)}
                options={DOC_TYPES}
                placeholder="Tipo"
              />
              <InlineInput
                value={form.documentNumber}
                onChange={(v) => update('documentNumber', v)}
                placeholder="Número"
              />
            </div>
          </FieldRow>

          <FieldRow label="Género" icon={<Shield className="size-4" />}>
            <InlineSelect
              value={form.gender}
              onChange={(v) => update('gender', v)}
              options={GENDERS}
              placeholder="Seleccioná"
            />
          </FieldRow>
        </div>

        {error && (
          <p className="mx-5 mb-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between border-t border-[#E7EAE6] px-5 py-4">
          <p className="text-[12px] text-[#8A928C]">
            {dirty ? 'Tenés cambios sin guardar' : saved ? '¡Cambios guardados!' : 'Tus datos están al día.'}
          </p>
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className={cn(
              'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-6 text-[14px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40',
              saved ? 'bg-[#16a34a]' : 'bg-[var(--admin-btn)] hover:bg-[var(--admin-btn-hover)]',
            )}
          >
            {saved ? (
              <><Check className="size-4" />¡Guardado!</>
            ) : saving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'Guardar cambios'
            )}
          </button>
        </div>
      </div>

      {/* ── Plan ──────────────────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-white">
        <div className="flex items-center gap-2.5 border-b border-[#E7EAE6] px-5 py-4">
          <div className="flex size-8 items-center justify-center rounded-xl bg-[#f0f9f4]">
            <Award className="size-4 text-[#2a6b4a]" />
          </div>
          <span className="text-[15px] font-bold text-[#0C0E0C]">Tu plan</span>
        </div>
        <div className="flex items-center justify-between gap-4 px-5 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[17px] font-black text-[#0C0E0C]">Plan {planMeta.label}</span>
              <span className="rounded-full bg-[#f0f9f4] px-2.5 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
                Activo
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-[#667069]">
              {planMeta.maxClients === Infinity
                ? `Alumnos ilimitados · ${planMeta.priceLabel}`
                : `Hasta ${planMeta.maxClients} alumnos · ${planMeta.priceLabel}`}
            </p>
          </div>
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-semibold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            Cambiar de plan →
          </a>
        </div>
      </div>

      {/* ── Feedback ──────────────────────────────────────────────────────────── */}
      <button
        onClick={() => setFeedbackOpen(true)}
        className="flex w-full items-center gap-3 rounded-lg border border-[#E7EAE6] bg-white px-5 py-4 text-left transition-colors hover:bg-[#FAFBF8] active:bg-[#f3f4f2]"
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
          <MessageSquareHeart className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[#0C0E0C]">Enviar feedback</p>
          <p className="text-[12px] text-[#667069]">Contanos qué mejorarías de BLOX</p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-[#c0bfbc]" />
      </button>

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} source="coach" />

      {/* ── Ver tutorial de nuevo ──────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => {
          localStorage.setItem('blox_onboarding_v1', JSON.stringify({ status: 'pending' }))
          window.dispatchEvent(new CustomEvent('blox:onboarding-reset'))
        }}
        className="flex w-full items-center gap-3 rounded-lg border border-[#E7EAE6] bg-white px-5 py-4 text-left transition-colors hover:bg-[#FAFBF8] active:bg-[#f3f4f2]"
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
          <PlayCircle className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[#0C0E0C]">Ver tutorial de nuevo</p>
          <p className="text-[12px] text-[#667069]">Recorrido por las funciones principales de BLOX</p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-[#c0bfbc]" />
      </button>

      {/* ── Cerrar sesión ──────────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setConfirmSignOut(true)}
        className="flex w-full items-center gap-3 rounded-lg border border-[#fde8e8] bg-white px-5 py-4 text-left transition-colors hover:bg-[#fff5f5] active:bg-[#fee2e2]"
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#fff0f0]">
          <LogOut className="size-5 text-[#dc2626]" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[#dc2626]">Cerrar sesión</p>
          <p className="text-[12px] text-[#667069]">Salir de tu cuenta de BLOX</p>
        </div>
      </button>

      {/* ── Modal de confirmación sign-out ─────────────────────────────────── */}
      {confirmSignOut && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.45)' }}>
          <div className="w-full max-w-sm rounded-lg border border-[#E7EAE6] bg-white p-6 shadow-xl">
            <div className="flex size-12 items-center justify-center rounded-lg bg-[#fff0f0] mx-auto">
              <LogOut className="size-6 text-[#dc2626]" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-center text-[17px] font-black text-[#0C0E0C]">¿Cerrar sesión?</p>
            <p className="mt-1 text-center text-[13px] text-[#667069]">
              Vas a salir de tu cuenta de BLOX en este dispositivo.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmSignOut(false)}
                className="flex-1 rounded-xl border border-[#E7EAE6] bg-white py-3 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => { setConfirmSignOut(false); void signOut() }}
                className="flex-1 rounded-xl bg-[#dc2626] py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#b91c1c]"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
