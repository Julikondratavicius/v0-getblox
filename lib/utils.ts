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
