'use client'

import { useState } from 'react'
import { Play, Timer, Repeat2, ChevronDown, ChevronUp } from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Exercise = {
  name: string
  setsDisplay: string
  muscleGroup?: string
  modifier?: string
  note?: string
  video?: string
}

type Section = {
  id: string
  name: string
  emoji: string
  accent: string
  accentBg: string
  series?: number
  rest?: string
  note?: string
  exercises: Exercise[]
}

// ─── Datos del entrenamiento ──────────────────────────────────────────────────

const WORKOUT: { day: string; date: string; sections: Section[] } = {
  day: 'Miércoles',
  date: '13 de mayo',
  sections: [
    {
      id: 'calentamiento',
      name: 'Calentamiento',
      emoji: '🔥',
      accent: '#d97706',
      accentBg: 'rgba(217,119,6,0.07)',
      note: '1° correctivos del pizarrón LMF · Movilidad articular ×2 vueltas',
      exercises: [
        {
          name: 'Correctivos LMF',
          setsDisplay: '5 min',
          muscleGroup: 'Activación general',
          note: 'Ver pizarrón',
        },
        {
          name: 'Rotación cervical',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Cuello / Movilidad',
          note: '8 rep c/lado — lento y controlado',
        },
        {
          name: 'Péndulo de hombros',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Hombros / Movilidad',
          note: '10 círculos c/lado — hacia delante y atrás',
        },
        {
          name: 'Rotación de tronco parado',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Columna torácica / Core',
          note: '10 rep c/lado — brazos cruzados en pecho',
        },
        {
          name: 'Círculos de cadera',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Cadera / Glúteos',
          note: '10 círculos c/lado',
        },
        {
          name: 'Bisagra de cadera',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Isquiotibiales / Glúteos',
          note: '10 rep — empuje de caderas hacia atrás',
        },
        {
          name: 'Sentadilla profunda con agarre',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Tobillo / Cadera / Cuádriceps',
          note: '10 rep — agarrarse de soporte, talones en suelo',
        },
        {
          name: 'Lunge con rotación torácica',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Flexores cadera / Torácica',
          note: '8 rep c/lado — rotar hacia la pierna adelantada',
        },
        {
          name: 'Movilidad de tobillo en pared',
          setsDisplay: '×2 vueltas',
          muscleGroup: 'Tobillo / Pantorrilla',
          note: '10 rep c/lado — rodilla toca pared sin levantar talón',
        },
      ],
    },
    {
      id: 'conectores',
      name: 'Conectores',
      emoji: '🔗',
      accent: '#7c3aed',
      accentBg: 'rgba(124,58,237,0.07)',
      series: 3,
      note: 'Al final solo 1 vez',
      exercises: [
        {
          name: 'Plancha frontal',
          setsDisplay: '30 seg',
          muscleGroup: 'Core anterior / Estabilización',
        },
        {
          name: 'Plancha lateral',
          setsDisplay: '30 seg',
          muscleGroup: 'Oblicuos / Core lateral',
          modifier: 'c/lado',
        },
        {
          name: 'Lumbares',
          setsDisplay: '30 seg',
          muscleGroup: 'Lumbar / Core posterior',
        },
        {
          name: 'Cuadrupedia isométrica',
          setsDisplay: '30 seg',
          muscleGroup: 'Core estabilizador / Glúteos',
          note: 'Con disco 15 kg',
        },
      ],
    },
    {
      id: 'balistico',
      name: 'Balístico',
      emoji: '⚡',
      accent: '#ea580c',
      accentBg: 'rgba(234,88,12,0.07)',
      series: 3,
      rest: '2–3 min',
      exercises: [
        {
          name: 'COD Wall Drills',
          setsDisplay: '3 × 3 rep',
          muscleGroup: 'Cadena posterior / Aceleración',
          modifier: 'c/lado',
          video: 'https://youtu.be/0Pu2hQm7Iiw?si=6Q9wlvWr83dNYggs',
        },
        {
          name: 'Caídas extensión tijera + empuje lateral',
          setsDisplay: '3 × 3 rep',
          muscleGroup: 'Cadena cinética / COD',
          modifier: 'c/lado',
        },
      ],
    },
    {
      id: 'principal',
      name: 'Principal',
      emoji: '💪',
      accent: '#16a34a',
      accentBg: 'rgba(22,163,74,0.07)',
      series: 4,
      rest: '3 min',
      exercises: [
        {
          name: 'Sentadilla búlgara',
          setsDisplay: '4 × 3 rep',
          muscleGroup: 'Cuádriceps / Glúteos / Isquiotibiales',
          modifier: 'c/pp',
          note: '30% RM Sentadilla',
        },
        {
          name: 'Wall Drills COD',
          setsDisplay: '4 × 3 rep',
          muscleGroup: 'Cadena posterior / Potencia',
          modifier: 'c/pp',
          video: 'https://youtube.com/shorts/ZAn4YrFZDEQ?si=JHQpe4xF3IWni7hu',
        },
        {
          name: 'Remo parado',
          setsDisplay: '4 × 5 rep',
          muscleGroup: 'Dorsales / Romboides / Bíceps',
          modifier: 'c/barra',
        },
        {
          name: 'Lanzamientos cubierta',
          setsDisplay: '4 × 3 rep',
          muscleGroup: 'Core / Hombros / Explosividad',
          note: 'Hacia abajo',
        },
      ],
    },
    {
      id: 'equilibrador',
      name: 'Equilibrador',
      emoji: '⚖️',
      accent: '#0891b2',
      accentBg: 'rgba(8,145,178,0.07)',
      series: 4,
      rest: '3 min',
      exercises: [
        {
          name: 'Press hombros',
          setsDisplay: '4 × 5 rep',
          muscleGroup: 'Deltoides / Tríceps',
          modifier: 'c/barra',
        },
        {
          name: 'Hip Thrust 1 pierna',
          setsDisplay: '4 × 6 rep',
          muscleGroup: 'Glúteos / Core',
          modifier: 'c/pp',
        },
        {
          name: 'Curl de bíceps',
          setsDisplay: '4 × 8 rep',
          muscleGroup: 'Bíceps / Braquial',
          modifier: 'c/barra',
        },
      ],
    },
    {
      id: 'cardio',
      name: 'Cardio',
      emoji: '❤️',
      accent: '#dc2626',
      accentBg: 'rgba(220,38,38,0.07)',
      series: 7,
      exercises: [
        {
          name: 'Battle Rope',
          setsDisplay: '7 × 15 seg',
          muscleGroup: 'Hombros / Core / Cardiovascular',
          note: 'Hacer variantes',
          video: 'https://youtube.com/shorts/ShV0PUKMtxY?si=1ZLwRwDrI6Pf5Svi',
        },
        {
          name: 'Trote en el lugar',
          setsDisplay: '7 × 45 seg',
          muscleGroup: 'Cardiovascular / Miembro inferior',
        },
      ],
    },
    {
      id: 'zona-media',
      name: 'Zona Media',
      emoji: '🎯',
      accent: '#d97706',
      accentBg: 'rgba(217,119,6,0.07)',
      series: 4,
      exercises: [
        {
          name: 'Ejercicios zona media',
          setsDisplay: '4 × 30 pasos',
          muscleGroup: 'Core completo / Estabilización',
        },
      ],
    },
    {
      id: 'recuperacion',
      name: 'Recuperación',
      emoji: '🧘',
      accent: '#64748b',
      accentBg: 'rgba(100,116,139,0.07)',
      note: 'Máx. 10 min de rolo / stick / pelota',
      exercises: [
        {
          name: 'Movilidad general',
          setsDisplay: '2× lento',
          muscleGroup: 'Cadera / Hombros / Rotadores',
        },
        {
          name: 'Stretching',
          setsDisplay: '1 min',
          muscleGroup: 'Cuerpo completo',
          modifier: 'c/ejercicio',
        },
        {
          name: 'Respiración',
          setsDisplay: '×3',
          muscleGroup: 'Sistema nervioso / Recuperación',
          note: 'Inhala nariz 6 seg · Sostener 4 seg · Exhala boca 10 seg',
        },
      ],
    },
  ],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function totalExercises(sections: Section[]) {
  return sections.reduce((n, s) => n + s.exercises.length, 0)
}

// ─── ExerciseRow ──────────────────────────────────────────────────────────────

function ExerciseRow({ ex, accent, last }: { ex: Exercise; accent: string; last: boolean }) {
  return (
    <div
      style={{
        padding: '11px 16px',
        borderBottom: last ? 'none' : '1px solid #f0efe9',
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
          opacity: 0.65,
        }}
      />

      {/* Nombre + grupo muscular + nota */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontFamily: "'DM Sans', system-ui, sans-serif",
            fontSize: 14,
            fontWeight: 600,
            color: '#302f2b',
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
                color: accent,
                background: `${accent}18`,
                borderRadius: 4,
                padding: '1px 6px',
              }}
            >
              {ex.modifier}
            </span>
          )}
        </p>
        {ex.muscleGroup && (
          <p
            style={{
              marginTop: 1,
              fontFamily: "'DM Sans', system-ui, sans-serif",
              fontSize: 12,
              color: '#8f8e8b',
              fontWeight: 500,
            }}
          >
            {ex.muscleGroup}
          </p>
        )}
        {ex.note && (
          <p
            style={{
              marginTop: 2,
              fontFamily: "'DM Sans', system-ui, sans-serif",
              fontSize: 12,
              color: '#a8a7a3',
              fontStyle: 'italic',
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
            fontFamily: "'DM Sans', system-ui, sans-serif",
            fontSize: 13,
            fontWeight: 700,
            color: accent,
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
              background: `${accent}12`,
              border: `1px solid ${accent}30`,
              color: accent,
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <Play size={11} fill="currentColor" />
          </a>
        )}
      </div>
    </div>
  )
}

// ─── SectionCard (colapsable) ─────────────────────────────────────────────────

function SectionCard({ s, defaultOpen = false }: { s: Section; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #edece7',
        borderRadius: 16,
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '14px 16px',
          background: s.accentBg,
          borderLeft: `3px solid ${s.accent}`,
          cursor: 'pointer',
          textAlign: 'left',
          borderBottom: open ? '1px solid #edece7' : 'none',
        }}
      >
        <span style={{ fontSize: 18, lineHeight: 1 }}>{s.emoji}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              fontFamily: "'DM Sans', system-ui, sans-serif",
              fontSize: 14,
              fontWeight: 700,
              color: '#302f2b',
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
            }}
          >
            {s.name}
          </span>
        </div>

        {/* Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {s.series && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                background: `${s.accent}15`,
                borderRadius: 20,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 600,
                color: s.accent,
                fontFamily: "'DM Sans', system-ui, sans-serif",
              }}
            >
              <Repeat2 size={10} />
              {s.series} series
            </span>
          )}
          {s.rest && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                background: 'rgba(143,142,139,0.10)',
                borderRadius: 20,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 600,
                color: '#8f8e8b',
                fontFamily: "'DM Sans', system-ui, sans-serif",
              }}
            >
              <Timer size={10} />
              {s.rest}
            </span>
          )}
          <span style={{ color: '#8f8e8b', marginLeft: 2 }}>
            {open
              ? <ChevronUp size={16} />
              : <ChevronDown size={16} />}
          </span>
        </div>
      </button>

      {/* Nota de sección */}
      {open && s.note && (
        <div
          style={{
            padding: '8px 16px 6px 35px',
            background: s.accentBg,
            borderBottom: '1px solid #edece7',
          }}
        >
          <p
            style={{
              fontFamily: "'DM Sans', system-ui, sans-serif",
              fontSize: 12,
              color: '#8f8e8b',
              fontStyle: 'italic',
            }}
          >
            {s.note}
          </p>
        </div>
      )}

      {/* Ejercicios */}
      {open && (
        <div style={{ padding: '4px 0 8px' }}>
          {s.exercises.map((ex, i) => (
            <ExerciseRow
              key={i}
              ex={ex}
              accent={s.accent}
              last={i === s.exercises.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function CaranchosPage() {
  const totalEx = totalExercises(WORKOUT.sections)
  const totalSeries = WORKOUT.sections.reduce((n, s) => n + (s.series ?? 0), 0)

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#fafaf8',
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 480, margin: '0 auto', paddingBottom: 48 }}>

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div
          style={{
            padding: '28px 20px 20px',
            borderBottom: '1px solid #edece7',
            background: '#ffffff',
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <p
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: 22,
                fontWeight: 800,
                color: '#302f2b',
                letterSpacing: '-0.02em',
                lineHeight: 1.15,
                marginBottom: 4,
              }}
            >
              Rutina de hoy
            </p>
            <p
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: 14,
                color: '#8f8e8b',
                fontWeight: 500,
              }}
            >
              {WORKOUT.day}, {WORKOUT.date} · Club Los Caranchos
            </p>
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
                  background: '#f4faf6',
                  border: '1px solid #d1ead9',
                  borderRadius: 12,
                  padding: '10px 12px',
                  textAlign: 'center',
                }}
              >
                <p
                  style={{
                    fontFamily: "'DM Sans', system-ui, sans-serif",
                    fontSize: 22,
                    fontWeight: 700,
                    color: '#2a6b4a',
                    lineHeight: 1,
                  }}
                >
                  {value}
                </p>
                <p
                  style={{
                    fontFamily: "'DM Sans', system-ui, sans-serif",
                    fontSize: 11,
                    color: '#4d8c6e',
                    marginTop: 4,
                    fontWeight: 500,
                  }}
                >
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Secciones ─────────────────────────────────────────────────────── */}
        <div style={{ padding: '16px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {WORKOUT.sections.map((s, i) => (
            <SectionCard key={s.id} s={s} defaultOpen={i === 0} />
          ))}
        </div>

        {/* ── Footer ────────────────────────────────────────────────────────── */}
        <div
          style={{
            marginTop: 36,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#f4faf6',
              border: '1px solid #d1ead9',
              borderRadius: 20,
              padding: '8px 16px',
            }}
          >
            <span
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: 12,
                color: '#8f8e8b',
              }}
            >
              Powered by
            </span>
            <span
              style={{
                fontFamily: "'DM Sans', system-ui, sans-serif",
                fontSize: 13,
                fontWeight: 800,
                color: '#2a6b4a',
                letterSpacing: '-0.01em',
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
