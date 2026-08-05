export type EventType =
  | 'entrenamiento'
  | 'partido'
  | 'gimnasio'
  | 'fisio'
  | 'viaje'
  | 'institucional'

export interface ClubEvent {
  id:         string
  club_id:    string
  squad_id:   string | null
  type:       EventType
  title:      string
  description: string | null
  starts_at:  string
  ends_at:    string | null
  // La fecha está confirmada, pero el horario todavía puede estar pendiente.
  time_tbd:   boolean
  location:   string | null
  meeting_point: string | null
  instructions: string | null
  share_message: string | null
  program_event_id: string | null
  program_id: string | null
  linked_routine_id: string | null
  routine_assignments?: ClubEventRoutineAssignment[]
  recurrence_series_id: string | null
  recurrence_rule: Record<string, unknown>
  // Agrupa los partidos creados juntos (N categorías, un solo formulario).
  match_group_id: string | null
  // partido
  opponent:       string | null
  is_home:        boolean | null
  venue_address:  string | null
  competition:    string | null
  // viaje
  departure_time:    string | null
  return_time:       string | null
  transport_details: string | null
  plan_items: EventPlanItem[]
  // disponibilidad
  availability_window_days:   number
  availability_opens_at:      string | null
  availability_window_opened: boolean
  availability_via_link:      boolean
  // meta
  created_by: string | null
  created_at: string
  updated_at: string
  // agregado por la API
  call_up_summary: {
    convocados:    number
    confirmados:   number
    sin_responder: number
  } | null
  // resumen del Pulse (check-ins post-evento) — solo eventos deportivos
  checkin_summary: {
    responded:   number
    avg_rpe:     number | null
    avg_feeling: number | null
    entries:     { player: string; rpe: number | null; feeling: number | null; note: string | null }[]
  } | null
}

export type RoutineAudience = 'all' | 'forwards' | 'tres_cuartos' | 'position_group'

export interface ClubEventRoutineAssignment {
  id: string
  event_id: string
  routine_id: string
  audience: RoutineAudience
  position_group_id: string | null
}

export interface EventPlanItem {
  id?: string
  duration?: string
  activity: string
  group?: string
  notes?: string
  video_url?: string
}

/** Cómo llega físicamente el que dijo que sí. */
export type AvailabilityCondition = 'pleno' | 'molestia' | 'volviendo'

/** Por qué no viene el que dijo que no o que duda. */
export type AvailabilityReason = 'trabajo' | 'viaje' | 'lesion' | 'familiar' | 'otro'

export const AVAILABILITY_CONDITION_LABEL: Record<AvailabilityCondition, string> = {
  pleno:     'Pleno',
  molestia:  'Con una molestia',
  volviendo: 'Volviendo de una lesión',
}

export const AVAILABILITY_REASON_LABEL: Record<AvailabilityReason, string> = {
  trabajo:  'Trabajo',
  viaje:    'Viaje',
  lesion:   'Lesión',
  familiar: 'Familiar',
  otro:     'Otro',
}

/**
 * Una categoría que juega dentro de un mismo partido. El coach carga rival, cancha
 * y fecha una sola vez y define el horario de cada categoría; se crea un evento por
 * cada una, todos con el mismo match_group_id.
 */
export interface MatchCategoryInput {
  squad_id:  string
  starts_at: string
  ends_at?:  string | null
  time_tbd?: boolean
}

export interface CallUp {
  id:         string
  event_id:   string
  player_id:  string
  // Fase 1
  availability_declared:    'disponible' | 'no_disponible' | 'duda' | null
  availability_declared_at: string | null
  availability_note:        string | null
  // Fase 1 bis — la condición física es otra pregunta, no otro valor de la primera.
  availability_condition:   AvailabilityCondition | null
  availability_reason:      AvailabilityReason | null
  // Fase 2
  call_up_status:     'pendiente' | 'convocado' | 'no_convocado'
  call_up_decided_at: string | null
  role:       'titular' | 'suplente' | null
  sort_order: number | null
  // Fase 3
  status:       'confirmado' | 'rechazado' | null
  responded_at: string | null
}

// Estado calculado de la card desde el punto de vista del jugador autenticado
export type EventCardState =
  | 'no_callup'             // no hay fila en event_call_ups todavía
  | 'pending_availability'  // ventana abierta, jugador sin responder
  | 'availability_declared' // jugador respondió, esperando convocatoria
  | 'not_called_up'         // convocatoria publicada, jugador no convocado
  | 'called_up_pending'     // convocado, pendiente de confirmar
  | 'called_up_confirmed'   // convocado y confirmó
  | 'called_up_rejected'    // convocado pero rechazó
  | 'staff_view'            // usuario es staff, no jugador

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  entrenamiento: 'Entrenamiento',
  partido:       'Partido',
  gimnasio:      'Gimnasio',
  fisio:         'Fisio',
  viaje:         'Viaje',
  institucional: 'Institucional',
}

// Color del chip de tipo (acento). El partido se renderiza aparte con el
// gradiente oscuro del brand — acá su color es el verde BLOX para el chip.
export const EVENT_TYPE_COLOR: Record<EventType, { bg: string; text: string; border: string }> = {
  entrenamiento: { bg: '#f0f9f4', text: '#2a6b4a', border: '#c8ecd8' },
  partido:       { bg: '#0c1e14', text: '#72e0a0', border: '#1a3829' },
  gimnasio:      { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  fisio:         { bg: '#fce7f3', text: '#9d174d', border: '#fbcfe8' },
  viaje:         { bg: '#ede9fe', text: '#5b21b6', border: '#ddd6fe' },
  institucional: { bg: '#f3f4f6', text: '#374151', border: '#e5e7eb' },
}

// Gradiente oscuro del brand para la card destacada de partido.
export const PARTIDO_GRADIENT = 'linear-gradient(150deg, #0c1e14 0%, #1a3829 58%, #22503c 100%)'
