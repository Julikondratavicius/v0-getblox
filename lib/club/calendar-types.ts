export type EventType =
  | 'entrenamiento'
  | 'partido'
  | 'gimnasio'
  | 'fisio'
  | 'viaje'
  | 'institucional'
  | 'reunion'
  | 'evaluacion'
  | 'recuperacion'
  | 'medica'
  | 'personalizado'

export interface ClubEvent {
  id:         string
  club_id:    string
  squad_id:   string | null
  type:       EventType
  title:      string
  description: string | null
  starts_at:  string
  ends_at:    string | null
  location:   string | null
  meeting_point: string | null
  instructions: string | null
  share_message: string | null
  program_event_id: string | null
  program_id: string | null
  linked_routine_id: string | null
  recurrence_series_id: string | null
  recurrence_rule: Record<string, unknown>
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

export interface EventPlanItem {
  id?: string
  duration?: string
  activity: string
  group?: string
  notes?: string
  video_url?: string
}

export interface CallUp {
  id:         string
  event_id:   string
  player_id:  string
  // Fase 1
  availability_declared:    'disponible' | 'no_disponible' | 'duda' | null
  availability_declared_at: string | null
  availability_note:        string | null
  // Fase 2
  call_up_status:     'pendiente' | 'convocado' | 'no_convocado'
  call_up_decided_at: string | null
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
  reunion:       'Reunión',
  evaluacion:    'Evaluación',
  recuperacion:  'Recuperación',
  medica:        'Médica',
  personalizado: 'Personalizado',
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
  reunion:       { bg: '#e0f2fe', text: '#075985', border: '#bae6fd' },
  evaluacion:    { bg: '#ecfccb', text: '#3f6212', border: '#d9f99d' },
  recuperacion:  { bg: '#ccfbf1', text: '#0f766e', border: '#99f6e4' },
  medica:        { bg: '#ffe4e6', text: '#9f1239', border: '#fecdd3' },
  personalizado: { bg: '#f5f5f4', text: '#44403c', border: '#e7e5e4' },
}

// Gradiente oscuro del brand para la card destacada de partido.
export const PARTIDO_GRADIENT = 'linear-gradient(150deg, #0c1e14 0%, #1a3829 58%, #22503c 100%)'
