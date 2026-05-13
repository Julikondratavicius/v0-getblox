import { ExternalLink, Play, Timer, Repeat2, ChevronRight } from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Exercise = {
  name: string
  setsDisplay: string      // e.g. "4 × 3 rep", "30 seg", "7 × 15 seg"
  modifier?: string        // e.g. "c/pp", "c/l", "c/barra"
  note?: string
  video?: string
}

type Section = {
  id: string
  name: string
  emoji: string
  accent: string           // color del borde + badge
  accentBg: string         // fondo sutil del header
  series?: number
  rest?: string
  note?: string
  exercises: Exercise[]
}

// ─── Datos del PDF ────────────────────────────────────────────────────────────

const WORKOUT: { day: string; date: string; sections: Section[] } = {
  day: 'Miércoles',
  date: '13 de mayo',
  sections: [
    {
      id: 'calentamiento',
      name: 'Calentamiento',
      emoji: '🔥',
      accent: '#fbbf24',
      accentBg: 'rgba(251,191,36,0.08)',
      note: '1° correctivos del pizarrón LMF · Movilidad articular ×2 vueltas',
      exercises: [
        { name: 'Correctivos LMF', setsDisplay: '5 min', note: 'Ver pizarrón' },
        { name: 'Movilidad articular', setsDisplay: '×2 vueltas', note: '8 ejercicios — ver tabla' },
      ],
    },
    {
      id: 'conectores',
      name: 'Conectores',
      emoji: '🔗',
      accent: '#c084fc',
      accentBg: 'rgba(192,132,252,0.08)',
      series: 3,
      note: 'Al final solo 1 vez',
      exercises: [
        { name: 'PF Frontal', setsDisplay: '30 seg' },
        { name: 'Plancha lateral', setsDisplay: '30 seg' },
        { name: 'Lumbares', setsDisplay: '30 seg' },
        { name: 'Cuadrupedia isométrica', setsDisplay: '30 seg', note: 'Con disco 15 kg' },
      ],
    },
    {
      id: 'balistico',
      name: 'Balístico',
      emoji: '⚡',
      accent: '#f97316',
      accentBg: 'rgba(249,115,22,0.08)',
      series: 3,
      rest: '2–3 min',
      exercises: [
        {
          name: 'COD Wall Drills',
          setsDisplay: '3 × 3 rep',
          modifier: 'c/l',
          video: 'https://youtu.be/0Pu2hQm7Iiw?si=6Q9wlvWr83dNYggs',
        },
        {
          name: 'Caídas extensión tijera + empuje lateral',
          setsDisplay: '3 × 3 rep',
          modifier: 'c/l',
        },
      ],
    },
    {
      id: 'principal',
      name: 'Principal',
      emoji: '💪',
      accent: '#34d399',
      accentBg: 'rgba(52,211,153,0.08)',
      series: 4,
      rest: '3 min',
      exercises: [
        {
          name: 'Sentadilla búlgara',
          setsDisplay: '4 × 3 rep',
          modifier: 'c/pp',
          note: '30% RM Sentadilla',
        },
        {
          name: 'Wall Drills COD',
          setsDisplay: '4 × 3 rep',
          modifier: 'c/pp',
          video: 'https://youtube.com/shorts/ZAn4YrFZDEQ?si=JHQpe4xF3IWni7hu',
        },
        {
          name: 'Remo parado',
          setsDisplay: '4 × 5 rep',
          modifier: 'c/barra',
        },
        {
          name: 'Lanzamientos cubierta',
          setsDisplay: '4 × 3 rep',
          note: 'Hacia abajo',
        },
      ],
    },
    {
      id: 'equilibrador',
      name: 'Equilibrador',
      emoji: '⚖️',
      accent: '#22d3ee',
      accentBg: 'rgba(34,211,238,0.08)',
      series: 4,
      rest: '3 min',
      exercises: [
        { name: 'Press hombros', setsDisplay: '4 × 5 rep', modifier: 'c/barra' },
        { name: 'Hip Thrust 1 pierna', setsDisplay: '4 × 6 rep', modifier: 'c/pp' },
        { name: 'Bíceps', setsDisplay: '4 × 8 rep', modifier: 'c/barra' },
      ],
    },
    {
      id: 'cardio',
      name: 'Cardio',
      emoji: '❤️',
      accent: '#f87171',
      accentBg: 'rgba(248,113,113,0.08)',
      series: 7,
      exercises: [
        {
          name: 'Battle Rope',
          setsDisplay: '7 × 15 seg',
          note: 'Hacer variantes',
          video: 'https://youtube.com/shorts/ShV0PUKMtxY?si=1ZLwRwDrI6Pf5Svi',
        },
        { name: 'Trote en el lugar', setsDisplay: '7 × 45 seg' },
      ],
    },
    {
      id: 'zona-media',
      name: 'Zona Media',
      emoji: '🎯',
      accent: '#fb923c',
      accentBg: 'rgba(251,146,60,0.08)',
      series: 4,
      exercises: [
        { name: 'Ejercicios zona media', setsDisplay: '4 × 30 pasos' },
      ],
    },
    {
      id: 'recuperacion',
      name: 'Recuperación',
      emoji: '🧘',
      accent: '#94a3b8',
      accentBg: 'rgba(148,163,184,0.08)',
      note: 'Máx. 10 min de rolo / stick / pelota',
      exercises: [
        { name: 'Movilidad general', setsDisplay: '2x lento', note: 'Cadera · Hombros · Rotadores' },
        { name: 'Stretching', setsDisplay: '1 min', modifier: 'c/ejercicio' },
        { name: 'Respiración', setsDisplay: '×3', note: 'Inhala nariz 6 seg · Sostener 4 seg · Exhala boca 10 seg' },
      ],
    },
  ],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function totalExercises(sections: Section[]) {
  return sections.reduce((n, s) => n + s.exercises.length, 0)
}

// ─── Componentes ──────────────────────────────────────────────────────────────

function SectionCard({ s }: { s: Section }) {
  return (
    <div
      style={{
        background: '#122019',
        border: '1px solid #1e3529',
        borderRadius: 16,
        overflow: 'hidden',
      }}
    >
      {/* Header de sección */}
      <div
        style={{
          background: s.accentBg,
          borderBottom: `1px solid #1e3529`,
          padding: '14px 16px 12px',
          borderLeft: `3px solid ${s.accent}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 18 }}>{s.emoji}</span>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 15,
              fontWeight: 700,
              color: '#f0faf5',
              letterSpacing: '-0.01em',
            }}
          >
            {s.name}
          </span>

          {/* Badges */}
          {s.series && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: 20,
                padding: '2px 9px',
                fontSize: 12,
                fontWeight: 600,
                color: s.accent,
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              <Repeat2 size={11} />
              {s.series} series
            </span>
          )}
          {s.rest && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: 20,
                padding: '2px 9px',
                fontSize: 12,
                fontWeight: 600,
                color: '#94a3b8',
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              <Timer size={11} />
              Pausa {s.rest}
            </span>
          )}
        </div>

        {s.note && (
          <p
            style={{
              marginTop: 6,
              fontSize: 12,
              color: '#6b9e84',
              fontFamily: "'DM Sans', sans-serif",
              fontStyle: 'italic',
            }}
          >
            {s.note}
          </p>
        )}
      </div>

      {/* Lista de ejercicios */}
      <div style={{ padding: '4px 0 8px' }}>
        {s.exercises.map((ex, i) => (
          <ExerciseRow key={i} ex={ex} accent={s.accent} last={i === s.exercises.length - 1} />
        ))}
      </div>
    </div>
  )
}

function ExerciseRow({ ex, accent, last }: { ex: Exercise; accent: string; last: boolean }) {
  return (
    <div
      style={{
        padding: '12px 16px',
        borderBottom: last ? 'none' : '1px solid #1a2e22',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
      }}
    >
      {/* Dot */}
      <div
        style={{
          marginTop: 5,
          width: 6,
          height: 6,
          borderRadius: 3,
          background: accent,
          flexShrink: 0,
          opacity: 0.7,
        }}
      />

      {/* Nombre + nota */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 14,
            fontWeight: 600,
            color: '#e8f5ee',
            lineHeight: 1.4,
          }}
        >
          {ex.name}
          {ex.modifier && (
            <span
              style={{
                marginLeft: 6,
                fontSize: 11,
                fontWeight: 500,
                color: '#4d8c6e',
                background: 'rgba(77,140,110,0.15)',
                borderRadius: 4,
                padding: '1px 5px',
              }}
            >
              {ex.modifier}
            </span>
          )}
        </p>
        {ex.note && (
          <p
            style={{
              marginTop: 2,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 12,
              color: '#4d8c6e',
            }}
          >
            {ex.note}
          </p>
        )}
      </div>

      {/* Sets + video */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <span
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 13,
            fontWeight: 700,
            color: accent,
            letterSpacing: '-0.01em',
          }}
        >
          {ex.setsDisplay}
        </span>

        {ex.video && (
          <a
            href={ex.video}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.10)',
              color: '#94a3b8',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <Play size={12} fill="currentColor" />
          </a>
        )}
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function CaranchosPage() {
  const totalEx = totalExercises(WORKOUT.sections)
  const totalSeries = WORKOUT.sections.reduce((n, s) => n + (s.series ?? 1), 0)

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0c1e14',
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 480, margin: '0 auto', paddingBottom: 48 }}>

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div
          style={{
            padding: '32px 20px 24px',
            borderBottom: '1px solid #1e3529',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: 'linear-gradient(135deg, #1e4d2f 0%, #2a6b4a 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
                border: '1px solid #2a6b4a',
              }}
            >
              🦅
            </div>
            <div>
              <p
                style={{
                  fontFamily: "'Syne', sans-serif",
                  fontSize: 20,
                  fontWeight: 800,
                  color: '#f0faf5',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.1,
                }}
              >
                Los Caranchos
              </p>
              <p style={{ fontSize: 13, color: '#4d8c6e', marginTop: 2 }}>
                {WORKOUT.day}, {WORKOUT.date}
              </p>
            </div>
          </div>

          {/* Stats row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
            }}
          >
            {[
              { label: 'Secciones', value: WORKOUT.sections.length },
              { label: 'Ejercicios', value: totalEx },
              { label: 'Series tot.', value: totalSeries },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  background: '#122019',
                  border: '1px solid #1e3529',
                  borderRadius: 12,
                  padding: '10px 12px',
                  textAlign: 'center',
                }}
              >
                <p
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    fontSize: 22,
                    fontWeight: 700,
                    color: '#72e0a0',
                    lineHeight: 1,
                  }}
                >
                  {value}
                </p>
                <p style={{ fontSize: 11, color: '#4d8c6e', marginTop: 4, fontWeight: 500 }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Secciones ─────────────────────────────────────────────────────── */}
        <div style={{ padding: '20px 16px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {WORKOUT.sections.map((s) => (
            <SectionCard key={s.id} s={s} />
          ))}
        </div>

        {/* ── Footer ────────────────────────────────────────────────────────── */}
        <div
          style={{
            marginTop: 40,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#122019',
              border: '1px solid #1e3529',
              borderRadius: 20,
              padding: '8px 16px',
            }}
          >
            <span style={{ fontSize: 12, color: '#4d8c6e' }}>Powered by</span>
            <span
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 13,
                fontWeight: 700,
                color: '#72e0a0',
              }}
            >
              BLOX
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
