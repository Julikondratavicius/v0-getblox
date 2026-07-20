'use client'

import { useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Loader2, Send } from 'lucide-react'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import { analytics } from '@/lib/analytics'
import {
  PARTNER_CATEGORIES,
  PARTNER_CONTRIBUTIONS,
  partnerApplicationSchema,
  type PartnerApplicationInput,
} from '@/lib/schemas/partner-application'

type PartnerApplicationFormProps = {
  variant?: 'landing' | 'deck'
}

type FormStatus = 'idle' | 'loading' | 'success' | 'error'

const fieldBase =
  'w-full rounded-xl border border-white/[0.11] bg-white/[0.035] text-white outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-white/25 focus:border-[var(--blox-mint)] focus:bg-white/[0.05] focus:shadow-[0_0_0_3px_rgba(90,228,147,0.13)]'

export function PartnerApplicationForm({
  variant = 'landing',
}: PartnerApplicationFormProps) {
  const compact = variant === 'deck'
  const startedAt = useRef(Date.now())
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<FormStatus>('idle')
  const [submitError, setSubmitError] = useState('')
  const [mobileStep, setMobileStep] = useState<1 | 2>(1)

  const {
    register,
    handleSubmit,
    watch,
    reset,
    trigger,
    formState: { errors },
  } = useForm<PartnerApplicationInput>({
    resolver: zodResolver(partnerApplicationSchema),
    defaultValues: {
      brandName: '',
      email: '',
      website: '',
      description: '',
    },
  })

  const description = watch('description') ?? ''

  const onSubmit = async (values: PartnerApplicationInput) => {
    setStatus('loading')
    setSubmitError('')

    const params = new URLSearchParams(window.location.search)

    try {
      const response = await fetch('/api/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          company: honeypot,
          startedAt: startedAt.current,
          utmSource: params.get('utm_source') ?? '',
          utmMedium: params.get('utm_medium') ?? '',
          utmCampaign: params.get('utm_campaign') ?? '',
        }),
      })

      const result = (await response.json()) as { ok?: boolean; error?: string }
      if (!response.ok || !result.ok) {
        throw new Error(result.error || 'No pudimos enviar la propuesta.')
      }

      analytics.partnerFormSubmit(values.category, values.contributionType, variant)
      setStatus('success')
      reset()
      setHoneypot('')
      setMobileStep(1)
    } catch (error) {
      setStatus('error')
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No pudimos enviar la propuesta. Probá de nuevo.',
      )
    }
  }

  if (status === 'success') {
    return (
      <div
        className={`flex w-full flex-col items-center justify-center rounded-[24px] border border-[rgba(90,228,147,0.22)] bg-[rgba(90,228,147,0.07)] text-center ${
          compact ? 'min-h-[300px] p-5 md:min-h-[360px] md:p-6' : 'min-h-[460px] p-8 sm:p-12'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex size-14 items-center justify-center rounded-full bg-[var(--blox-mint)] text-[var(--blox-deep)]">
          <Check className="size-7" strokeWidth={2.5} aria-hidden />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--blox-mint)]">
          Propuesta recibida
        </p>
        <h3 className="mt-3 text-[28px] font-semibold tracking-[-0.03em] text-white sm:text-[34px]">
          Ya estamos en contacto.
        </h3>
        <p className="mt-3 max-w-[440px] text-[14px] leading-6 text-white/58 sm:text-[15px]">
          Gracias por pensar en BLOX. Revisamos la propuesta y te escribimos dentro de las próximas 24 hs.
        </p>
        <button
          type="button"
          onClick={() => {
            startedAt.current = Date.now()
            setStatus('idle')
            setMobileStep(1)
          }}
          className="mt-7 rounded-full border border-white/15 px-5 py-2.5 text-[13px] font-semibold text-white transition-[border-color,background-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.04] active:scale-[0.97]"
        >
          Enviar otra propuesta
        </button>
      </div>
    )
  }

  const inputPadding = compact
    ? 'px-3 py-2.5 text-[16px] md:text-[13px]'
    : 'px-4 py-3.5 text-[14px]'
  const labelClass = compact
    ? 'mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.14em] text-white/48'
    : 'mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/48'
  const fieldGap = compact ? 'gap-x-3 gap-y-2.5' : 'gap-x-4 gap-y-5'

  const continueToProposal = async () => {
    const firstStepIsValid = await trigger(
      ['brandName', 'email', 'website', 'category'],
      { shouldFocus: true },
    )

    if (firstStepIsValid) setMobileStep(2)
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (validationErrors) => {
        if (!compact) return

        const firstStepHasErrors = Boolean(
          validationErrors.brandName
          || validationErrors.email
          || validationErrors.website
          || validationErrors.category,
        )
        setMobileStep(firstStepHasErrors ? 1 : 2)
      })}
      noValidate
      className="w-full"
    >
      <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />

      {compact ? (
        <div className="mb-3 flex items-center gap-3 md:hidden" aria-label={`Paso ${mobileStep} de 2`}>
          <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--blox-mint)]">
            Paso {mobileStep} de 2
          </span>
          <div className="grid h-1 flex-1 grid-cols-2 gap-1 overflow-hidden rounded-full" aria-hidden>
            <span className="rounded-full bg-[var(--blox-mint)]" />
            <span className={`rounded-full ${mobileStep === 2 ? 'bg-[var(--blox-mint)]' : 'bg-white/12'}`} />
          </div>
        </div>
      ) : null}

      <div className={`grid ${compact ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'} ${fieldGap}`}>
        <div className={compact ? `${mobileStep === 1 ? 'grid' : 'hidden'} gap-y-2.5 md:contents` : 'contents'}>
          <FormField label="Nombre de la marca" error={errors.brandName?.message} compact={compact}>
            <input
              {...register('brandName')}
              autoComplete="organization"
              placeholder="Tu marca"
              aria-invalid={Boolean(errors.brandName)}
              className={`${fieldBase} ${inputPadding}`}
            />
          </FormField>

          <FormField label="Email" error={errors.email?.message} compact={compact}>
            <input
              {...register('email')}
              type="email"
              autoComplete="email"
              placeholder="vos@marca.com"
              aria-invalid={Boolean(errors.email)}
              className={`${fieldBase} ${inputPadding}`}
            />
          </FormField>

          <FormField label="Sitio web / Instagram (opcional)" error={errors.website?.message} compact={compact}>
            <input
              {...register('website')}
              autoComplete="url"
              placeholder="marca.com o @marca"
              aria-invalid={Boolean(errors.website)}
              className={`${fieldBase} ${inputPadding}`}
            />
          </FormField>

          <FormField label="Categoría" error={errors.category?.message} compact={compact}>
            <div className="relative">
              <select
                {...register('category')}
                defaultValue=""
                aria-invalid={Boolean(errors.category)}
                className={`${fieldBase} ${inputPadding} appearance-none pr-10`}
              >
                <option value="" disabled className="bg-[#141613]">
                  Elegí una categoría
                </option>
                {PARTNER_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value} className="bg-[#141613]">
                    {category.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/38"
                aria-hidden
              />
            </div>
          </FormField>
        </div>

        <div className={compact ? `${mobileStep === 2 ? 'grid' : 'hidden'} gap-y-2.5 md:contents` : 'contents'}>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-4">
              <label className={labelClass} htmlFor={`${variant}-partner-description`}>
                Describí tu marca en una frase
              </label>
              <span className="mb-1.5 text-[10px] tabular-nums text-white/32">
                {description.length} / 140
              </span>
            </div>
            <textarea
              {...register('description')}
              id={`${variant}-partner-description`}
              rows={compact ? 2 : 3}
              maxLength={140}
              placeholder="Qué hacen y qué valor aportan al atleta."
              aria-invalid={Boolean(errors.description)}
              className={`${fieldBase} ${inputPadding} resize-none`}
            />
            {errors.description?.message ? (
              <p className="mt-1.5 text-[11px] text-[#F6ADA6]" role="alert">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor={`${variant}-partner-contribution`}>
              ¿Cómo te gustaría aportar?
            </label>
            <div className="relative">
              <select
                {...register('contributionType')}
                id={`${variant}-partner-contribution`}
                defaultValue=""
                aria-invalid={Boolean(errors.contributionType)}
                className={`${fieldBase} ${inputPadding} appearance-none pr-10`}
              >
                <option value="" disabled className="bg-[#141613]">
                  Elegí una forma de sumarte
                </option>
                {PARTNER_CONTRIBUTIONS.map((contribution) => (
                  <option
                    key={contribution.value}
                    value={contribution.value}
                    className="bg-[#141613]"
                  >
                    {contribution.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/38"
                aria-hidden
              />
            </div>
            {errors.contributionType?.message ? (
              <p className="mt-1.5 text-[11px] text-[#F6ADA6]" role="alert">
                {errors.contributionType.message}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {compact && mobileStep === 1 ? (
        <button
          type="button"
          onClick={continueToProposal}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] px-5 py-2.5 text-[14px] font-semibold text-[var(--blox-deep)] transition-[background-color,transform] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97] md:hidden"
        >
          Continuar
          <ArrowRight className="size-4" aria-hidden />
        </button>
      ) : null}

      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${compact ? `${mobileStep === 2 ? 'mt-3' : 'mt-3 hidden'} md:flex` : 'mt-6'}`}>
        <p className="max-w-[390px] text-[10.5px] leading-4 text-white/34">
          Al enviar aceptás que BLOX te contacte sobre esta propuesta. Sin spam.
        </p>
        <div className="flex items-center gap-2">
          {compact ? (
            <button
              type="button"
              onClick={() => setMobileStep(1)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white/58 transition-colors duration-150 hover:text-white md:hidden"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Volver
            </button>
          ) : null}
          <button
            type="submit"
            disabled={status === 'loading'}
            className={`inline-flex min-h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] font-semibold text-[var(--blox-deep)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 ${
              compact ? 'px-5 py-2.5 text-[13px]' : 'px-7 py-3.5 text-[14px]'
            }`}
          >
            {status === 'loading' ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Enviando…
              </>
            ) : (
              <>
                Enviar propuesta
                <Send className="size-4" aria-hidden />
              </>
            )}
          </button>
        </div>
      </div>

      {status === 'error' ? (
        <div
          className="mt-4 rounded-xl border border-[rgba(246,173,166,0.22)] bg-[rgba(246,173,166,0.06)] px-4 py-3 text-[12px] text-[#F6ADA6]"
          role="alert"
          aria-live="assertive"
        >
          {submitError}{' '}
          <a
            href="mailto:getbloxapp@gmail.com?subject=Propuesta para Blox Partners"
            className="font-semibold underline underline-offset-2"
          >
            También podés escribirnos por mail.
          </a>
        </div>
      ) : null}
    </form>
  )
}

function FormField({
  label,
  error,
  children,
  compact = false,
}: {
  label: string
  error?: string
  children: React.ReactNode
  compact?: boolean
}) {
  return (
    <label className="block">
      <span className={`${compact ? 'mb-1.5 text-[9px] tracking-[0.14em]' : 'mb-2 text-[10px] tracking-[0.16em]'} block font-semibold uppercase text-white/48`}>
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-[11px] text-[#F6ADA6]" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  )
}
