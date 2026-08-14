/** Normaliza el email para que mayúsculas y espacios no creen inscripciones duplicadas. */
export function normalizeSessionEmail(value: string): string | null {
  const email = value.trim().toLowerCase()
  if (email.length > 254) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null
}
