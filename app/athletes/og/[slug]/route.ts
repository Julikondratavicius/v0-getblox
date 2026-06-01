import { ImageResponse } from 'next/og'
import { createServerSupabase } from '@/lib/supabase/server'

export const runtime = 'edge'

const DISCIPLINE_LABELS: Record<string, string> = {
  crossfit: 'CrossFit', hyrox: 'HYROX', weightlifting: 'Halterofilia',
  trail: 'Trail Running', triathlon: 'Triatlón', ocr: 'OCR', both: 'CrossFit & HYROX',
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  const supabase = await createServerSupabase()
  const { data: athlete } = await supabase
    .from('athletes')
    .select('full_name, discipline, location, username')
    .eq('username', slug)
    .single()

  const { data: prs } = supabase
    ? await supabase
        .from('personal_records')
        .select('value, athlete_movements(name, measurement)')
        .eq('athlete_id', (await supabase.from('athletes').select('id').eq('username', slug).single()).data?.id ?? '')
        .order('created_at', { ascending: false })
        .limit(1)
    : { data: null }

  const name = athlete?.full_name ?? slug
  const discipline = athlete?.discipline ? DISCIPLINE_LABELS[athlete.discipline] ?? '' : ''
  const topPr = prs?.[0]
  const movement = topPr?.athlete_movements as { name: string; measurement: string } | null

  return new ImageResponse(
    <div
      style={{
        width: 1200, height: 630,
        background: '#0C0E0B',
        display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: '80px 96px',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 48 }}>
        <div style={{ fontSize: 18, fontWeight: 600, color: '#3d8f63', letterSpacing: '0.04em' }}>
          BLOX ATHLETES
        </div>
      </div>

      {/* Name */}
      <div style={{ fontSize: 80, fontWeight: 600, color: '#F0F2EF', lineHeight: 1, letterSpacing: '-0.02em', marginBottom: 24 }}>
        {name}
      </div>

      {/* Discipline + location */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 48 }}>
        {discipline && (
          <div style={{ fontSize: 24, color: '#3d8f63', background: 'rgba(42,107,74,0.15)', padding: '8px 20px', borderRadius: 100, border: '1px solid rgba(42,107,74,0.35)' }}>
            {discipline}
          </div>
        )}
        {athlete?.location && (
          <div style={{ fontSize: 24, color: '#6B7368' }}>
            📍 {athlete.location}
          </div>
        )}
      </div>

      {/* Top PR */}
      {topPr && movement && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 'auto' }}>
          <div style={{ fontSize: 64, fontWeight: 300, color: '#F0F2EF', letterSpacing: '-0.03em' }}>
            {movement.measurement === 'weight_kg' ? `${topPr.value} kg` : `${topPr.value}`}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#6B7368', letterSpacing: '0.10em', textTransform: 'uppercase' }}>
            {movement.name}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{ position: 'absolute', bottom: 48, right: 96, fontSize: 18, color: '#424840' }}>
        athletes.getblox.io/{slug}
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
