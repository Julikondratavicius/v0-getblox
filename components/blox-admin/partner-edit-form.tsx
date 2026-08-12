'use client'

/**
 * Editar los datos de una marca partner.
 *
 * Existe porque el alta de un beneficio no pide nada de esto: crea la marca
 * con el nombre y listo. El resultado era un detalle con tres cards en "—" y
 * ninguna forma de completarlas — y sin email de soporte no hay a quién
 * escribirle cuando un atleta dice que no le tomaron el descuento.
 *
 * El logo va a Supabase Storage (bucket público `partners`), mismo patrón que
 * los avatares.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { IconPhoto as Photo, IconTrash as Trash } from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { cn } from '@/lib/utils'
import type { Partner } from '@/lib/partners'
import { PARTNER_CATEGORIES } from '@/lib/schemas/partner-application'
import { FONT, PartnerMark, authHeaders } from '@/components/blox-admin/partners-shared'

const MAX_LOGO_BYTES = 2 * 1024 * 1024

export function PartnerEditForm({ partnerId }: { partnerId: string }) {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const { setItems } = useBreadcrumb()

  const [partner, setPartner] = React.useState<Partner | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)

  const [name, setName] = React.useState('')
  const [category, setCategory] = React.useState('')
  const [website, setWebsite] = React.useState('')
  const [contactName, setContactName] = React.useState('')
  const [supportEmail, setSupportEmail] = React.useState('')
  const [logoUrl, setLogoUrl] = React.useState<string | null>(null)

  const fileRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  React.useEffect(() => {
    let alive = true
    async function load() {
      try {
        const res = await fetch('/api/blox-admin/partners', { headers: await authHeaders(supabase) })
        if (res.ok) {
          const json = (await res.json()) as { partners?: Partner[] }
          const p = (json.partners ?? []).find((x) => x.id === partnerId) ?? null
          if (!alive) return
          if (p) {
            setPartner(p)
            setName(p.name)
            setCategory(p.category ?? '')
            setWebsite(p.website ?? '')
            setContactName(p.contact_name ?? '')
            setSupportEmail(p.support_email ?? '')
            setLogoUrl(p.logo_url)
          }
        }
      } catch { /* sin DB no hay nada que editar */ }
      if (alive) setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [supabase, partnerId])

  React.useEffect(() => {
    if (!partner) return
    setItems([
      { label: 'Partners', href: '/blox/admin/partners' },
      { label: partner.name, href: `/blox/admin/partners/${partner.id}` },
      { label: 'Editar' },
    ])
    return () => setItems([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partner?.name])

  async function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Tiene que ser una imagen.'); return }
    if (file.size > MAX_LOGO_BYTES) { toast.error('El logo tiene que pesar menos de 2 MB.'); return }

    setUploading(true)
    try {
      const ext = file.name.split('.').pop() ?? 'png'
      const path = `logos/${partnerId}.${ext}`
      const { error } = await supabase.storage
        .from('partners')
        .upload(path, file, { upsert: true, contentType: file.type })
      if (error) throw error

      // El path es estable (upsert), así que el navegador se quedaría con la
      // imagen vieja cacheada: se le agrega un query param para forzar la nueva.
      const { data: { publicUrl } } = supabase.storage.from('partners').getPublicUrl(path)
      setLogoUrl(`${publicUrl}?v=${Date.now()}`)
      toast.success('Logo cargado. Acordate de guardar.')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error(`No se pudo subir el logo: ${msg}`)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function save() {
    if (saving) return
    if (!name.trim()) { toast.error('El nombre no puede quedar vacío.'); return }

    setSaving(true)
    try {
      const res = await fetch('/api/blox-admin/partners', {
        method: 'PATCH',
        headers: await authHeaders(supabase),
        body: JSON.stringify({
          id:            partnerId,
          name:          name.trim(),
          category:      category || null,
          website:       website.trim() || null,
          contact_name:  contactName.trim() || null,
          support_email: supportEmail.trim() || null,
          logo_url:      logoUrl,
        }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Error')
      toast.success('Marca actualizada.')
      router.push(`/blox/admin/partners/${partnerId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar.')
      setSaving(false)
    }
  }

  if (!is_superadmin) return null

  if (loading) {
    return (
      <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
        <div className="mx-auto max-w-[720px] px-4 py-8 sm:px-6"><p className="text-[13px] text-[#737373]">Cargando…</p></div>
      </div>
    )
  }

  if (!partner) {
    return (
      <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
        <div className="mx-auto max-w-[720px] px-4 py-16 text-center sm:px-6">
          <p className="text-[15px] font-black text-[#0A0A0A]">No encontramos esta marca</p>
          <p className="mt-1 text-[13px] text-[#7A847D]">Solo se pueden editar las marcas guardadas en la base.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto max-w-[720px] px-4 py-5 sm:px-6 sm:py-7">
        <header className="pb-5">
          <h1 className="text-[24px] font-black tracking-[-0.03em] text-[#0A0A0A] sm:text-[28px]">Editar marca</h1>
          <p className="mt-1 text-[13px] text-[#525252]">
            Estos datos no se piden al cargar un beneficio. El de soporte es el que importa:
            es a quién se le escribe si un atleta reclama.
          </p>
        </header>

        <div className="space-y-5 rounded-xl border border-[#E5E5E5] bg-white p-5 sm:p-6">
          {/* Logo */}
          <div>
            <span className="mb-1.5 block text-[12px] font-bold text-[#3F4B43]">Logo</span>
            <div className="flex items-center gap-3">
              <PartnerMark
                name={name}
                initials={partner.initials}
                color={partner.color}
                logoUrl={logoUrl}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E0E4DF] bg-white px-3 text-[12px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4] disabled:opacity-50"
                >
                  <Photo className="size-4" strokeWidth={2.25} />
                  {uploading ? 'Subiendo…' : logoUrl ? 'Cambiar' : 'Subir logo'}
                </button>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl(null)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E0E4DF] bg-white px-3 text-[12px] font-bold text-[#9F1239] transition-colors hover:bg-[#FEF2F2]"
                  >
                    <Trash className="size-4" strokeWidth={2.25} /> Sacar
                  </button>
                )}
              </div>
            </div>
            <span className="mt-1.5 block text-[11px] text-[#737373]">
              PNG o SVG con fondo transparente, hasta 2 MB. Sin logo se usan las iniciales.
            </span>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadLogo} />
          </div>

          <Field label="Nombre">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
            />
          </Field>

          <Field label="Categoría">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 w-full appearance-none rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
            >
              <option value="">Sin categoría</option>
              {PARTNER_CATEGORIES.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
            </select>
          </Field>

          <Field label="Sitio" hint="Donde el atleta usa el beneficio.">
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://marca.com"
              inputMode="url"
              className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
            />
          </Field>

          <Field label="Contacto" hint="Con quién cerramos el acuerdo.">
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nombre y apellido"
              className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
            />
          </Field>

          <Field label="Email de soporte" hint="A dónde se deriva un reclamo del atleta.">
            <input
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="soporte@marca.com"
              type="email"
              inputMode="email"
              className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] outline-none focus:border-[#2A6B4A]"
            />
          </Field>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push(`/blox/admin/partners/${partnerId}`)}
            className="h-11 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[13px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || uploading}
            className={cn(
              'h-11 rounded-xl px-5 text-[13px] font-bold transition-colors disabled:opacity-60',
              'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]',
            )}
          >
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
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
