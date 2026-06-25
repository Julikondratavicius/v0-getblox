/**
 * Utilities for browser-local dates without hardcoded offsets.
 *
 * datetime-local inputs are wall-clock values in the user's current timezone.
 * The database should receive UTC instants (`toISOString()`).
 */

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function getLocalTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

export function formatDateTimeLocalInput(value: string | Date | null | undefined): string {
  if (!value) return ''
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  return [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate()),
  ].join('-') + `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function dateTimeLocalToUtcIso(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function getTimezoneOffsetForDateTimeLocal(value: string | null | undefined): number | null {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.getTimezoneOffset()
}

export function localDateKey(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return [
    date.getFullYear(),
    pad2(date.getMonth() + 1),
    pad2(date.getDate()),
  ].join('-')
}

export function todayLocalDateKey(): string {
  return localDateKey(new Date())
}
