/**
 * Normalización y comparación de documentos de identidad.
 *
 * La deduplicación de atletas/jugadores se hace por (tipo + número) normalizados:
 * "DNI 40.123.456" y "dni 40123456" son el mismo documento. Al comparar,
 * ignoramos mayúsculas, puntos, espacios y guiones.
 */

/** Número sin puntos, espacios ni guiones y en minúscula (soporta pasaportes con letras). */
export function normalizeDocNumber(value: string | null | undefined): string {
  if (!value) return ''
  return value.normalize('NFKC').replace(/[\s.\-]/g, '').toLowerCase()
}

/** Tipo de documento normalizado. Vacío cae a 'dni' (el default del producto). */
export function normalizeDocType(value: string | null | undefined): string {
  const t = (value ?? '').trim().toLowerCase()
  return t || 'dni'
}

/**
 * Clave única de un documento dentro de un plantel: `tipo:numero` normalizados.
 * Devuelve null si no hay número (no se puede deduplicar sin número).
 */
export function documentKey(
  type: string | null | undefined,
  number: string | null | undefined,
): string | null {
  const n = normalizeDocNumber(number)
  if (!n) return null
  return `${normalizeDocType(type)}:${n}`
}
