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
  starts_at:  string
  ends_at:    string | null
  location:   string | null
  // partido
  opponent:       string | null
  is_home:        boolean | null
  venue_address:  string | null
  competition:    string | null
  // viaje
  departure_time:    string | null
  return_time:       string | null
  transport_details: string | null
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
}

export const EVENT_TYPE_COLOR: Record<EventType, { bg: string; text: string; border: string }> = {
  entrenamiento: { bg: '#f0f9f4', text: '#2a6b4a', border: '#c8ecd8' },
  partido:       { bg: '#1e3a5f', text: '#ffffff', border: '#2d5a8e' },
  gimnasio:      { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  fisio:         { bg: '#fce7f3', text: '#9d174d', border: '#fbcfe8' },
  viaje:         { bg: '#ede9fe', text: '#5b21b6', border: '#ddd6fe' },
  institucional: { bg: '#f3f4f6', text: '#374151', border: '#e5e7eb' },
}
