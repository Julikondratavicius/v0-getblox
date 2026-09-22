'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { IconCheck as Check, IconCopy as Copy, IconExternalLink as ExternalLink, IconGift as Gift, IconShare as Share2, IconUsers as Users, IconBolt as Zap, IconTrophy as Trophy, IconStar as Star } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { siteOrigin } from '@/lib/brand'


type ReferralData = {
  code: string
  referralCount: number
}

type RewardTier = {
  icon: typeof Gift
  threshold: number
  label: string
  description: string
  color: string
  bg: string
}

const REWARD_TIERS: RewardTier[] = [
  {
    icon: Gift,
    threshold: 1,
    label: '1 mes gratis',
    description: 'Con tu primer referido, te descontamos un mes completo de tu plan.',
    color: '#2a6b4a',
    bg: '#f0fdf4',
  },
  {
    icon: Trophy,
    threshold: 3,
    label: 'Badge "Early Adopter"',
    description: 'Tres referidos y te ganás el badge exclusivo de fundador en tu perfil.',
    color: '#92400e',
    bg: '#fffbeb',
  },
  {
    icon: Star,
    threshold: 5,
    label: '3 meses de Plan Coach',
    description: 'Cinco referidos = tres meses de Coach sin costo. Ilimitado, con cobros y seguimiento.',
    color: '#6d28d9',
    bg: '#f5f3ff',
  },
]

export function ReferidosPageClient() {
  const [data, setData] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    void (async () => {
      try {
        const supabase = createBrowserSupabase()
        const { data: { session } } = await supabase.auth.getSession()
        const headers: HeadersInit = session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {}
        const r = await fetch('/api/blox-admin/referral', { headers })
        const d = await r.json() as ReferralData
        setData(d)
      } catch {
        setData({ code: 'ERROR', referralCount: 0 })
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const referralLink = data ? `${siteOrigin()}/?ref=${data.code}` : ''

  async function handleCopy() {
    if (!referralLink) return
    try {
      await navigator.clipboard.writeText(referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback para contextos sin clipboard API
      const el = document.createElement('textarea')
      el.value = referralLink
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const shareText = data
    ? `Estoy usando Blox para gestionar mis atletas de entrenamiento y me está cambiando la vida 💪 Si sos PF, anotate acá: ${referralLink}`
    : ''

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`

  const count = data?.referralCount ?? 0

  return (
    <div
      className="flex flex-col gap-6 p-6 max-w-[860px]"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Encabezado */}
      <div>
        <h1 className="text-[22px] font-semibold text-[#0A0A0A]">Referidos</h1>
        <p className="mt-1 text-[14px] text-[#6b7280]">
          Invitá a otros entrenadores y ganá meses gratis + beneficios exclusivos.
        </p>
      </div>

      {/* Card principal: tu link */}
      <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#f0fdf4]">
            <Share2 className="size-4 text-[#2a6b4a]" strokeWidth={1.75} />
          </span>
          <p className="text-[15px] font-semibold text-[#0A0A0A]">Tu link de referido</p>
        </div>

        {/* Link box */}
        <div className="flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3">
            {loading ? (
              <div className="h-4 w-48 animate-pulse rounded bg-[#E5E5E5]" />
            ) : (
              <span className="truncate text-[14px] text-[#0A0A0A] font-medium">
                {referralLink}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={loading}
            className="flex h-[46px] shrink-0 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[14px] font-semibold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="size-4" strokeWidth={2.5} />
                Copiado
              </>
            ) : (
              <>
                <Copy className="size-4" strokeWidth={2} />
                Copiar
              </>
            )}
          </button>
        </div>

        {/* Botones de compartir */}
        <div className="mt-4 flex gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25d366] py-2.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Compartir por WhatsApp
          </a>
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-black py-2.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-80"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            Compartir en X
          </a>
        </div>
      </div>

      {/* Contador de referidos */}
      <div className="rounded-lg border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#f0fdf4]">
            <Users className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-[13px] text-[#6b7280]">Entrenadores que referiste</p>
            {loading ? (
              <div className="mt-1 h-7 w-8 animate-pulse rounded bg-[#E5E5E5]" />
            ) : (
              <p className="text-[28px] font-bold leading-none text-[#0A0A0A]">{count}</p>
            )}
          </div>
        </div>

        {/* Barra de progreso hasta el próximo reward */}
        {!loading && (
          <div className="mt-4">
            {(() => {
              const nextTier = REWARD_TIERS.find((t) => t.threshold > count)
              if (!nextTier) {
                return (
                  <p className="text-[13px] font-medium text-[#2a6b4a]">
                    ¡Desbloqueaste todos los beneficios! Seguís sumando.
                  </p>
                )
              }
              const progress = Math.min((count / nextTier.threshold) * 100, 100)
              return (
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#6b7280]">
                      Próximo: <span className="font-medium text-[#0A0A0A]">{nextTier.label}</span>
                    </span>
                    <span className="text-[#6b7280]">
                      {count}/{nextTier.threshold}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#f3f4f6]">
                    <div
                      className="h-1.5 rounded-full bg-[var(--admin-btn)] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )
            })()}
          </div>
        )}
      </div>

      {/* Tiers de recompensas */}
      <div>
        <p className="mb-3 text-[13px] font-medium text-[#6b7280] uppercase tracking-wide">
          Recompensas
        </p>
        <div className="flex flex-col gap-3">
          {REWARD_TIERS.map((tier) => {
            const Icon = tier.icon
            const unlocked = count >= tier.threshold
            return (
              <div
                key={tier.threshold}
                className={`flex items-start gap-4 rounded-lg border p-5 transition-all ${
                  unlocked
                    ? 'border-[#2a6b4a]/30 bg-[#f0fdf4]'
                    : 'border-[#E5E5E5] bg-white'
                }`}
              >
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: unlocked ? tier.color : tier.bg }}
                >
                  <Icon
                    className="size-5"
                    style={{ color: unlocked ? 'white' : tier.color }}
                    strokeWidth={1.75}
                  />
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-semibold text-[#0A0A0A]">{tier.label}</p>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        background: unlocked ? '#2a6b4a' : '#f3f4f6',
                        color: unlocked ? 'white' : '#9ca3af',
                      }}
                    >
                      {tier.threshold} referido{tier.threshold > 1 ? 's' : ''}
                    </span>
                    {unlocked && (
                      <span className="ml-auto flex items-center gap-1 text-[12px] font-semibold text-[#2a6b4a]">
                        <Check className="size-3.5" strokeWidth={2.5} />
                        Desbloqueado
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#6b7280]">
                    {tier.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Cómo funciona */}
      <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-5">
        <div className="flex items-center gap-2">
          <Zap className="size-4 text-[#2a6b4a]" strokeWidth={2} />
          <p className="text-[13px] font-medium text-[#0A0A0A]">¿Cómo funciona?</p>
        </div>
        <ul className="mt-2 flex flex-col gap-1">
          {[
            'Copiás tu link y lo compartís con entrenadores que conozcás.',
            'Cuando alguien se registra usando tu link, se cuenta como un referido tuyo.',
            'Con 3 referidos con plan pago activo por 30+ días, se genera tu cupón.',
            'Tenés 15 días para usarlo. Por ahora escribinos a getbloxapp@gmail.com para aplicarlo.',
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-[#6b7280]">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[#f0fdf4] text-[10px] font-bold text-[#2a6b4a]">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ul>
      </div>

      {/* Términos del programa */}
      <div className="rounded-lg border border-[#E5E5E5] bg-white p-5">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          Condiciones del programa
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {[
            'El cupón equivale a 1 mes sin cargo en tu plan activo. No tiene valor en dinero.',
            'Un referido califica solo si tiene plan pago activo por al menos 30 días corridos.',
            'El cupón expira a los 15 días de generado y no se puede reactivar.',
            'No es acumulable: solo puede existir un cupón activo a la vez.',
            'No es transferible ni canjeable por dinero en efectivo.',
            'Blox puede modificar o discontinuar el programa con 30 días de aviso previo.',
          ].map((cond, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] leading-relaxed text-[#6b7280]">
              <span className="mt-0.5 text-[#9ca3af]">·</span>
              {cond}
            </li>
          ))}
        </ul>
        <div className="mt-4 pt-4 border-t border-[#f3f4f6]">
          <Link
            href="/terminos#referidos"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#2a6b4a] hover:underline"
          >
            <ExternalLink className="size-3.5" strokeWidth={2} />
            Ver términos completos del Programa de Referidos
          </Link>
        </div>
      </div>
    </div>
  )
}
