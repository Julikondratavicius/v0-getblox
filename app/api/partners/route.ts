import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import {
  getPartnerCategoryLabel,
  getPartnerContributionLabel,
  partnerApplicationRequestSchema,
} from '@/lib/schemas/partner-application'

const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_SUBMITS = 4
const rateHits = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (rateHits.get(ip) ?? []).filter((hit) => now - hit < RATE_WINDOW_MS)

  if (recent.length >= RATE_MAX_SUBMITS) return true

  recent.push(now)
  rateHits.set(ip, recent)

  if (rateHits.size > 500) {
    for (const [key, hits] of rateHits.entries()) {
      if (hits.every((hit) => now - hit >= RATE_WINDOW_MS)) rateHits.delete(key)
    }
  }

  return false
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin || process.env.NODE_ENV === 'development') return true

  if (origin === 'https://www.getblox.io' || origin === 'https://getblox.io') return true

  return process.env.VERCEL_ENV !== 'production' && origin.endsWith('.vercel.app')
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json({ error: 'Origen no autorizado.' }, { status: 403 })
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      request.headers.get('x-real-ip') ??
      'unknown'

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Demasiados intentos. Esperá unos minutos y volvé a probar.' },
        { status: 429 },
      )
    }

    const parsed = partnerApplicationRequestSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Revisá los datos del formulario.' },
        { status: 400 },
      )
    }

    const application = parsed.data

    // Honeypot y timing: devolvemos éxito para no enseñarle al bot cómo filtramos.
    if (
      application.company ||
      (application.startedAt && Date.now() - application.startedAt < 1_200)
    ) {
      return NextResponse.json({ ok: true })
    }

    const categoryLabel = getPartnerCategoryLabel(application.category)
    const contributionLabel = getPartnerContributionLabel(application.contributionType)
    let persisted = false
    let emailed = false

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey)
      const { error } = await supabase.from('partner_applications').insert({
        brand_name: application.brandName,
        contact_email: application.email,
        website: application.website || null,
        category: application.category,
        description: application.description,
        contribution_type: application.contributionType,
        utm_source: application.utmSource || null,
        utm_medium: application.utmMedium || null,
        utm_campaign: application.utmCampaign || null,
      })

      if (error) {
        console.error('[partners] Supabase insert error:', error.message)
      } else {
        persisted = true
      }
    }

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY)
      const websiteRow = application.website
        ? `<tr><td style="padding:6px 0;color:#7c857d;font-size:12px;">Web / Instagram</td><td style="padding:6px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(application.website)}</td></tr>`
        : ''

      try {
        const { error } = await resend.emails.send({
          from: 'Blox Partners <noreply@getblox.io>',
          to: ['getbloxapp@gmail.com'],
          replyTo: application.email,
          subject: `Nueva propuesta de partner · ${application.brandName}`,
          html: `
            <!doctype html>
            <html lang="es">
              <body style="margin:0;background:#f2f5f2;font-family:Arial,sans-serif;color:#182019;">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;background:#f2f5f2;">
                  <tr><td align="center">
                    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;overflow:hidden;border-radius:18px;background:#ffffff;">
                      <tr><td style="padding:24px 28px;background:#0c0e0b;">
                        <p style="margin:0;color:#5ae493;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">BLOX · Partners</p>
                        <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;line-height:1.2;">${escapeHtml(application.brandName)}</h1>
                      </td></tr>
                      <tr><td style="padding:26px 28px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr><td style="padding:6px 0;color:#7c857d;font-size:12px;">Email</td><td style="padding:6px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(application.email)}</td></tr>
                          ${websiteRow}
                          <tr><td style="padding:6px 0;color:#7c857d;font-size:12px;">Categoría</td><td style="padding:6px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(categoryLabel)}</td></tr>
                          <tr><td style="padding:6px 0;color:#7c857d;font-size:12px;">Aporte</td><td style="padding:6px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(contributionLabel)}</td></tr>
                        </table>
                        <div style="margin-top:20px;border-radius:12px;background:#f2f5f2;padding:18px;">
                          <p style="margin:0 0 6px;color:#7c857d;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">La marca en una frase</p>
                          <p style="margin:0;color:#182019;font-size:15px;line-height:1.6;">${escapeHtml(application.description)}</p>
                        </div>
                        <p style="margin:22px 0 0;color:#7c857d;font-size:11px;">Respondé este email para contactar directamente a ${escapeHtml(application.email)}.</p>
                      </td></tr>
                    </table>
                  </td></tr>
                </table>
              </body>
            </html>
          `,
        })

        if (error) {
          console.error('[partners] Resend error:', error.message)
        } else {
          emailed = true
        }
      } catch (error) {
        console.error('[partners] Email exception:', error)
      }
    }

    if (!persisted && !emailed && process.env.NODE_ENV !== 'development') {
      return NextResponse.json(
        { error: 'No pudimos guardar la propuesta. Escribinos a getbloxapp@gmail.com.' },
        { status: 503 },
      )
    }

    if (!persisted && !emailed) {
      console.info('[partners] Formulario válido en local:', application.email)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[partners] Unexpected error:', error)
    return NextResponse.json(
      { error: 'Ocurrió un error. Probá de nuevo en unos minutos.' },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido.' }, { status: 405 })
}
