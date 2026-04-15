/** Retorna la hora actual en Argentina (GMT-3), sin importar el timezone del dispositivo. */
export function getArgentinaDate(): Date {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  return new Date(utcMs - 3 * 60 * 60_000) // GMT-3
}

/** "Buenos días" / "Buenas tardes" / "Buenas noches" según hora argentina. */
export function getGreeting(): string {
  const h = getArgentinaDate().getHours()
  if (h >= 6 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

/** Formatea una fecha ISO como 'YYYY-MM-DD' en zona Argentina. */
export function toArgentinaDateStr(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 3 * 60 * 60_000)
  return d.toISOString().slice(0, 10)
}

/** 'YYYY-MM-DD' de hoy en Argentina. */
export function todayArgStr(): string {
  return getArgentinaDate().toISOString().slice(0, 10)
}

/** Resta N días a una fecha 'YYYY-MM-DD' y devuelve 'YYYY-MM-DD'. */
export function subtractDays(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - n)
  return d.toISOString().slice(0, 10)
}
