'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { IconCircleCheck as CheckCircle2, IconX as X, IconSend as Send, IconMessage as MessageSquare, IconUpload as Upload, IconPhoto as ImageIcon } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

type Source = 'athlete' | 'coach'
type Category = 'general' | 'bug' | 'idea'

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'bug',     label: 'Bug' },
  { value: 'idea',    label: 'Idea' },
]

const MAX_MB = 5

/**
 * Modal de feedback — reutilizable en la app del atleta y en el admin del coach.
 * Categoría + mensaje + screenshot opcional. Inserta en la tabla `feedback`
 * y sube la imagen (si hay) al bucket `feedback`. No interrumpe el uso normal:
 * se abre solo cuando el usuario lo pide desde su perfil.
 */
export function FeedbackModal({
  open,
  onClose,
  source,
}: {
  open: boolean
  onClose: () => void
  source: Source
}) {
  const [category, setCategory] = useState<Category>('general')
  const [message, setMessage] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset al cerrar
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setCategory('general'); setMessage(''); setFile(null); setPreviewUrl(null)
        setSent(false); setError(null); setSending(false)
      }, 200)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = '' }
    }
  }, [open])

  // Liberar el object URL del preview
  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }
  }, [previewUrl])

  if (!open) return null
  if (typeof document === 'undefined') return null

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) { setError('Solo se permiten imágenes'); return }
    if (f.size > MAX_MB * 1024 * 1024) { setError(`La imagen debe pesar menos de ${MAX_MB} MB`); return }
    setError(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(f)
    setPreviewUrl(URL.createObjectURL(f))
  }

  function removeFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit() {
    if (!message.trim() || sending) return
    setSending(true)
    setError(null)
    try {
      const supabase = createBrowserSupabase()
      const { data: { user } } = await supabase.auth.getUser()

      // Subir screenshot al bucket (desde el browser, no requiere service_role)
      let screenshotUrl: string | null = null
      if (file) {
        const ext = file.name.split('.').pop() ?? 'jpg'
        const path = `${user?.id ?? 'anon'}/${Date.now()}.${ext}`
        const { error: upErr } = await supabase.storage
          .from('feedback').upload(path, file, { upsert: true, contentType: file.type })
        if (upErr) throw upErr
        screenshotUrl = supabase.storage.from('feedback').getPublicUrl(path).data.publicUrl
      }

      // Enviar al API route: guarda en DB + manda mail a getbloxapp@gmail.com
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          message: message.trim(),
          source,
          screenshotUrl,
          page: typeof window !== 'undefined' ? window.location.pathname : null,
          userEmail: user?.email ?? null,
          userName: user?.user_metadata?.full_name ?? null,
        }),
      })
      if (!res.ok) throw new Error('server error')
      setSent(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[feedback] error:', msg)
      setError('No se pudo enviar. Probá de nuevo en un momento.')
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {sent ? (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <CheckCircle2 className="size-8 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <p className="text-[19px] font-black text-[#0C0E0C]">¡Gracias!</p>
            <p className="mx-auto mt-1.5 max-w-[280px] text-[14px] leading-relaxed text-[#667069]">
              Tu opinión nos ayuda a hacer BLOX mejor.
            </p>
            <button
              onClick={onClose}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#123528] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[#1a4536]"
            >
              <CheckCircle2 className="size-4" strokeWidth={2} />
              Listo
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[#E7EAE6] px-5 py-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#f0f9f4]">
                <MessageSquare className="size-5 text-[#2a6b4a]" strokeWidth={2} />
              </div>
              <div className="flex-1">
                <h2 className="text-[18px] font-black leading-none text-[#0C0E0C]">Feedback</h2>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#667069]">
                  Línea directa con el equipo
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Cerrar"
                className="flex size-8 items-center justify-center rounded-full text-[#8A928C] transition-colors hover:bg-[#F3F5F2]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="px-5 py-5">
              {/* Categoría */}
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#667069]">Categoría</p>
              <div className="flex gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategory(c.value)}
                    className={`h-10 flex-1 rounded-xl border text-[14px] font-bold transition-all ${
                      category === c.value
                        ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white'
                        : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#c8eeda]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Mensaje */}
              <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#667069]">Tu mensaje</p>
              <textarea
                value={message}
                onChange={(e) => { setMessage(e.target.value); setError(null) }}
                placeholder="Contanos qué podemos mejorar, qué te gustaría ver o reportá un problema."
                rows={4}
                className="w-full resize-none rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] px-4 py-3 text-[14px] text-[#0C0E0C] placeholder:text-[#a8a7a3] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />

              {/* Screenshot opcional */}
              <p className="mb-2 mt-5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#667069]">Screenshot opcional</p>
              {previewUrl ? (
                <div className="relative overflow-hidden rounded-2xl border border-[#E7EAE6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Vista previa" className="max-h-44 w-full object-cover" />
                  <button
                    type="button"
                    onClick={removeFile}
                    className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                    aria-label="Quitar imagen"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d6d5d0] bg-[#FAFBF8] px-4 py-6 text-center transition-colors hover:border-[#2a6b4a] hover:bg-[#f0f9f4]"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-white shadow-sm">
                    <Upload className="size-5 text-[#2a6b4a]" strokeWidth={2} />
                  </span>
                  <span className="text-[14px] font-bold text-[#0C0E0C]">Seleccionar archivo</span>
                  <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-[#a8a7a3]">
                    <ImageIcon className="size-3" /> Imagen hasta {MAX_MB} MB
                  </span>
                </button>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

              {error && <p className="mt-3 text-[13px] text-red-600">{error}</p>}

              {/* Enviar */}
              <button
                onClick={handleSubmit}
                disabled={!message.trim() || sending}
                className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#123528] px-6 text-[15px] font-bold text-white transition-all hover:bg-[#1a4536] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending
                  ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  : <>Enviar feedback <Send className="size-4" strokeWidth={2} /></>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
