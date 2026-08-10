/**
 * Umbrales de atención — el único lugar donde vive un número.
 *
 * Antes de este módulo, "qué merece atención" estaba definido cuatro veces con
 * valores distintos:
 *
 *   · `lib/intelligence/signal-rules.ts`      feeling ≤ 2, rpe ≥ 9
 *   · `lib/feedback/athlete-comments.ts`      feeling ≤ 2, rpe ≥ 8
 *   · `components/club/club-dashboard-client` solo fichas y bajas
 *   · `blox-admin-dashboard-client`           7 días sin registro
 *
 * Y `BAJA_STATUSES` estaba copiado en tres archivos. El resultado era que el
 * mismo atleta podía estar destacado en un panel y no en el otro sin que
 * nadie pudiera explicar por qué.
 *
 * ─── Sobre los dos umbrales de RPE ───────────────────────────────────────────
 *
 * `RPE_ALTO` (8) y `RPE_MUY_ALTO` (9) NO son un bug heredado: son dos
 * preguntas distintas.
 *
 *   · "¿destaco este comentario para que lo lea?"  → RPE_ALTO
 *   · "¿elevo un caso que pide una decisión?"      → RPE_MUY_ALTO
 *
 * Colapsarlas a un solo número haría desaparecer el badge de los RPE 8, que es
 * justamente el rango donde el comentario todavía se puede leer con calma. Lo
 * que se unifica acá es el vocabulario, no el valor.
 */

// ─── Bienestar declarado (event_checkins.feeling, escala 1–5) ────────────────

/** Sensación en la zona baja de la escala. Pesa más que el esfuerzo alto:
 *  un RPE 9 en día de carga es esperable, sentirse mal no. */
export const LOW_FEELING = 2

// ─── Esfuerzo percibido (RPE, escala 1–10) ──────────────────────────────────

/** Suficiente para destacar un comentario en el feed. */
export const RPE_ALTO = 8

/** Suficiente para elevar un caso que pide una decisión. */
export const RPE_MUY_ALTO = 9

// ─── Estado del plantel ─────────────────────────────────────────────────────

/**
 * Estados con los que no podés contar al atleta para jugar.
 *
 * Tipado como `readonly string[]` a propósito: los tres consumidores hacen
 * `.includes(player_status ?? '')` sobre un `string` suelto, y un tuple de
 * literales (`as const`) rompería esas llamadas.
 */
export const BAJA_STATUSES: readonly string[] = ['lesionado', 'recuperacion', 'suspendido']

/** ¿Este estado cuenta como baja? Preferir esto sobre `.includes()` suelto. */
export function esBaja(status: string | null | undefined): boolean {
  return status != null && BAJA_STATUSES.includes(status)
}

/**
 * A partir de cuántos días una baja deja de ser una novedad y pasa a ser algo
 * que hay que revisar. Requiere saber desde cuándo — ver la nota de abajo.
 */
export const BAJA_PROLONGADA_DIAS = 14

// ─── Ficha federativa (players.federation_expiry) ───────────────────────────

/** Vence tan cerca que puede invalidar la próxima convocatoria. */
export const FICHA_CRITICA_DIAS = 7

/** Vence pronto: todavía hay tiempo de renovarla sin apuro. */
export const FICHA_AVISO_DIAS = 30

// ─── Actividad del atleta (coach independiente) ─────────────────────────────

/** Días sin registrar una sesión antes de considerarlo en riesgo. */
export const SIN_REGISTRO_DIAS = 7
