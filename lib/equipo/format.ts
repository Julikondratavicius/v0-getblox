/** Helpers de formato compartidos por las vistas de /equipo. */

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = parts[0]?.[0] ?? ''
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

export function formatRelative(iso: string | null): string {
  if (!iso) return 'Sin registro'
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff <= 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff < 7) return `Hace ${diff} días`
  if (diff < 30) return `Hace ${Math.floor(diff / 7)} sem.`
  return `Hace ${Math.floor(diff / 30)} mes${Math.floor(diff / 30) > 1 ? 'es' : ''}`
}

export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function rpeColor(rpe: number): string {
  if (rpe <= 4) return '#22c55e'
  if (rpe <= 6) return '#2a6b4a'
  if (rpe <= 7) return '#d97706'
  if (rpe <= 8) return '#ea580c'
  return '#dc2626'
}

export function rpeBg(rpe: number): string {
  if (rpe <= 4) return '#f0fdf4'
  if (rpe <= 6) return '#f0f9f4'
  if (rpe <= 7) return '#fffbeb'
  if (rpe <= 8) return '#fff7ed'
  return '#fef2f2'
}
