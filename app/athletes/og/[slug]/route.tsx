import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'

// Node runtime — edge no soporta cookies() de next/headers
export const runtime = 'nodejs'

const DISCIPLINE_LABELS: Record<string, string> = {
  crossfit: 'CrossFit', hyrox: 'HYROX', weightlifting: 'Halterofilia',
  trail: 'Trail Running', triathlon: 'Triatlón', ocr: 'OCR', both: 'CrossFit & HYROX',
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, full_name, discipline, location')
    .eq('username', slug)
    .single()

  let topPrLabel = ''
  if (athlete?.id) {
    const { data: prs } = await supabase
      .from('personal_records')
      .select('value, athlete_movements(name, measurement)')
      .eq('athlete_id', athlete.id)
      .order('created_at', { ascending: false })
      .limit(1)

    const pr = prs?.[0]
    const mov = pr?.athlete_movements as unknown as { name: string; measurement: string } | null
    if (pr && mov) {
      const val = mov.measurement === 'weight_kg' ? `${pr.value} kg` : String(pr.value)
      topPrLabel = `${val} · ${mov.name}`
    }
  }

  const name = athlete?.full_name ?? slug
  const discipline = athlete?.discipline ? DISCIPLINE_LABELS[athlete.discipline] ?? '' : ''

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200, height: 630,
          background: '#0C0E0B',
          display: 'flex', flexDirection: 'column',
          justifyContent: 'center', padding: '80px 96px',
          fontFamily: 'sans-serif', position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 40 }}>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#3d8f63', letterSpacing: '0.08em' }}>
            BLOX ATHLETES
          </span>
        </div>

        <div style={{ fontSize: 76, fontWeight: 700, color: '#F0F2EF', lineHeight: 1, letterSpacing: '-0.02em', marginBottom: 24, display: 'flex' }}>
          {name}
        </div>

        {discipline ? (
          <div style={{ display: 'flex', marginBottom: 40 }}>
            <span style={{ fontSize: 22, color: '#3d8f63', background: 'rgba(42,107,74,0.15)', padding: '8px 20px', borderRadius: 100 }}>
              {discipline}
            </span>
          </div>
        ) : <div style={{ display: 'flex', marginBottom: 40 }} />}

        {topPrLabel ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 48, fontWeight: 300, color: '#F0F2EF', letterSpacing: '-0.02em' }}>
              {topPrLabel}
            </span>
          </div>
        ) : <div style={{ display: 'flex' }} />}

        <div style={{ position: 'absolute', bottom: 56, left: 96, right: 96, display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, color: '#424840' }}>athletes.getblox.io/{slug}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
