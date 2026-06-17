/**
 * Branding del área de Club (cuerpo técnico de club deportivo).
 * Misma familia visual que /equipo pero con acento distinto para
 * distinguir el contexto sin confundir al usuario.
 */

export const CLUB_BG = {
  background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
} as const

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  disponible:  { label: 'Disponible',  color: '#166534', bg: '#dcfce7' },
  lesionado:   { label: 'Lesionado',   color: '#991b1b', bg: '#fee2e2' },
  recuperacion:{ label: 'Recuperación',color: '#92400e', bg: '#fef3c7' },
  suspendido:  { label: 'Suspendido',  color: '#5b21b6', bg: '#ede9fe' },
  licencia:    { label: 'Licencia',    color: '#374151', bg: '#f3f4f6' },
}

export const FED_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  vigente:    { label: 'Ficha OK',      color: '#166534', bg: '#dcfce7' },
  vencida:    { label: 'Ficha vencida', color: '#92400e', bg: '#fef3c7' },
  tramite:    { label: 'En trámite',    color: '#1e40af', bg: '#dbeafe' },
  sin_ficha:  { label: 'Sin ficha',     color: '#374151', bg: '#f3f4f6' },
}

export function ClubTag() {
  return (
    <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#2a6b4a]">
      Club
    </span>
  )
}
