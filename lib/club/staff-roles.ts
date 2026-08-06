/**
 * Roles del cuerpo técnico y sus permisos por defecto.
 *
 * Vive acá y no adentro de un route para que haya UNA sola definición de "qué
 * puede hacer un head coach". Lo usan la invitación de staff y la creación de
 * club (que deja al creador como `club_admin`). Cuando estas tablas se
 * duplican y divergen aparecen bugs de permisos difíciles de rastrear —
 * mismo motivo por el que `canReadClub` vive en `access.ts`.
 */

export type StaffRole =
  | 'head_coach'
  | 'assistant_coach'
  | 'strength_coach'
  | 'physio'
  | 'nutritionist'
  | 'doctor'
  | 'club_admin'

export type StaffPermissions = {
  can_view_tactical:               boolean
  can_edit_roster:                 boolean
  can_invite_staff:                boolean
  can_create_match_events:         boolean
  can_create_training_events:      boolean
  can_create_gym_events:           boolean
  can_create_travel_events:        boolean
  can_create_institutional_events: boolean
}

const NONE: StaffPermissions = {
  can_view_tactical:               false,
  can_edit_roster:                 false,
  can_invite_staff:                false,
  can_create_match_events:         false,
  can_create_training_events:      false,
  can_create_gym_events:           false,
  can_create_travel_events:        false,
  can_create_institutional_events: false,
}

export const ROLE_DEFAULTS: Record<StaffRole, StaffPermissions> = {
  head_coach:      { ...NONE, can_view_tactical: true, can_edit_roster: true, can_invite_staff: true, can_create_match_events: true, can_create_training_events: true, can_create_travel_events: true, can_create_institutional_events: true },
  assistant_coach: { ...NONE, can_view_tactical: true },
  strength_coach:  { ...NONE, can_create_gym_events: true },
  physio:          { ...NONE },
  nutritionist:    { ...NONE },
  doctor:          { ...NONE },
  club_admin:      { can_view_tactical: true, can_edit_roster: true, can_invite_staff: true, can_create_match_events: true, can_create_training_events: true, can_create_gym_events: true, can_create_travel_events: true, can_create_institutional_events: true },
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  head_coach:      'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach:  'Preparador Físico',
  physio:          'Kinesiólogo',
  doctor:          'Médico',
  nutritionist:    'Nutricionista',
  club_admin:      'Admin del Club',
}

export function isStaffRole(value: string): value is StaffRole {
  return value in ROLE_DEFAULTS
}
