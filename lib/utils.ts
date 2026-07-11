import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Normaliza texto para búsquedas: lower-case + sin tildes/acentos.
 * Ej: "Bíceps" → "biceps", "Glúteos" → "gluteos".
 * Útil para que "biceps" matchee "Bíceps" sin que el usuario tenga que
 * escribir las tildes.
 */
export function foldText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

/**
 * Devuelve la URL del video solo si es una URL http(s) real. Los coaches a veces
 * escriben notas ("40 % DEL PESO MUERTO…") en el campo de video; renderizarlas
 * como <a href> hacía que la app navegara a una ruta rota (ERR_FAILED). En ese
 * caso devolvemos null → no se muestra el botón de video.
 */
export function validVideoUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!/^https?:\/\//i.test(trimmed)) return null
  try {
    new URL(trimmed)
    return trimmed
  } catch {
    return null
  }
}
