/**
 * Branding del área de Club (cuerpo técnico de club deportivo).
 * Misma familia visual que /equipo pero con acento distinto para
 * distinguir el contexto sin confundir al usuario.
 */

export const CLUB_BG = {
  background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
} as const

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot?: string }> = {
  disponible:             { label: 'Disponible',       color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  disponible_restriccion: { label: 'Con restricción',  color: '#0369a1', bg: '#e0f2fe', dot: '#38bdf8' },
  lesionado:              { label: 'Lesionado',         color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
  recuperacion:           { label: 'Recuperación',      color: '#92400e', bg: '#fef3c7', dot: '#f97316' },
  suspendido:             { label: 'Suspendido',        color: '#5b21b6', bg: '#ede9fe', dot: '#8b5cf6' },
  ausente:                { label: 'Ausente',           color: '#374151', bg: '#f3f4f6', dot: '#9ca3af' },
  no_seleccionado:        { label: 'No seleccionado',  color: '#6b7280', bg: '#f9fafb', dot: '#d1d5db' },
}

/**
 * Opciones que el jugador puede declarar para disponibilidad ante un partido.
 * NO incluye 'no_seleccionado' (ese lo asigna el coach, no el jugador).
 */
export const AVAILABILITY_OPTIONS: {
  value: string
  label: string
  sublabel: string
  color: string
  bg: string
  emoji: string
}[] = [
  { value: 'disponible',             label: 'Disponible',       sublabel: 'Listo para jugar',       color: '#166534', bg: '#dcfce7', emoji: '✅' },
  { value: 'disponible_restriccion', label: 'Con restricción',  sublabel: 'Disponible con reservas', color: '#0369a1', bg: '#e0f2fe', emoji: '⚠️' },
  { value: 'lesionado',              label: 'Lesionado',        sublabel: 'No puedo jugar',         color: '#991b1b', bg: '#fee2e2', emoji: '🩹' },
  { value: 'recuperacion',           label: 'En recuperación',  sublabel: 'Todavía recuperándome',  color: '#92400e', bg: '#fef3c7', emoji: '🔄' },
  { value: 'suspendido',             label: 'Suspendido',       sublabel: 'Sanción vigente',        color: '#5b21b6', bg: '#ede9fe', emoji: '🚫' },
  { value: 'ausente',                label: 'Ausente',          sublabel: 'No voy a estar',         color: '#374151', bg: '#f3f4f6', emoji: '🏠' },
]


export const FED_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  vigente:   { label: 'Al día',      color: '#166534', bg: '#dcfce7' },
  vencida:   { label: 'Vencida',     color: '#92400e', bg: '#fef3c7' },
  tramite:   { label: 'En trámite',  color: '#1e40af', bg: '#dbeafe' },
  sin_ficha: { label: 'No fichado',  color: '#6b7280', bg: '#f3f4f6' },
}

export function ClubTag() {
  return (
    <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#2a6b4a]">
      Club
    </span>
  )
}
