/**
 * StrengthProfileChart — perfil de fuerza del atleta (1RM actuales).
 * Barras horizontales por ejercicio, escaladas al máximo. Server component.
 * El "¿y qué?": ves tus máximos de un vistazo y dónde estás más fuerte/débil.
 *
 * Nota: strength_data es un mapa plano (valor actual), sin historial. La
 * progresión en el tiempo requiere loguear cada cambio (follow-up).
 */

const EXERCISE_META: Record<string, { label: string; emoji: string }> = {
  back_squat:     { label: 'Back Squat',      emoji: '🏋️' },
  front_squat:    { label: 'Front Squat',     emoji: '🏋️' },
  bench_press:    { label: 'Press de Banco',  emoji: '💪' },
  incline_press:  { label: 'Press Inclinado', emoji: '💪' },
  overhead_press: { label: 'Press Militar',   emoji: '🥊' },
  deadlift:       { label: 'Peso Muerto',     emoji: '🔩' },
  rdl:            { label: 'RDL',             emoji: '🔩' },
  hip_thrust:     { label: 'Hip Thrust',      emoji: '🍑' },
  barbell_row:    { label: 'Remo con Barra',  emoji: '🚣' },
  pullup:         { label: 'Dominadas (+peso)', emoji: '🧗' },
  power_clean:    { label: 'Power Clean',     emoji: '⚡' },
  power_snatch:   { label: 'Power Snatch',    emoji: '⚡' },
}

export function StrengthProfileChart({ strengthData }: { strengthData: Record<string, number> | null | undefined }) {
  const rows = Object.entries(strengthData ?? {})
    .filter(([key, v]) => EXERCISE_META[key] && typeof v === 'number' && v > 0)
    .map(([key, v]) => ({ key, value: v, ...EXERCISE_META[key]! }))
    .sort((a, b) => b.value - a.value)

  if (rows.length === 0) return null

  const max = rows[0]!.value

  return (
    <div className="rounded-2xl border border-(color:--app-border) bg-(--app-surface) p-4">
      <div className="mb-3">
        <p className="text-[13px] font-black text-(color:--app-text)">Perfil de fuerza</p>
        <p className="text-[11px] text-(color:--app-text-muted)">Tus máximos en 1 repetición (1RM)</p>
      </div>

      <div className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <div key={r.key} className="flex items-center gap-2.5">
            <span className="w-[22px] shrink-0 text-center text-[15px] leading-none">{r.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="truncate text-[12px] font-semibold text-(color:--app-text)">{r.label}</span>
                <span className="shrink-0 text-[12px] font-black tabular-nums text-(color:--app-accent-fg)">{r.value} kg</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-(--app-surface-4)">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(6, Math.round((r.value / max) * 100))}%`,
                    background: 'linear-gradient(90deg, var(--app-accent) 0%, #3db870 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
