/**
 * Qué se puede hacer con un caso de atención.
 *
 * Este módulo es la diferencia entre un tablero y una herramienta: sin
 * acciones, el panel dice "mirá a Martín" y deja al staff exactamente donde
 * estaba. La regla de producto es **no insight without action**.
 *
 * Es lógica pura a propósito — decidir qué acciones aplican y con qué política
 * no toca red ni base. Eso permite chequearlo con fixtures (`pnpm check:intel`)
 * en vez de descubrirlo en producción.
 *
 * ─── Dos cosas que NO hace ───────────────────────────────────────────────────
 *
 * 1. **No ejecuta nada solo.** Toda acción con efecto pasa por confirmación
 *    humana. Nada viene pre-tildado: la ayuda de Blox está disponible, pero
 *    nunca es la primera puerta.
 * 2. **No decide permisos.** Devuelve qué permiso hace falta; quién lo tiene lo
 *    resuelve el servidor con `getClubAccess`, siempre. El cliente solo pinta.
 */

import type { AthleteDecisionCase, IntelligenceSignalType } from '@/lib/intelligence/types'

export type ActionType =
  | 'copiar_resumen'
  | 'cambiar_estado'
  | 'pedir_checkin'
  | 'avisar_al_staff'
  | 'dejar_nota'

/**
 * · `auto`       no tiene efecto fuera de la pantalla — no pide confirmación
 *                ni deja fila en la memoria de decisión.
 * · `review`     Blox prepara, una persona aprueba. Todo lo que sale del
 *                dispositivo cae acá.
 * · `restricted` además exige un permiso concreto del staff.
 */
export type ActionPolicy = 'auto' | 'review' | 'restricted'

/** Permisos de staff que una acción puede exigir (subconjunto de `StaffPermissions`). */
export type ActionPermission = 'can_edit_roster'

export type ActionSpec = {
  id: ActionType
  label: string
  /** Qué va a pasar y A QUIÉN, en una línea. Es lo que lee la persona en el
   *  diálogo de confirmación antes de aprobar. */
  describe: (case_: AthleteDecisionCase) => string
  policy: ActionPolicy
  requiere: ActionPermission | null
  /** Orden de aparición. Se muestran las primeras `MAX_ACTIONS` aplicables. */
  orden: number
  /** Si esta acción tiene sentido para este caso. */
  aplicaA: (case_: AthleteDecisionCase) => boolean
  /** Feature flag que tiene que estar prendido para ofrecerla. */
  requiereFeature?: 'notas'
}

/** Cuántas acciones se ofrecen por caso. Más que esto deja de ser una decisión
 *  y pasa a ser un menú: el staff duda y no hace ninguna. */
export const MAX_ACTIONS = 3

/**
 * Reglas puramente administrativas: no dicen nada del estado del atleta, así
 * que las acciones que operan sobre su condición física no aplican. Pedirle un
 * check-in a alguien porque se le vence la ficha no tiene sentido.
 */
const REGLAS_ADMINISTRATIVAS: readonly IntelligenceSignalType[] = ['federation_expiry']

/** ¿El caso lo elevaron SOLO reglas administrativas? */
export function esSoloAdministrativo(case_: AthleteDecisionCase): boolean {
  return case_.signals.every((s) =>
    (REGLAS_ADMINISTRATIVAS as readonly string[]).includes(s.type))
}

const nombre = (case_: AthleteDecisionCase) => case_.athlete.name.split(/\s+/)[0] ?? 'el atleta'

export const ACTIONS: Record<ActionType, ActionSpec> = {
  cambiar_estado: {
    id: 'cambiar_estado',
    label: 'Cambiar estado',
    describe: (c) => `Vas a cambiar el estado de ${c.athlete.name} en el plantel. Se refleja en el semáforo y en las próximas convocatorias.`,
    policy: 'restricted',
    requiere: 'can_edit_roster',
    orden: 1,
    aplicaA: (c) => !esSoloAdministrativo(c),
  },

  pedir_checkin: {
    id: 'pedir_checkin',
    label: 'Pedir check-in',
    describe: (c) => `Le va a llegar una notificación a ${nombre(c)} pidiéndole que cuente cómo está.`,
    policy: 'review',
    requiere: null,
    orden: 2,
    aplicaA: (c) => !esSoloAdministrativo(c),
  },

  dejar_nota: {
    id: 'dejar_nota',
    label: 'Dejar nota',
    describe: (c) => `Se va a crear una nota del cuerpo técnico anclada a ${c.athlete.name}, visible para todo el staff.`,
    policy: 'review',
    requiere: null,
    orden: 3,
    aplicaA: () => true,
    requiereFeature: 'notas',
  },

  avisar_al_staff: {
    id: 'avisar_al_staff',
    label: 'Avisar al staff',
    describe: (c) => `Les va a llegar una notificación a los demás miembros del staff sobre ${c.athlete.name}.`,
    policy: 'review',
    requiere: null,
    orden: 4,
    aplicaA: () => true,
  },

  copiar_resumen: {
    id: 'copiar_resumen',
    label: 'Copiar resumen',
    // Copiar al portapapeles y no un botón de WhatsApp: el staff decide dónde
    // pegarlo. Un botón por canal envejece mal y presupone la herramienta.
    describe: () => 'Copia el caso y su evidencia al portapapeles.',
    policy: 'auto',
    requiere: null,
    orden: 5,
    aplicaA: () => true,
  },
}

/**
 * Las acciones que se le ofrecen a esta persona para este caso, ya ordenadas y
 * recortadas.
 *
 * `canEditRoster` llega resuelto desde el servidor. Las acciones sin permiso NO
 * se muestran deshabilitadas: mostrar un botón que no se puede tocar es ruido
 * para quien nunca va a poder tocarlo.
 */
export function accionesPara(
  case_: AthleteDecisionCase,
  ctx: { canEditRoster: boolean; notasEnabled: boolean },
): ActionSpec[] {
  return Object.values(ACTIONS)
    .filter((a) => a.aplicaA(case_))
    .filter((a) => (a.requiere === 'can_edit_roster' ? ctx.canEditRoster : true))
    .filter((a) => (a.requiereFeature === 'notas' ? ctx.notasEnabled : true))
    .sort((a, b) => a.orden - b.orden)
    .slice(0, MAX_ACTIONS)
}

/** ¿Esta acción necesita aprobación humana antes de ejecutarse? */
export function requiereAprobacion(action: ActionSpec): boolean {
  return action.policy !== 'auto'
}

/** ¿Esta acción deja fila en la memoria de decisión? Las `auto` no: copiar al
 *  portapapeles no es una decisión sobre el atleta. */
export function dejaMemoria(action: ActionSpec): boolean {
  return action.policy !== 'auto'
}

/**
 * Texto del caso para el portapapeles. Sin markdown ni emojis: se pega en
 * WhatsApp, en un mail o en un parte médico, y ahí los asteriscos son basura.
 */
export function resumenParaCopiar(case_: AthleteDecisionCase): string {
  const lineas = [
    case_.athlete.name,
    case_.headline,
    '',
    ...case_.signals.flatMap((s) => s.evidence).map((ev) => `- ${ev.label}: ${ev.value}`),
  ]

  if (case_.recommendation) {
    lineas.push('', `Sugerencia: ${case_.recommendation}`)
  }

  return lineas.join('\n')
}
