/**
 * Comentarios de atletas — modelo compartido entre el panel de club y el del
 * coach independiente.
 *
 * Hay dos fuentes distintas donde el atleta deja texto libre:
 *
 *   1. `session_logs.comments` → lo escribe al cerrar una sesión de rutina.
 *      Existe para todo atleta, tenga club o no.
 *   2. `event_checkins.note`   → el Pulse después de un evento del calendario.
 *      Solo club, y trae además `feeling` (bienestar declarado, 1–5).
 *
 * Hasta ahora esos comentarios solo se veían dentro del perfil del atleta.
 * Este módulo define el ítem unificado y la regla de "señal" para poder
 * mostrarlos como feed en el dashboard. No toca Supabase: la lectura la hace
 * quien lo consume (repo del coach con RLS / route handler del club con
 * service_role, porque los session_logs son del coach, no del club).
 */

import { LOW_FEELING, RPE_ALTO, RPE_MUY_ALTO } from '@/lib/intelligence/thresholds'

export type AthleteCommentSource = 'routine' | 'calendar'

export type AthleteComment = {
  id: string
  /** Atleta (tabla `clients`). Es la clave que comparten ambas fuentes. */
  client_id: string
  athlete_name: string
  avatar_url: string | null
  /** ISO — cuándo lo dejó el atleta. */
  at: string
  /** Texto libre, ya normalizado. Nunca vacío: sin texto no hay ítem. */
  comment: string
  /** 1–10. */
  rpe: number | null
  duration_minutes: number | null
  /** 1–5. Solo lo carga el Pulse del calendario, así que en coach es null. */
  feeling: number | null
  source: AthleteCommentSource
  /** Nombre del evento cuando viene del calendario del club. */
  event_title: string | null
  /** Datos de plantel — solo presentes en el panel de club. */
  player_id?: string | null
  player_status?: string | null
  whatsapp?: string | null
}

/**
 * Señal: qué comentario merece que el coach lo mire primero.
 *
 * Deliberadamente NO filtra el feed — un "me duele la rodilla" puede venir con
 * RPE 5 y es justamente el que no se puede perder. La señal solo destaca.
 * El bienestar bajo pesa más que el esfuerzo alto: un RPE 9 en un día de carga
 * es esperable, sentirse mal no.
 *
 * Los umbrales viven en `lib/intelligence/thresholds.ts` — son los mismos que
 * usa el motor de señales. Antes estaban duplicados acá con otro valor de RPE,
 * así que el mismo atleta podía estar destacado en el feed y ausente del
 * ranking de atención sin explicación posible.
 */
export type CommentSignal = { label: string; tone: 'alert' | 'warn' }

export function commentSignal(c: Pick<AthleteComment, 'rpe' | 'feeling'>): CommentSignal | null {
  if (c.feeling != null && c.feeling <= LOW_FEELING) {
    return { label: 'Bienestar bajo', tone: 'alert' }
  }
  // Tres niveles, no dos: un RPE 10 y un RPE 8 no piden lo mismo. El corte de
  // arriba es el que además eleva un caso en el motor de señales.
  if (c.rpe != null && c.rpe >= RPE_MUY_ALTO) {
    return { label: 'Esfuerzo muy alto', tone: 'alert' }
  }
  if (c.rpe != null && c.rpe >= RPE_ALTO) {
    return { label: 'Esfuerzo alto', tone: 'warn' }
  }
  return null
}

/** Normaliza el texto de cualquiera de las dos fuentes. `null` = no es un ítem. */
export function normalizeComment(raw: string | null | undefined): string | null {
  const text = raw?.trim()
  return text ? text : null
}

/** Orden del feed: lo más reciente primero. */
export function sortByRecent(items: AthleteComment[]): AthleteComment[] {
  return [...items].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
}

/** Ventana por defecto del feed, en días. Compartida por club y coach. */
export const COMMENTS_WINDOW_DAYS = 14

/** Tope de ítems que devuelve el feed. */
export const COMMENTS_MAX_ITEMS = 12
